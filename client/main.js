import { AudioEngine } from './audio.js';
import { CrapsScene3D } from './scene3d.js';
import { MinigameDirector } from './minigames.js';
import { CHIP_COLORS, BET_ZONES, formatBetKey } from './models.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const fmt = (n) => Number(n || 0).toLocaleString();
const DENOMS = [5, 10, 25, 50, 100, 500, 1000];

const store = {
  get me() {
    try { return JSON.parse(localStorage.getItem('crapsMe')); } catch { return null; }
  },
  set me(v) {
    v ? localStorage.setItem('crapsMe', JSON.stringify(v)) : localStorage.removeItem('crapsMe');
  },
};

const audio = new AudioEngine();
let me = store.me;
let table = null;
let ws = null;
let wsRetry = 0;
let currentCode = null;
let serverSkew = 0;
let selectedChip = Number(localStorage.getItem('crapsChip')) || 25;
let removeMode = false;
let undoStack = [];
let scene3d = null;
let mgDirector = null;
let countdownTimer = null;
let introTimer = null;
let disasterBannerTimer = null;
let lastDisasterSeq = 0;
let sessionChaosSeen = false;
let rollAnimating = false;
let currentMorphStage = 'closeup';
let prevMyBank = null;
let prevMyOnTable = null;
let pendingRollTable = null;
let pendingMgPayout = null;
let chipEventTimer = null;
let chipEventPaused = false;
const tweenRafs = { bank: null, wager: null };

function canRemoveClient(t, key) {
  if (key === 'pass') return t?.phase === 'comeout';
  if (/^come\d+$/.test(key)) return false;
  return true;
}

function isBetOff(t, key) {
  return t?.phase === 'comeout' && /^(place|hard|comeOdds)\d+$/.test(key);
}

function sumBets(bets) {
  return Object.values(bets || {}).reduce((a, b) => a + (Number(b) || 0), 0);
}

function fmtSigned(n) {
  const v = Math.round(Number(n) || 0);
  if (v > 0) return `+$${fmt(v)}`;
  if (v < 0) return `-$${fmt(Math.abs(v))}`;
  return '$0';
}

function tweenAmount(el, fromVal, toVal, key) {
  if (!el) return;
  if (tweenRafs[key]) {
    cancelAnimationFrame(tweenRafs[key]);
    tweenRafs[key] = null;
  }
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || fromVal === toVal || !Number.isFinite(fromVal)) {
    el.textContent = `$${fmt(toVal)}`;
    return;
  }
  const start = performance.now();
  const dur = 360;
  const tick = (now) => {
    const p = Math.min(1, (now - start) / dur);
    const ease = 1 - Math.pow(1 - p, 3);
    const cur = Math.round(fromVal + (toVal - fromVal) * ease);
    el.textContent = `$${fmt(cur)}`;
    if (p < 1) tweenRafs[key] = requestAnimationFrame(tick);
    else tweenRafs[key] = null;
  };
  tweenRafs[key] = requestAnimationFrame(tick);
}

function spawnDelta(slotId, delta, tone) {
  if (!delta) return;
  const slot = $(slotId);
  if (!slot) return;
  const el = document.createElement('span');
  el.className = `delta-float ${tone}`;
  el.textContent = fmtSigned(delta);
  slot.appendChild(el);
  setTimeout(() => el.remove(), 1650);
  while (slot.children.length > 3) slot.removeChild(slot.firstChild);
}

function flashPill(pillEl, tone) {
  if (!pillEl) return;
  pillEl.classList.remove('flash-gain', 'flash-loss', 'flash-neutral');
  void pillEl.offsetWidth;
  pillEl.classList.add(`flash-${tone}`);
  setTimeout(() => pillEl.classList.remove(`flash-${tone}`), 680);
}

function animateChipChange({ bankFrom, bankTo, bankDelta, wagerFrom, wagerTo, wagerDelta, bankTone, wagerTone }) {
  if (bankDelta) {
    const tone = bankTone || (bankDelta > 0 ? 'gain' : 'loss');
    tweenAmount($('#myBankVal'), bankFrom, bankTo, 'bank');
    spawnDelta('#bankDeltaSlot', bankDelta, tone);
    flashPill($('#myBankInfo'), tone);
  }
  if (wagerDelta) {
    const tone = wagerTone || 'neutral';
    tweenAmount($('#myWagerVal'), wagerFrom, wagerTo, 'wager');
    spawnDelta('#wagerDeltaSlot', wagerDelta, tone);
    flashPill($('#myWagerInfo'), tone);
  }
}

function dismissChipEvent() {
  clearTimeout(chipEventTimer);
  chipEventTimer = null;
  chipEventPaused = false;
  const card = $('#chipEventCard');
  if (card) {
    card.classList.add('hidden');
    card.innerHTML = '';
  }
}

function scheduleChipEventDismiss() {
  clearTimeout(chipEventTimer);
  if (chipEventPaused) return;
  chipEventTimer = setTimeout(() => {
    if (!chipEventPaused) dismissChipEvent();
  }, 6500);
}

function showChipEvent({ title, netText = '', netTone = 'neutral', tone = 'neutral', lines = [], summaryHtml = '', announce = '' }) {
  const card = $('#chipEventCard');
  if (!card) return;
  card.className = `chip-event-card ${tone}`;
  const linesHtml = lines.length
    ? `<div class="chip-event-lines">${lines
        .map(
          (l) => `<div class="chip-event-line ${l.kind || 'neutral'}">
            <span class="ce-left"><span class="ce-icon" aria-hidden="true">${escapeHtml(l.icon || '•')}</span><span>${escapeHtml(l.label)}</span></span>
            <span class="ce-right">${escapeHtml(l.right || '')}</span>
          </div>`,
        )
        .join('')}</div>`
    : '';
  card.innerHTML = `
    <div class="chip-event-head">
      <div class="chip-event-title">
        <span>${escapeHtml(title)}</span>
        ${netText ? `<span class="chip-event-net ${netTone}">${escapeHtml(netText)}</span>` : ''}
      </div>
      <button type="button" class="chip-event-close" aria-label="Dismiss chip event">&times;</button>
    </div>
    ${linesHtml}
    ${summaryHtml ? `<div class="chip-event-summary">${summaryHtml}</div>` : ''}
  `;
  const closeBtn = card.querySelector('.chip-event-close');
  closeBtn?.addEventListener('click', () => dismissChipEvent());
  chipEventPaused = false;
  scheduleChipEventDismiss();
  const msg = announce || `${title}${netText ? ` ${netText}` : ''}`;
  if (typeof document.ariaNotify === 'function') {
    try { document.ariaNotify(msg); } catch {}
  }
}

function renderMyBetsBar(myP) {
  const bar = $('#myBetsBar');
  if (!bar) return;
  const entries = Object.entries(myP?.bets || {}).filter(([, amt]) => (Number(amt) || 0) > 0);
  if (!entries.length) {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    scene3d?.highlightZone(null);
    return;
  }
  bar.classList.remove('hidden');
  const dotColor = myP?.color || '#f0c969';
  bar.innerHTML = entries
    .map(([key, amt]) => {
      const removable = canRemoveClient(table, key);
      const off = isBetOff(table, key);
      const label = formatBetKey(key);
      return `<div class="active-bet-pill${removable ? '' : ' no-remove'}" data-bet-key="${escapeHtml(key)}" role="button" tabindex="0" title="${removable ? `Tap to add to ${escapeHtml(label)}, or × to remove` : `${escapeHtml(label)} (contract bet — cannot remove)`}">
        <span class="ab-dot" style="background:${escapeHtml(dotColor)}"></span>
        <span class="ab-label">${escapeHtml(label)}</span>
        <span class="ab-amt">$${fmt(amt)}</span>
        ${off ? '<span class="ab-off">OFF</span>' : ''}
        ${removable ? `<button type="button" class="ab-remove" data-rm-key="${escapeHtml(key)}" aria-label="Remove ${escapeHtml(label)}">&times;</button>` : ''}
      </div>`;
    })
    .join('');

  for (const pill of bar.querySelectorAll('.active-bet-pill')) {
    const key = pill.dataset.betKey;
    pill.addEventListener('mouseenter', () => scene3d?.highlightZone(key));
    pill.addEventListener('mouseleave', () => scene3d?.highlightZone(null));
    pill.addEventListener('focus', () => scene3d?.highlightZone(key));
    pill.addEventListener('blur', () => scene3d?.highlightZone(null));
    pill.addEventListener('click', (e) => {
      if (e.target.closest('.ab-remove')) return;
      handleBetClick(key);
    });
    pill.addEventListener('keydown', (e) => {
      if (e.target.closest('.ab-remove')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleBetClick(key);
      }
    });
  }
  for (const rm of bar.querySelectorAll('.ab-remove')) {
    rm.addEventListener('click', (e) => {
      e.stopPropagation();
      audio.unlock();
      if (!table || table.minigame) return;
      send({ t: 'remove', key: rm.dataset.rmKey });
      audio.chipRemove();
    });
  }
}

const DIE_PIPS = {
  1: [[50, 50]],
  2: [[26, 26], [74, 74]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[26, 26], [74, 26], [26, 74], [74, 74]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

function renderDieSvg(val, large = false) {
  const dots = (DIE_PIPS[val] || DIE_PIPS[1])
    .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="10.5" fill="#fff"/>`)
    .join('');
  return `<span class="die-pip-badge${large ? ' lg' : ''}" aria-label="Die ${val}"><svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${dots}</svg></span>`;
}

const SVG_SPEAKER_ON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const SVG_SPEAKER_OFF =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

function renderMuteIcon(muted) {
  const btn = $('#btnMute');
  if (!btn) return;
  btn.innerHTML = muted ? SVG_SPEAKER_OFF : SVG_SPEAKER_ON;
  btn.setAttribute('aria-pressed', String(Boolean(muted)));
  btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
}

// Secret host-only chaos controls unlock (?chaos=1, ?admin=1, Ctrl+Shift+C, or 5 taps on #phasePill).
const initParams = new URLSearchParams(location.search);
let chaosUnlocked =
  sessionStorage.getItem('crapsHostChaos') === '1' ||
  initParams.has('chaos') ||
  initParams.has('admin');
if (initParams.has('chaos') || initParams.has('admin')) {
  sessionStorage.setItem('crapsHostChaos', '1');
  history.replaceState(null, '', location.pathname);
}

function applyChaosVisibility() {
  $('#chaosSelect')?.classList.toggle('hidden', !chaosUnlocked);
  $('#btnForceChaos')?.classList.toggle('hidden', !chaosUnlocked);
  if (!chaosUnlocked) $('#chaosDrawer')?.classList.add('hidden');
}

function toggleChaosUnlock() {
  chaosUnlocked = !chaosUnlocked;
  sessionStorage.setItem('crapsHostChaos', chaosUnlocked ? '1' : '0');
  applyChaosVisibility();
  toast(chaosUnlocked ? 'Host chaos controls unlocked' : 'Host chaos controls hidden', 'chaos');
}

// Unified input state (Keyboard + Mouse + Mobile Touch Virtual Joystick)
const keysDown = new Set();
const touchInput = { x: 0, z: 0, action: false, dash: false };
const mouseInput = { actionDown: false, actionPulse: false };

const MG_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK',
]);

const DESKTOP_CONTROLS = {
  brawl: [
    { bind: 'move', keys: ['WASD', 'Arrows'], label: 'Move' },
    { bind: 'action', keys: ['Space', 'Click'], label: 'Swing' },
    { bind: 'dash', keys: ['Shift'], label: 'Dash-Slam' },
  ],
  mitosis: [
    { bind: 'move', keys: ['WASD', 'Arrows'], label: 'Run' },
    { bind: 'action', keys: ['Space', 'Click'], label: 'Shove / Jump' },
    { bind: 'dash', keys: ['Shift'], label: 'Panic Dash' },
  ],
  bowling: [
    { bind: 'move', keys: ['WASD', 'Arrows'], label: 'Strafe / Dodge' },
    { bind: 'action', keys: ['Space', 'Shift'], label: 'Dive-Dodge' },
  ],
  launch: [
    { bind: 'action', keys: ['Space', 'Click'], label: 'Lock Power & Fire' },
    { bind: 'move', keys: ['A', 'D'], label: 'Air-Steer' },
  ],
  hotpotato: [
    { bind: 'move', keys: ['WASD', 'Arrows'], label: 'Chase / Flee' },
    { bind: 'dash', keys: ['Space', 'Shift'], label: 'Lunge-Tag Dash' },
  ],
};

const MOBILE_CONTROLS = {
  brawl: [
    { keys: ['Stick'], label: 'Move' },
    { keys: ['SLASH'], label: 'Attack' },
    { keys: ['SLAM'], label: 'Heavy Dash' },
  ],
  mitosis: [
    { keys: ['Stick'], label: 'Run' },
    { keys: ['SHOVE'], label: 'Knockback' },
    { keys: ['DASH'], label: 'Panic Sprint' },
  ],
  bowling: [
    { keys: ['Stick'], label: 'Dodge' },
    { keys: ['DIVE'], label: 'Roll / Leap' },
  ],
  launch: [
    { keys: ['FIRE'], label: 'Lock & Launch' },
    { keys: ['Stick'], label: 'Air-Steer' },
  ],
  hotpotato: [
    { keys: ['Stick'], label: 'Move' },
    { keys: ['DASH'], label: 'Lunge-Tag Pass' },
  ],
};

function renderControlRows(items) {
  return items
    .map(
      (item) =>
        `<li><span class="mg-ctrl-keys">${item.keys
          .map((k) => `<kbd>${escapeHtml(k)}</kbd>`)
          .join('<span class="kbd-sep" aria-hidden="true">/</span>')}</span><span class="mg-ctrl-action">${escapeHtml(item.label)}</span></li>`,
    )
    .join('');
}

function renderDesktopControls(type) {
  const el = $('#mgDesktopControls');
  if (!el) return;
  const items = DESKTOP_CONTROLS[type] || DESKTOP_CONTROLS.brawl;
  el.innerHTML = items
    .map(
      (item) =>
        `<span class="mg-ctrl-item" data-bind="${item.bind}">${item.keys.map((k) => `<kbd>${escapeHtml(k)}</kbd>`).join('')}<span>${escapeHtml(item.label)}</span></span>`,
    )
    .join('');
}

function syncDesktopControlsActive() {
  const el = $('#mgDesktopControls');
  if (!el) return;
  const moveActive =
    keysDown.has('KeyW') || keysDown.has('KeyA') || keysDown.has('KeyS') || keysDown.has('KeyD') ||
    keysDown.has('ArrowUp') || keysDown.has('ArrowDown') || keysDown.has('ArrowLeft') || keysDown.has('ArrowRight');
  const actionActive = mouseInput.actionDown || keysDown.has('Space') || keysDown.has('KeyJ');
  const dashActive = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') || keysDown.has('KeyK');
  const type = table?.minigame?.type;
  const activeMap = {
    move: moveActive,
    action: type === 'bowling' ? actionActive || dashActive : actionActive,
    dash: type === 'hotpotato' ? actionActive || dashActive : dashActive,
  };
  for (const item of el.querySelectorAll('.mg-ctrl-item')) {
    item.classList.toggle('active', Boolean(activeMap[item.dataset.bind]));
  }
}

function clearActiveInputs() {
  keysDown.clear();
  mouseInput.actionDown = false;
  mouseInput.actionPulse = false;
  touchInput.action = false;
  touchInput.dash = false;
  syncDesktopControlsActive();
}

function getInput() {
  let x = touchInput.x;
  let z = touchInput.z;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) x -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) x += 1;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) z -= 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) z += 1;
  const clickPulse = mouseInput.actionPulse;
  mouseInput.actionPulse = false;
  return {
    x: Math.max(-1, Math.min(1, x)),
    z: Math.max(-1, Math.min(1, z)),
    action: touchInput.action || mouseInput.actionDown || clickPulse || keysDown.has('Space') || keysDown.has('KeyJ'),
    dash: touchInput.dash || keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') || keysDown.has('KeyK'),
  };
}

function send(msg) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function toast(text, kind = '') {
  const stack = $('#toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = text;
  stack.appendChild(el);
  const durationMs = kind === 'chaos' || kind === 'win' || kind === 'err' ? 9500 : 8500;
  const fadeMs = 400;
  setTimeout(() => {
    el.classList.add('fade-out');
    setTimeout(() => el.remove(), fadeMs);
  }, durationMs - fadeMs);
  while (stack.children.length > 6) stack.removeChild(stack.firstChild);
}

function showDisasterBanner(d) {
  const banner = $('#disasterBanner');
  $('#disasterTitle').textContent = d.title || 'DISASTER!';
  $('#disasterSub').textContent = d.subtitle || '';
  banner.classList.remove('hidden');
  clearTimeout(disasterBannerTimer);
  disasterBannerTimer = setTimeout(() => banner.classList.add('hidden'), 6500);
}

// ---------- Routing ----------
function showScreen(id) {
  for (const s of $$('.screen')) s.classList.add('hidden');
  $(id).classList.remove('hidden');
}

function route() {
  const m = location.pathname.match(/^\/t\/([A-Z0-9]{4})$/i);
  const code = m && m[1].toUpperCase();
  if (!me) {
    disconnect();
    return showScreen('#screenJoin');
  }
  if (!code) {
    disconnect();
    $('#lobbyName').textContent = me.name;
    return showScreen('#screenLobby');
  }
  currentCode = code;
  $('#tableCode').textContent = code;
  showScreen('#screenTable');
  init3D();
  connect(code);
}

function go(path) {
  history.pushState(null, '', path);
  route();
}
window.addEventListener('popstate', route);

// ---------- 3D Initialization ----------
function init3D() {
  if (scene3d) return;
  scene3d = new CrapsScene3D($('#stage3d'), {
    onZoneClick: (key) => handleBetClick(key),
    onZoneHover: (key) => {
      if (!key) {
        $('#hoverLabel').textContent = removeMode
          ? 'Remove mode — tap a bet to pull it back'
          : 'Tap any zone on the table to bet';
        return;
      }
      const z = BET_ZONES.find((b) => b.key === key);
      const myAmt = table?.players?.[me?.id]?.bets?.[key] || 0;
      $('#hoverLabel').textContent = removeMode
        ? `Remove ${z?.label || key} (${myAmt ? '$' + myAmt : 'empty'})`
        : `${z?.label || key} ${z?.sub ? `(${z.sub})` : ''} · Your bet: $${fmt(myAmt)}`;
    },
    onDiceLand: () => audio.diceLand(),
  });

  mgDirector = new MinigameDirector(scene3d, audio, {
    getMyId: () => me?.id,
    getInput,
    sendSync: (payload) => send({ t: 'mg_input', payload }),
    onFinish: (scores) => send({ t: 'mg_result', scores }),
    onHudUpdate: (hud) => renderMgHud(hud),
    onMorphErupt: (mg) => {
      currentMorphStage = 'erupt';
      renderMinigameOverlay(mg, 'erupt');
    },
  });
}

// ---------- Betting Actions ----------
function handleBetClick(key) {
  audio.unlock();
  if (!table || table.minigame) return;
  if (removeMode) {
    send({ t: 'remove', key });
    audio.chipRemove();
    return;
  }
  send({ t: 'bet', key, amount: selectedChip });
  undoStack.push(key);
  audio.chipPlace(selectedChip);
}

function buildChipRack() {
  const rack = $('#chipRack');
  rack.innerHTML = '';
  for (const val of DENOMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `chip-btn${val === 1000 ? ' dark-ink' : ''}${selectedChip === val ? ' selected' : ''}`;
    btn.style.background = CHIP_COLORS[val];
    btn.textContent = val >= 1000 ? `${val / 1000}k` : `${val}`;
    btn.addEventListener('click', () => {
      audio.unlock();
      selectedChip = val;
      removeMode = false;
      $('#btnRemoveMode').classList.remove('remove-active');
      $('#hoverLabel').textContent = 'Tap any zone on the table to bet';
      localStorage.setItem('crapsChip', String(val));
      for (const b of $$('.chip-btn')) b.classList.remove('selected');
      btn.classList.add('selected');
      audio.chipPlace(val);
    });
    rack.appendChild(btn);
  }
}

function renderQuickBets() {
  const sheet = $('#quickBetSheet');
  if (!table) return;
  const items = [
    ['pass', 'Pass'],
    ['passOdds', 'Pass Odds'],
    ['dp', "Don't Pass"],
    ['dpOdds', 'DP Odds'],
    ['field', 'Field'],
    ['come', 'Come'],
    ['dc', "Don't Come"],
    ['place4', 'Place 4'],
    ['place5', 'Place 5'],
    ['place6', 'Place 6'],
    ['place8', 'Place 8'],
    ['place9', 'Place 9'],
    ['place10', 'Place 10'],
    ['hard4', 'Hard 4'],
    ['hard6', 'Hard 6'],
    ['hard8', 'Hard 8'],
    ['hard10', 'Hard 10'],
    ['any7', 'Any 7'],
    ['anyCraps', 'Any Craps'],
    ['prop2', '2 Aces'],
    ['prop3', '3 Ace-Deuce'],
    ['prop11', '11 Yo'],
    ['prop12', '12 Box'],
    ['horn', 'Horn'],
    ['ce', 'C&E'],
  ];
  sheet.innerHTML = items
    .map(([k, lbl]) => {
      const amt = table.players?.[me?.id]?.bets?.[k] || 0;
      return `<button class="btn tiny ${amt ? 'active' : ''}" data-qbet="${k}">${lbl}${amt ? ` ($${amt})` : ''}</button>`;
    })
    .join('');
  for (const b of $$('[data-qbet]')) {
    b.addEventListener('click', () => handleBetClick(b.dataset.qbet));
  }
}

// ---------- WebSocket Lifecycle ----------
async function verifySession() {
  if (!me?.token) return false;
  try {
    const res = await fetch(`/api/me?token=${encodeURIComponent(me.token)}`);
    if (res.status === 401) {
      const prevName = me.name || '';
      me = null;
      store.me = null;
      disconnect();
      if ($('#joinName') && !$('#joinName').value && prevName) {
        $('#joinName').value = prevName;
      }
      if ($('#joinError')) {
        $('#joinError').textContent = 'Session reset — please sign in again.';
      }
      route();
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

function disconnect() {
  if (ws) {
    const s = ws;
    ws = null;
    try { s.close(); } catch {}
  }
  prevMyBank = null;
  prevMyOnTable = null;
  pendingRollTable = null;
  pendingMgPayout = null;
  rollAnimating = false;
  dismissChipEvent();
}

function connect(code) {
  disconnect();
  if (!me?.token) return go('/');
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${proto}//${location.host}/api/table/${code}/ws?token=${encodeURIComponent(me.token)}`;
  $('#conn').classList.remove('hidden');
  const sock = new WebSocket(url);
  ws = sock;
  let opened = false;

  sock.addEventListener('open', () => {
    if (ws !== sock) return;
    opened = true;
    wsRetry = 0;
    $('#conn').classList.add('hidden');
  });

  sock.addEventListener('close', async () => {
    if (ws !== sock) return;
    ws = null;
    if (!opened) {
      const valid = await verifySession();
      if (!valid) return;
    }
    if (currentCode !== code || !me) return;
    $('#conn').classList.remove('hidden');
    const delay = Math.min(5000, 600 * Math.pow(1.6, wsRetry++));
    setTimeout(() => {
      if (currentCode === code && me && !ws) connect(code);
    }, delay);
  });

  sock.addEventListener('message', (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (msg.now) serverSkew = msg.now - Date.now();
    if (msg.t === 'error') {
      toast(msg.msg, 'err');
      return;
    }
    if (msg.t === 'mg_sync') {
      mgDirector?.receiveRemoteSync(msg.from, msg.payload);
      return;
    }
    if (msg.t === 'roll' && msg.roll) {
      const r = msg.roll;
      const preBank = table?.players?.[me?.id]?.bankroll ?? null;
      const preWager = sumBets(table?.players?.[me?.id]?.bets);
      pendingRollTable = msg.table || table;
      rollAnimating = true;
      $('#btnRoll').disabled = true;
      audio.diceRoll();

      const onSettled = () => {
        rollAnimating = false;
        if (pendingRollTable) {
          table = pendingRollTable;
          pendingRollTable = null;
        }
        const postP = table?.players?.[me?.id];
        const postBank = postP?.bankroll ?? preBank ?? 0;
        const postWager = sumBets(postP?.bets);
        const bankDelta = preBank !== null ? postBank - preBank : 0;
        const wagerDelta = preBank !== null ? postWager - preWager : 0;

        renderTable({ suppressAutoDelta: true });

        const mine = r.results?.[me?.id];
        if (bankDelta !== 0 || wagerDelta !== 0) {
          const bankTone = mine?.net > 0 ? 'gain' : mine?.net < 0 ? 'loss' : bankDelta > 0 ? 'gain' : 'neutral';
          const wagerTone = wagerDelta > 0 ? 'neutral' : mine?.net < 0 ? 'loss' : 'neutral';
          animateChipChange({
            bankFrom: preBank ?? postBank,
            bankTo: postBank,
            bankDelta,
            wagerFrom: preWager,
            wagerTo: postWager,
            wagerDelta,
            bankTone,
            wagerTone,
          });
        }

        if (mine && mine.lines?.length) {
          const lines = mine.lines.map((l) => {
            if (l.outcome === 'win') {
              const note = l.stay ? `+$${fmt(l.win)} (stays up)` : `+$${fmt(l.win)} (+$${fmt(l.stake)} back)`;
              return { kind: 'win', icon: '✓', label: l.label || formatBetKey(l.key), right: note };
            }
            if (l.outcome === 'lose') {
              return { kind: 'lose', icon: '✗', label: l.label || formatBetKey(l.key), right: `-$${fmt(l.stake)}` };
            }
            if (l.outcome === 'push') {
              return { kind: 'push', icon: '↺', label: l.label || formatBetKey(l.key), right: `+$${fmt(l.stake)} back` };
            }
            return { kind: 'move', icon: '→', label: l.label || formatBetKey(l.key), right: `$${fmt(l.stake)} moved` };
          });
          const summaryParts = [];
          if (bankDelta !== 0 || preBank !== null) {
            const cls = bankDelta > 0 ? 'gain' : bankDelta < 0 ? 'loss' : 'neutral';
            summaryParts.push(`<span>Chips $${fmt(postBank)}${bankDelta ? ` <b class="${cls}">(${fmtSigned(bankDelta)})</b>` : ''}</span>`);
          }
          if (wagerDelta !== 0 || postWager > 0) {
            summaryParts.push(`<span>On table $${fmt(postWager)}${wagerDelta ? ` <b class="neutral">(${fmtSigned(wagerDelta)})</b>` : ''}</span>`);
          }
          const net = Number(mine.net) || 0;
          showChipEvent({
            title: `🎲 ${r.d1}+${r.d2}=${r.total} · ${r.event}`,
            netText: net !== 0 ? `${fmtSigned(net)} net` : 'Even',
            netTone: net > 0 ? 'gain' : net < 0 ? 'loss' : 'neutral',
            tone: net > 0 ? 'gain' : net < 0 ? 'loss' : 'neutral',
            lines,
            summaryHtml: summaryParts.join(' · '),
            announce: `Rolled ${r.d1} plus ${r.d2} equals ${r.total}. ${r.event}. Net ${fmtSigned(net)}.`,
          });
        } else {
          toast(`🎲 ${r.d1} + ${r.d2} = ${r.total} — ${r.event}`, '');
        }

        if (msg.disaster) handleDisaster(msg.disaster);
        if (msg.minigame) {
          currentMorphStage = 'closeup';
          renderTable({ suppressAutoDelta: true });
          mgDirector?.applyMinigameState(msg.minigame);
          renderMinigameOverlay(msg.minigame, 'closeup');
        }
      };

      if (scene3d) scene3d.playDiceRoll(r.d1, r.d2, onSettled);
      else onSettled();
      return;
    }

    const preBank = table?.players?.[me?.id]?.bankroll ?? null;
    const preWager = sumBets(table?.players?.[me?.id]?.bets);
    if (msg.table) {
      if (rollAnimating) {
        pendingRollTable = msg.table;
      } else {
        table = msg.table;
        renderTable();
      }
    }
    if (msg.notice) toast(msg.notice, 'chaos');

    if (msg.t === 'bailout') {
      audio.bailoutTrombone();
      if (msg.playerId === me?.id) {
        const postBank = table?.players?.[me?.id]?.bankroll ?? 1000;
        const gained = preBank !== null ? Math.max(0, postBank - preBank) : 0;
        showChipEvent({
          title: '💰 Bankroll Refilled',
          netText: gained > 0 ? fmtSigned(gained) : `$${fmt(postBank)}`,
          netTone: 'gain',
          tone: 'gain',
          lines: [{ kind: 'win', icon: '✓', label: 'House Bailout', right: `Refilled to $${fmt(postBank)}` }],
          summaryHtml: `<span>Chips $${fmt(postBank)}${gained > 0 ? ` <b class="gain">(${fmtSigned(gained)})</b>` : ''}</span>`,
        });
      } else {
        toast(`${msg.name} refilled to $1,000`, '');
      }
    }

    if (msg.t === 'disaster' && msg.disaster) {
      handleDisaster(msg.disaster, preBank, preWager);
    }

    if (msg.t === 'mg_phase' || msg.t === 'mg_outro') {
      const mg = msg.minigame || table?.minigame;
      if (msg.t === 'mg_outro' && mg?.results?.rankings) {
        const myRank = mg.results.rankings.find((rk) => rk.id === me?.id);
        if (myRank) {
          pendingMgPayout = {
            title: mg.meta?.title || 'Mini-Game',
            rank: myRank.rank,
            payout: Number(myRank.payout) || 0,
            exploded: Boolean(myRank.exploded),
            score: myRank.score,
          };
        }
      }
      if (mg?.phase === 'morph' && mg.triggerRoll && scene3d?.die1 && scene3d?.die2) {
        scene3d.die1.userData.setValue(mg.triggerRoll.d1 || 1);
        scene3d.die2.userData.setValue(mg.triggerRoll.d2 || 1);
        currentMorphStage = 'closeup';
      }
      if (!rollAnimating) {
        mgDirector?.applyMinigameState(mg);
        renderMinigameOverlay(mg, currentMorphStage);
      }
      if (msg.summary) toast(msg.summary, 'chaos');
    }

    if (msg.t === 'mg_end') {
      mgDirector?.applyMinigameState(null);
      renderMinigameOverlay(null);
      if (pendingMgPayout) {
        const info = pendingMgPayout;
        pendingMgPayout = null;
        const postBank = table?.players?.[me?.id]?.bankroll ?? 0;
        const bankFrom = postBank - info.payout;
        animateChipChange({
          bankFrom,
          bankTo: postBank,
          bankDelta: info.payout,
          wagerFrom: sumBets(table?.players?.[me?.id]?.bets),
          wagerTo: sumBets(table?.players?.[me?.id]?.bets),
          wagerDelta: 0,
        });
        const tone = info.payout > 0 ? 'gain' : info.payout < 0 ? 'loss' : 'neutral';
        showChipEvent({
          title: `🎮 ${info.title}`,
          netText: fmtSigned(info.payout),
          netTone: tone,
          tone,
          lines: [
            {
              kind: info.payout >= 0 ? 'win' : 'lose',
              icon: info.exploded ? '💥' : info.rank === 1 ? '🏆' : '🎮',
              label: `Finished #${info.rank} (${info.score} pts)`,
              right: fmtSigned(info.payout),
            },
          ],
          summaryHtml: `<span>Chips $${fmt(postBank)}${info.payout ? ` <b class="${tone}">(${fmtSigned(info.payout)})</b>` : ''}</span>`,
        });
      }
    }

    if (msg.t === 'state' && table?.minigame) {
      mgDirector?.applyMinigameState(table.minigame);
      renderMinigameOverlay(table.minigame);
    }
  });
}

function handleDisaster(d, preBank = null, preWager = null) {
  if (!d || d.seq === lastDisasterSeq) return;
  lastDisasterSeq = d.seq;
  sessionChaosSeen = true;
  audio.disasterSfx(d.kind);
  showDisasterBanner(d);
  scene3d?.disasters.play(d);

  const myEffects = [];
  const otherEffects = [];
  for (const eff of d.effects || []) {
    if (me?.id && (eff.playerId === me.id || eff.toPlayerId === me.id)) {
      myEffects.push(eff);
    } else {
      otherEffects.push(eff);
    }
  }

  if (myEffects.length) {
    let bankImpact = 0;
    let tableImpact = 0;
    const lines = myEffects.map((eff) => {
      const fromLbl = eff.fromKey ? formatBetKey(eff.fromKey) : '';
      const toLbl = eff.toKey ? formatBetKey(eff.toKey) : '';
      if (eff.type === 'bonus') {
        bankImpact += Number(eff.amount) || 0;
        return { kind: 'win', icon: '💰', label: 'Found on floor', right: fmtSigned(eff.amount) };
      }
      if (eff.type === 'fry') {
        tableImpact -= Number(eff.amount) || 0;
        return { kind: 'lose', icon: '⚡', label: `${fromLbl} vaporized`, right: `-$${fmt(eff.amount)}` };
      }
      if (eff.type === 'mutate') {
        tableImpact += Number(eff.delta) || 0;
        return { kind: 'win', icon: '☢', label: `${fromLbl} mutated 2×`, right: `+$${fmt(eff.delta)} (now $${fmt(eff.amount)})` };
      }
      if (eff.type === 'melt') {
        tableImpact += Number(eff.delta) || 0;
        return { kind: 'lose', icon: '🧪', label: `Acid ate ${fromLbl}`, right: fmtSigned(eff.delta) };
      }
      if (eff.type === 'blast') {
        tableImpact += Number(eff.delta) || 0;
        return { kind: 'chaos', icon: '☄', label: `${fromLbl} → ${toLbl}`, right: `${fmtSigned(eff.delta)} ($${fmt(eff.amount)} left)` };
      }
      if (eff.type === 'swap') {
        const received = eff.toPlayerId === me.id && eff.playerId !== me.id;
        const lost = eff.playerId === me.id && eff.toPlayerId !== me.id;
        if (received) {
          tableImpact += Number(eff.amount) || 0;
          return { kind: 'win', icon: '🌪', label: `Blew from ${eff.name} → ${toLbl}`, right: fmtSigned(eff.amount) };
        }
        if (lost) {
          tableImpact -= Number(eff.amount) || 0;
          return { kind: 'lose', icon: '🌪', label: `${fromLbl} blew to ${eff.toName}`, right: `-$${fmt(eff.amount)}` };
        }
        return { kind: 'move', icon: '🌪', label: `${fromLbl} → ${toLbl}`, right: `$${fmt(eff.amount)} moved` };
      }
      return { kind: 'move', icon: '→', label: `${fromLbl} → ${toLbl}`, right: `$${fmt(eff.amount)} moved` };
    });

    const netImpact = bankImpact + tableImpact;
    const postBank = table?.players?.[me?.id]?.bankroll ?? preBank ?? 0;
    const postWager = sumBets(table?.players?.[me?.id]?.bets);
    const summaryParts = [];
    if (bankImpact !== 0) {
      summaryParts.push(`<span>Chips $${fmt(postBank)} <b class="${bankImpact > 0 ? 'gain' : 'loss'}">(${fmtSigned(bankImpact)})</b></span>`);
    }
    if (tableImpact !== 0) {
      summaryParts.push(`<span>On table $${fmt(postWager)} <b class="${tableImpact > 0 ? 'gain' : 'loss'}">(${fmtSigned(tableImpact)})</b></span>`);
    }
    showChipEvent({
      title: d.title || 'DISASTER!',
      netText: netImpact !== 0 ? fmtSigned(netImpact) : 'Moved',
      netTone: netImpact > 0 ? 'gain' : netImpact < 0 ? 'loss' : 'neutral',
      tone: 'chaos',
      lines,
      summaryHtml: summaryParts.join(' · '),
    });
    if (preBank === null && (bankImpact !== 0 || tableImpact !== 0)) {
      animateChipChange({
        bankFrom: postBank - bankImpact,
        bankTo: postBank,
        bankDelta: bankImpact,
        wagerFrom: postWager - tableImpact,
        wagerTo: postWager,
        wagerDelta: tableImpact,
        bankTone: bankImpact > 0 ? 'gain' : 'loss',
        wagerTone: tableImpact > 0 ? 'gain' : 'loss',
      });
    }
  }

  for (const eff of otherEffects.slice(0, 3)) {
    toast(eff.text, eff.type === 'mutate' || eff.type === 'bonus' ? 'win' : 'chaos');
  }
}

// ---------- Rendering Table HUD ----------
function renderTable(opts = {}) {
  if (!table) return;
  scene3d?.syncTable(table, me?.id);

  // Chaos selector sync
  if (table.chaosLevel) $('#chaosSelect').value = table.chaosLevel;

  // Phase pill
  const pill = $('#phasePill');
  if (table.phase === 'point' && table.point) {
    pill.textContent = `POINT: ${table.point}`;
    pill.style.borderColor = '#e0b24c';
    pill.style.color = '#f0c969';
  } else {
    pill.textContent = 'COME OUT';
    pill.style.borderColor = '#d4a23a';
    pill.style.color = '#f0c969';
  }

  // Players strip
  const ps = $('#players');
  ps.innerHTML = table.order
    .map((id) => table.players[id])
    .filter(Boolean)
    .map((p) => {
      const isShooter = table.shooter === p.id;
      const opacity = p.connected ? 1 : 0.45;
      return `<div class="player-chip ${isShooter ? 'shooter' : ''}" style="opacity:${opacity}">
        <span class="player-dot" style="background:${p.color}"></span>
        <b>${isShooter ? '🎲 ' : ''}${escapeHtml(p.name)}</b>
        <span>$${fmt(p.bankroll)}</span>
      </div>`;
    })
    .join('');

  // History strip
  $('#historyStrip').innerHTML = (table.history || [])
    .slice(0, 8)
    .map((h) => {
      const cls = h.d1 === 1 && h.d2 === 1 ? 'snake' : h.total === 7 ? 'seven' : '';
      return `<span class="roll-pip ${cls}">${h.d1}-${h.d2}</span>`;
    })
    .join('');

  // Local player stats & buttons
  if (table.minigame) sessionChaosSeen = true;
  const myP = table.players[me?.id];
  const myBank = myP ? Number(myP.bankroll) || 0 : 0;
  const myBetsEntries = Object.entries(myP?.bets || {}).filter(([, amt]) => (Number(amt) || 0) > 0);
  const myOnTable = myBetsEntries.reduce((a, [, b]) => a + (Number(b) || 0), 0);
  const myBetCount = myBetsEntries.length;

  const wagerEl = $('#myWagerInfo');
  const wagerValEl = $('#myWagerVal');
  const wagerCountEl = $('#myWagerCount');
  const bankValEl = $('#myBankVal');

  if (wagerEl) wagerEl.classList.toggle('empty', myOnTable <= 0);
  if (wagerCountEl) {
    wagerCountEl.textContent = String(myBetCount);
    wagerCountEl.classList.toggle('hidden', myBetCount <= 0);
  }

  const bankDelta = prevMyBank !== null ? myBank - prevMyBank : 0;
  const wagerDelta = prevMyOnTable !== null ? myOnTable - prevMyOnTable : 0;

  if (!opts.suppressAutoDelta && (bankDelta !== 0 || wagerDelta !== 0) && !table.minigame) {
    animateChipChange({
      bankFrom: prevMyBank,
      bankTo: myBank,
      bankDelta,
      wagerFrom: prevMyOnTable,
      wagerTo: myOnTable,
      wagerDelta,
      bankTone: bankDelta > 0 ? 'gain' : 'loss',
      wagerTone: 'neutral',
    });
  } else {
    if (bankValEl) bankValEl.textContent = `$${fmt(myBank)}`;
    if (wagerValEl) wagerValEl.textContent = `$${fmt(myOnTable)}`;
  }

  prevMyBank = myP ? myBank : null;
  prevMyOnTable = myP ? myOnTable : null;

  $('#btnRefill').classList.toggle('hidden', !myP || myP.bankroll >= 100);
  const amShooter = table.shooter === me?.id;
  $('#btnRoll').disabled = !amShooter || Boolean(table.minigame) || rollAnimating;
  const rollLabel = $('#btnRoll span');
  if (rollLabel) {
    rollLabel.textContent = table.minigame ? 'PLAYING' : amShooter ? 'ROLL' : 'Waiting…';
  }
  $('#btnSkip').classList.toggle('hidden', amShooter || !table.shooter);

  // Hide betting dock & table chrome during mini-game (keep visible while dice are still rolling!)
  const hideForMg = Boolean(table.minigame) && !rollAnimating;
  $('#betDock').classList.toggle('hidden', hideForMg);
  $('#hudChrome').classList.toggle('hidden', hideForMg);
  $('#chipEventRegion')?.classList.toggle('hidden', hideForMg);

  renderMyBetsBar(myP);
  renderQuickBets();
}

// ---------- Mario Party Mini-Game Overlay ----------
function renderMinigameOverlay(mg, morphStage = 'closeup') {
  const overlay = $('#mgOverlay');
  clearInterval(countdownTimer);
  clearInterval(introTimer);

  if (!mg) {
    mouseInput.actionDown = false;
    mouseInput.actionPulse = false;
    overlay.classList.remove('modal-dim');
    overlay.classList.add('hidden');
    return;
  }
  if (mg.phase !== 'playing') {
    mouseInput.actionDown = false;
    mouseInput.actionPulse = false;
  }
  overlay.classList.remove('hidden');
  overlay.classList.toggle('modal-dim', mg.phase === 'intro' || mg.phase === 'outro');
  const isMorph = mg.phase === 'morph';
  const showCallout = isMorph && morphStage === 'closeup';
  const showSlam = isMorph && morphStage !== 'closeup';

  $('#mgRollCallout').classList.toggle('hidden', !showCallout);
  $('#mgMorphBanner').classList.toggle('hidden', !showSlam);
  $('#mgIntroCard').classList.toggle('hidden', mg.phase !== 'intro');
  $('#mgCountdown').classList.toggle('hidden', mg.phase !== 'countdown');
  $('#mgPlayHud').classList.toggle('hidden', mg.phase !== 'playing');
  $('#mgOutroCard').classList.toggle('hidden', mg.phase !== 'outro');

  const tr = mg.triggerRoll || { d1: 1, d2: 1, headline: mg.meta.triggerLabel, tease: 'Hold on…' };
  const diceHtml = `${renderDieSvg(tr.d1, false)}${renderDieSvg(tr.d2, false)}`;

  if (showCallout) {
    $('#mgRollDice').innerHTML = `${renderDieSvg(tr.d1, true)}<span class="die-plus">+</span>${renderDieSvg(tr.d2, true)}`;
    $('#mgRollShooter').textContent = tr.shooterName ? `${tr.shooterName} rolled` : 'Rolled';
    $('#mgRollHeadline').textContent = tr.headline || mg.meta.triggerLabel.toUpperCase();
    $('#mgRollTease').textContent = tr.tease || 'Wait… what is happening?';
  } else if (showSlam) {
    $('#mgMorphSub').innerHTML = `${diceHtml} <span>${escapeHtml((tr.headline || mg.meta.triggerLabel).toUpperCase())}</span>`;
    $('#mgMorphTitle').textContent = mg.meta.title;
  } else if (mg.phase === 'intro') {
    $('#mgIntroTrigger').innerHTML = `${diceHtml} <span>${escapeHtml((tr.headline || mg.meta.triggerLabel).toUpperCase())}</span>`;
    $('#mgIntroTitle').textContent = mg.meta.title;
    $('#mgIntroPremise').textContent = mg.meta.flavor || mg.meta.premise;

    const goalEl = $('#mgIntroGoal');
    if (mg.meta.objective) {
      goalEl.innerHTML = `<span class="mg-goal-tag">GOAL</span> <span>${escapeHtml(mg.meta.objective)}</span>`;
      goalEl.classList.remove('hidden');
    } else {
      goalEl.classList.add('hidden');
      goalEl.textContent = '';
    }

    $('#mgCtrlDesktop').innerHTML = renderControlRows(DESKTOP_CONTROLS[mg.type] || DESKTOP_CONTROLS.brawl);
    $('#mgCtrlMobile').innerHTML = renderControlRows(MOBILE_CONTROLS[mg.type] || MOBILE_CONTROLS.brawl);

    const myPart = mg.participants.find((p) => p.id === me?.id);
    if (myPart && myPart.betAmount > 0) {
      $('#mgMyFighter').innerHTML =
        `<div class="mg-fighter-head"><span class="mg-fighter-label">YOUR FIGHTER</span><span class="mg-fighter-pwr">PWR ${escapeHtml(String(myPart.power))}×</span></div>` +
        `<div class="mg-fighter-main">$${fmt(myPart.betAmount)} Chip · ${escapeHtml(myPart.weapon)}</div>`;
    } else if (myPart) {
      $('#mgMyFighter').innerHTML =
        `<div class="mg-fighter-head"><span class="mg-fighter-label">YOUR FIGHTER</span></div>` +
        `<div class="mg-fighter-main">$0 · Pocket Lint</div>` +
        `<div class="mg-fighter-tip">Place a bigger bet next round to unlock stronger weapons (up to a Chainsaw!).</div>`;
    } else {
      $('#mgMyFighter').innerHTML =
        `<div class="mg-fighter-head"><span class="mg-fighter-label">SPECTATING</span></div>` +
        `<div class="mg-fighter-main">Watching this round unfold</div>`;
    }

    $('#mgReadyList').innerHTML = mg.participants
      .map((p) => {
        const isReady = Boolean(mg.ready?.[p.id]);
        return `<span class="ready-pill ${isReady ? 'ready' : ''}"><span class="ready-ico" aria-hidden="true">${isReady ? '✓' : '○'}</span><span>${escapeHtml(p.name)}${p.isBot ? ' (BOT)' : ''}</span></span>`;
      })
      .join('');

    const myReady = Boolean(mg.ready?.[me?.id]);
    const rBtn = $('#btnMgReady');
    rBtn.disabled = myReady;
    rBtn.textContent = myReady ? 'WAITING FOR OTHERS…' : "READY / LET'S GO!";

    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((mg.phaseEndsAt - (Date.now() + serverSkew)) / 1000));
      $('#mgIntroTimer').innerHTML = `Auto-start in <strong>${rem}s</strong>`;
    };
    updateTimer();
    introTimer = setInterval(updateTimer, 250);
  } else if (mg.phase === 'countdown') {
    let lastShown = -1;
    const tick = () => {
      const remMs = mg.phaseEndsAt - (Date.now() + serverSkew);
      const n = Math.max(0, Math.ceil(remMs / 1000));
      if (n !== lastShown) {
        lastShown = n;
        $('#mgCountdown').textContent = n > 0 ? String(n) : 'GO!';
        if (n > 0) audio.countdownBeep(n);
      }
    };
    tick();
    countdownTimer = setInterval(tick, 120);
  } else if (mg.phase === 'playing') {
    $('#btnMgAction').textContent =
      mg.type === 'brawl' ? 'SLASH' : mg.type === 'launch' ? 'FIRE' : mg.type === 'mitosis' ? 'SHOVE' : 'DIVE';
    $('#btnMgDash').textContent = mg.type === 'brawl' ? 'SLAM' : 'DASH';
    renderDesktopControls(mg.type);
    syncDesktopControlsActive();
  } else if (mg.phase === 'outro' && mg.results) {
    $('#mgOutroBadge').textContent = mg.meta?.title ? `${mg.meta.title} · RESULTS` : 'RESULTS';
    $('#mgOutroTitle').textContent = `${mg.results.winnerName} WINS!`;
    $('#mgOutroList').innerHTML = mg.results.rankings
      .map(
        (r) => `<div class="outro-row ${r.rank === 1 ? 'first' : ''}">
          <span class="outro-left">
            <span class="outro-rank">#${r.rank}</span>
            <span class="outro-dot" style="background:${r.color}" aria-hidden="true"></span>
            <span class="outro-name">${escapeHtml(r.name)}</span>
            <span class="outro-score">${r.score} pts${r.exploded ? ' 💥' : ''}</span>
          </span>
          <span class="outro-payout ${r.payout >= 0 ? 'pos' : 'neg'}">${r.payout >= 0 ? '+' : ''}$${fmt(r.payout)}</span>
        </div>`,
      )
      .join('');
  }
}

function renderMgHud(hud) {
  $('#mgHudTimer').textContent = `${hud.timeLeft.toFixed(1)}s`;
  $('#mgHudScores').innerHTML = hud.fighters
    .map(
      (f) =>
        `<div class="score-pill ${f.eliminated ? 'out' : ''}" style="border-color:${f.color}">
          ${f.isPotato ? '💣 ' : ''}${escapeHtml(f.name)}: ${f.score}${hud.type === 'brawl' ? ` · ${f.hp}HP` : ''}
        </div>`,
    )
    .join('');

  const spec = $('#mgHudSpecial');
  if (hud.potatoTimer !== null) {
    spec.classList.remove('hidden');
    spec.textContent = `💣 BOOM IN ${Math.max(0, hud.potatoTimer).toFixed(1)}s`;
  } else if (hud.launch) {
    spec.classList.remove('hidden');
    spec.textContent = `SHOT ${hud.launch.shot}/${hud.launch.maxShots} · ${hud.launch.mult}X`;
  } else {
    spec.classList.add('hidden');
  }

  const meter = $('#mgLaunchMeter');
  if (hud.launch && hud.launch.subphase === 'aim') {
    meter.classList.remove('hidden');
    $('#mgLaunchFill').style.width = `${Math.round(hud.launch.meter * 100)}%`;
  } else {
    meter.classList.add('hidden');
  }
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Leaderboard ----------
async function openLeaderboard() {
  $('#lbModal').classList.remove('hidden');
  $('#lbBody').innerHTML = '<tr><td colspan="5">Loading…</td></tr>';
  try {
    const rows = await fetch('/api/leaderboard').then((r) => r.json());
    const myRow = rows.find((r) => r.name && me?.name && r.name.toLowerCase() === me.name.toLowerCase());
    const myHasChaos =
      myRow && ((myRow.chaosPoints || 0) > 0 || (myRow.minigameWins || 0) > 0 || (myRow.chipsFried || 0) > 0);
    const showChaosCols = chaosUnlocked || sessionChaosSeen || Boolean(myHasChaos);
    for (const th of $$('.chaos-col')) th.classList.toggle('hidden', !showChaosCols);
    $('#lbBody').innerHTML = rows.length
      ? rows
          .map(
            (r, i) => `<tr>
              <td>${i + 1}</td>
              <td><b>${escapeHtml(r.name)}</b></td>
              <td style="color:${r.net >= 0 ? '#5bd18b' : '#ff6b6b'}">${r.net >= 0 ? '+' : ''}$${fmt(r.net)}</td>
              <td>$${fmt(r.bigWin)}</td>
              <td>${fmt(r.rollsShot)}</td>
              ${
                showChaosCols
                  ? `<td>${fmt(r.chaosPoints)}</td>
                     <td>${fmt(r.minigameWins)}</td>
                     <td>$${fmt(r.chipsFried)}</td>`
                  : ''
              }
            </tr>`,
          )
          .join('')
      : `<tr><td colspan="${showChaosCols ? 8 : 5}">No players yet — start rolling!</td></tr>`;
  } catch {
    $('#lbBody').innerHTML = '<tr><td colspan="5">Could not load leaderboard.</td></tr>';
  }
}

// ---------- Wire All UI Events ----------
$('#joinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  audio.unlock();
  $('#joinError').textContent = '';
  const name = $('#joinName').value.trim();
  const pin = $('#joinPin').value.trim();
  const res = await fetch('/api/join', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, pin }),
  });
  const data = await res.json();
  if (!res.ok) {
    $('#joinError').textContent = data.error || 'Could not sign in';
    return;
  }
  me = data;
  store.me = data;
  route();
});

$('#btnNewTable').addEventListener('click', async () => {
  audio.unlock();
  const { code } = await fetch('/api/table', { method: 'POST' }).then((r) => r.json());
  go(`/t/${code}`);
});

$('#codeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#codeInput').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length === 4) go(`/t/${code}`);
});

$('#btnSignOut').addEventListener('click', () => {
  me = null;
  store.me = null;
  go('/');
});

$('#btnShare').addEventListener('click', async () => {
  const cleanUrl = currentCode ? `${location.origin}/t/${currentCode}` : location.origin;
  try {
    await navigator.clipboard.writeText(cleanUrl);
    toast('Invite link copied!', 'win');
  } catch {
    toast(`Share code: ${currentCode}`, 'win');
  }
});

$('#btnLeaderboard').addEventListener('click', openLeaderboard);
$('#btnLbJoin').addEventListener('click', openLeaderboard);
$('#btnLbLobby').addEventListener('click', openLeaderboard);
$('#btnCloseLb').addEventListener('click', () => $('#lbModal').classList.add('hidden'));
$('#lbModal').addEventListener('click', (e) => {
  if (e.target === $('#lbModal')) $('#lbModal').classList.add('hidden');
});

$('#btnMute').addEventListener('click', () => {
  renderMuteIcon(audio.toggleMute());
});
renderMuteIcon(audio.muted);

$('#btnCam').addEventListener('click', () => {
  const mode = scene3d?.cycleCameraPreset();
  toast(`Camera: ${mode}`, '');
});

$('#chaosSelect').addEventListener('change', (e) => {
  send({ t: 'chaos_level', level: e.target.value });
});

$('#btnForceChaos').addEventListener('click', () => $('#chaosDrawer').classList.toggle('hidden'));
$('#btnCloseChaos').addEventListener('click', () => $('#chaosDrawer').classList.add('hidden'));

for (const btn of $$('[data-force]')) {
  btn.addEventListener('click', () => {
    audio.unlock();
    const mode = btn.dataset.force;
    if (mode === 'roll') {
      send({ t: 'force_chaos', mode: 'roll', d1: Number(btn.dataset.d1), d2: Number(btn.dataset.d2) });
    } else {
      send({ t: 'force_chaos', mode, target: btn.dataset.target });
    }
    $('#chaosDrawer').classList.add('hidden');
  });
}

$('#btnQuickBets').addEventListener('click', () => $('#quickBetSheet').classList.toggle('hidden'));
$('#btnRemoveMode').addEventListener('click', () => {
  removeMode = !removeMode;
  $('#btnRemoveMode').classList.toggle('remove-active', removeMode);
  $('#hoverLabel').textContent = removeMode
    ? 'Remove mode — tap a bet to pull it back'
    : 'Tap any zone on the table to bet';
});
$('#btnUndo').addEventListener('click', () => {
  const last = undoStack.pop();
  if (last) send({ t: 'remove', key: last });
});
$('#btnClear').addEventListener('click', () => send({ t: 'clear' }));
$('#btnRefill').addEventListener('click', () => send({ t: 'refill' }));
$('#btnSkip').addEventListener('click', () => send({ t: 'skip' }));
$('#btnRoll').addEventListener('click', () => {
  audio.unlock();
  send({ t: 'roll' });
});

$('#btnMgReady').addEventListener('click', () => {
  audio.unlock();
  send({ t: 'mg_ready' });
  $('#btnMgReady').disabled = true;
  $('#btnMgReady').textContent = 'READY!';
});
$('#btnMgSkipOutro').addEventListener('click', () => send({ t: 'mg_skip_outro' }));

// Secret stealth mobile/mouse gesture: 5 rapid taps on #phasePill toggles host chaos controls
let pillTaps = 0;
let pillTapTimer = null;
$('#phasePill').addEventListener('click', () => {
  pillTaps++;
  clearTimeout(pillTapTimer);
  if (pillTaps >= 5) {
    pillTaps = 0;
    toggleChaosUnlock();
    return;
  }
  pillTapTimer = setTimeout(() => (pillTaps = 0), 1800);
});

// Keyboard & mouse input for mini-games + modal Escape + secret Ctrl+Shift+C host chaos toggle
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('#lbModal').classList.add('hidden');
    $('#chaosDrawer').classList.add('hidden');
    dismissChipEvent();
    return;
  }
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyC') {
    e.preventDefault();
    toggleChaosUnlock();
    return;
  }
  const tag = e.target?.tagName;
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (!inField && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && table?.minigame) {
    e.preventDefault();
  }
  if (!inField && MG_KEYS.has(e.code)) {
    $('#mgOverlay')?.classList.remove('touch-active');
    $('#mgPlayHud')?.classList.remove('touch-active');
    $('.mg-touch-controls')?.classList.remove('force-show');
  }
  keysDown.add(e.code);
  syncDesktopControlsActive();
});
window.addEventListener(
  'touchstart',
  () => {
    $('#mgOverlay')?.classList.add('touch-active');
    $('#mgPlayHud')?.classList.add('touch-active');
  },
  { passive: true },
);
window.addEventListener('keyup', (e) => {
  keysDown.delete(e.code);
  syncDesktopControlsActive();
});
$('#stage3d').addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || e.button !== 0) return;
  if (!table?.minigame || table.minigame.phase !== 'playing') return;
  audio.unlock();
  mouseInput.actionDown = true;
  mouseInput.actionPulse = true;
  $('#mgOverlay')?.classList.remove('touch-active');
  $('#mgPlayHud')?.classList.remove('touch-active');
  $('.mg-touch-controls')?.classList.remove('force-show');
  syncDesktopControlsActive();
});
const releaseMouseAction = () => {
  if (!mouseInput.actionDown) return;
  mouseInput.actionDown = false;
  syncDesktopControlsActive();
};
window.addEventListener('pointerup', releaseMouseAction);
window.addEventListener('pointercancel', releaseMouseAction);
window.addEventListener('blur', clearActiveInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearActiveInputs();
});

// Virtual joystick touch/pointer controls
const joyBase = $('#joyBase');
const joyKnob = $('#joyKnob');
let joyActive = false;
function updateJoy(clientX, clientY) {
  const r = joyBase.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const maxR = r.width / 2 - 18;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) {
    dx = (dx / d) * maxR;
    dy = (dy / d) * maxR;
  }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchInput.x = dx / maxR;
  touchInput.z = dy / maxR;
}
joyBase.addEventListener('pointerdown', (e) => {
  joyActive = true;
  joyBase.setPointerCapture(e.pointerId);
  updateJoy(e.clientX, e.clientY);
});
joyBase.addEventListener('pointermove', (e) => {
  if (joyActive) updateJoy(e.clientX, e.clientY);
});
const resetJoy = () => {
  joyActive = false;
  touchInput.x = 0;
  touchInput.z = 0;
  joyKnob.style.transform = 'translate(0, 0)';
};
joyBase.addEventListener('pointerup', resetJoy);
joyBase.addEventListener('pointercancel', resetJoy);

const bindTouchHold = (sel, field) => {
  const el = $(sel);
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    touchInput[field] = true;
  });
  const off = () => (touchInput[field] = false);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
};
bindTouchHold('#btnMgAction', 'action');
bindTouchHold('#btnMgDash', 'dash');

// Pause chip event auto-dismiss while hovering or focusing inside it
const chipEventCardEl = $('#chipEventCard');
if (chipEventCardEl) {
  const pause = () => {
    chipEventPaused = true;
    clearTimeout(chipEventTimer);
  };
  const resume = () => {
    chipEventPaused = false;
    scheduleChipEventDismiss();
  };
  chipEventCardEl.addEventListener('mouseenter', pause);
  chipEventCardEl.addEventListener('focusin', pause);
  chipEventCardEl.addEventListener('mouseleave', resume);
  chipEventCardEl.addEventListener('focusout', (e) => {
    if (!chipEventCardEl.contains(e.relatedTarget)) resume();
  });
}

// Boot
buildChipRack();
applyChaosVisibility();
route();
if (me?.token) verifySession();
