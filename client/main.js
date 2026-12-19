import { AudioEngine } from './audio.js';
import { CrapsScene3D } from './scene3d.js';
import { MinigameDirector } from './minigames.js';
import { CHIP_COLORS, BET_ZONES, formatBetKey } from './models.js';
import * as D from '../src/drinks.js';
import { CHAOS_LEVELS, DEFAULT_CHAOS_LEVEL } from '../src/chaos.js';
import {
  EMOTE_LIST,
  EMOTE_MAP,
  EMOTE_COOLDOWN_MS,
  getGremlinTraits,
  pickEmoteLine,
} from '../src/emotes.js';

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
let disasterAudioTimer = null;
let disasterAudioActive = false;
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
let selectedTip = 0;
let drinkMenuDismissedForId = null;
let waitressCountdownTimer = null;
let blackoutTimer = null;
let lastWaitressId = null;
let lastEmoteAt = 0;
let emoteCooldownTimer = null;
let selfEmoteTimer = null;
let lastWinnerWonAt = null;
const WIN_TARGET_PRESET_VALUES = [5000, 10000, 25000, 100000];
const MIN_WIN_TARGET = 2000;
const MAX_WIN_TARGET = 10000000;
const playerEmoteBadges = new Map(); // playerId -> { emoji, until }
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
      const myBuzz = Number(table?.players?.[me?.id]?.buzz) || 0;
      const label = D.slurText(formatBetKey(key), myBuzz);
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

const lastChannelVolumes = { music: 0.2, ambience: 0.55, sfx: 0.85 };

function syncAudioState() {
  audio.setGameState({
    phase: table?.phase || 'comeout',
    minigame: table?.minigame || null,
    disaster: disasterAudioActive,
    acid: Boolean(scene3d?.acidMode && !disasterAudioActive && !table?.minigame),
  });
}

function setMixerOpen(open) {
  const panel = $('#audioMixer');
  const btn = $('#btnMute');
  if (!panel) return;
  const shouldOpen = Boolean(open);
  panel.classList.toggle('hidden', !shouldOpen);
  if (btn) btn.setAttribute('aria-expanded', String(shouldOpen));
  if (shouldOpen) {
    $('#chaosDrawer')?.classList.add('hidden');
    syncAudioMixerUI();
  }
}

function syncAudioMixerUI() {
  const s = audio.getSettings();
  renderMuteIcon(s.muted);

  const badge = $('#audioVibeBadge');
  if (badge) {
    badge.textContent = s.modeLabel;
    badge.classList.toggle('acid', s.mode === 'arcade' || s.mode === 'disaster');
  }

  const muteBtn = $('#btnMixerMuteAll');
  const muteIco = $('#mixerMuteIcon');
  const muteLbl = $('#mixerMuteLabel');
  if (muteBtn) {
    muteBtn.classList.toggle('muted', s.muted);
    muteBtn.setAttribute('aria-pressed', String(s.muted));
  }
  if (muteIco) muteIco.innerHTML = s.muted ? SVG_SPEAKER_OFF : SVG_SPEAKER_ON;
  if (muteLbl) muteLbl.textContent = s.muted ? 'Unmute All' : 'Mute All';

  const channels = [
    ['music', '#volMusic', '#volMusicVal'],
    ['ambience', '#volAmbience', '#volAmbienceVal'],
    ['sfx', '#volSfx', '#volSfxVal'],
  ];
  for (const [ch, inputSel, valSel] of channels) {
    const val = Math.round((s[ch] ?? 0) * 100);
    if (val > 0) lastChannelVolumes[ch] = s[ch];
    const input = $(inputSel);
    const valEl = $(valSel);
    const chBtn = document.querySelector(`[data-mute-channel="${ch}"]`);
    if (input && document.activeElement !== input) input.value = String(val);
    if (valEl) valEl.textContent = `${val}%`;
    if (chBtn) {
      chBtn.classList.toggle('is-zero', val === 0);
      chBtn.setAttribute('aria-pressed', String(val === 0));
    }
  }
}

function renderMuteIcon(muted) {
  const btn = $('#btnMute');
  if (!btn) return;
  btn.innerHTML = muted ? SVG_SPEAKER_OFF : SVG_SPEAKER_ON;
  btn.classList.toggle('is-muted', Boolean(muted));
  btn.setAttribute('aria-label', muted ? 'Audio mixer (muted)' : 'Audio mixer');
}

audio.onStateChange = () => syncAudioMixerUI();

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
    { bind: 'move', keys: ['WASD', 'Arrows'], label: 'Air-Steer / Dive' },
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
  if (id !== '#screenTable') closeVictoryDialog();
  for (const s of $$('.screen')) s.classList.add('hidden');
  $(id).classList.remove('hidden');
}

function route() {
  const m = location.pathname.match(/^\/t\/([A-Z0-9]{4})$/i);
  const code = m && m[1].toUpperCase();
  if (!me) {
    disconnect();
    audio.setTableActive(false);
    setMixerOpen(false);
    return showScreen('#screenJoin');
  }
  if (!code) {
    disconnect();
    audio.setTableActive(false);
    setMixerOpen(false);
    $('#lobbyName').textContent = me.name;
    return showScreen('#screenLobby');
  }
  currentCode = code;
  $('#tableCode').textContent = code;
  showScreen('#screenTable');
  init3D();
  connect(code);
  audio.setTableActive(true);
  syncAudioState();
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
        const myBuzz = Number(table?.players?.[me?.id]?.buzz) || 0;
        $('#hoverLabel').textContent = removeMode
          ? 'Remove mode — tap a bet to pull it back'
          : D.slurText('Tap any zone on the table to bet', myBuzz);
        return;
      }
      const z = BET_ZONES.find((b) => b.key === key);
      const myP = table?.players?.[me?.id];
      const myAmt = myP?.bets?.[key] || 0;
      const lbl = D.slurText(z?.label || key, Number(myP?.buzz) || 0);
      $('#hoverLabel').textContent = removeMode
        ? `Remove ${lbl} (${myAmt ? '$' + myAmt : 'empty'})`
        : `${lbl} ${z?.sub ? `(${z.sub})` : ''} · Your bet: $${fmt(myAmt)}`;
    },
    onDiceLand: () => audio.diceLand(),
    onWaitressClick: () => openDrinkMenu(),
    audio,
  });
  scene3d.setOtherBadgesVisible(showOtherBadges);

  mgDirector = new MinigameDirector(scene3d, audio, {
    getMyId: () => me?.id,
    getInput,
    getDrinkMod: () => getMyDrinkMod(),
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
  if (!table || table.minigame || table.winner) return;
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
  const myBuzz = Number(table.players?.[me?.id]?.buzz) || 0;
  sheet.innerHTML = items
    .map(([k, lbl]) => {
      const amt = table.players?.[me?.id]?.bets?.[k] || 0;
      return `<button class="btn tiny ${amt ? 'active' : ''}" data-qbet="${k}">${escapeHtml(D.slurText(lbl, myBuzz))}${amt ? ` ($${amt})` : ''}</button>`;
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
  clearTimeout(disasterAudioTimer);
  disasterAudioTimer = null;
  disasterAudioActive = false;
  setEmoteBarOpen(false);
  dismissChipEvent();
  closeVictoryDialog();
  lastWinnerWonAt = null;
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
    if (msg.t === 'emote' && msg.emote) {
      const fire = () => {
        if ($('#screenTable')?.classList.contains('hidden')) return;
        scene3d?.avatars?.triggerEmote(msg.playerId, msg.emote, {
          lineIdx: msg.lineIdx || 0,
          customBubble: msg.customBubble || null,
          customLine: msg.customLine || null,
        });
        pulsePlayerChipEmote(msg.playerId, msg.emote);
      };
      if (msg.delayMs > 0) setTimeout(fire, Math.min(4000, Number(msg.delayMs) || 0));
      else fire();
      return;
    }
    if (msg.t === 'roll' && msg.roll) {
      const r = msg.roll;
      const preBank = table?.players?.[me?.id]?.bankroll ?? null;
      const preWager = sumBets(table?.players?.[me?.id]?.bets);
      pendingRollTable = msg.table || table;
      rollAnimating = true;
      $('#btnRoll').disabled = true;
      const shooterPos = scene3d?.avatars?.getShooterHandWorldPos(r.shooter) || null;
      scene3d?.avatars?.onRollStart(r.shooter);
      audio.diceThrow();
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
              const multTag = l.drinkMult && l.drinkMult !== 1 ? ` [${l.drinkMult}×🍸]` : '';
              const note = l.stay
                ? `+$${fmt(l.win)}${multTag} (stays up)`
                : `+$${fmt(l.win)}${multTag} (+$${fmt(l.stake)} back)`;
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
          if (mine.drinkBonus && mine.drinkLabel) {
            lines.push({
              kind: mine.drinkBonus > 0 ? 'win' : 'lose',
              icon: '🍸',
              label: `${mine.drinkLabel}${mine.drinkMult ? ` (${mine.drinkMult}×)` : ''}`,
              right: `${fmtSigned(mine.drinkBonus)}${mine.chaosGain ? ` · +${mine.chaosGain} Chaos` : ''}`,
            });
          } else if (mine.chaosGain) {
            lines.push({
              kind: 'chaos',
              icon: '✨',
              label: `Buzzed Bonus`,
              right: `+${mine.chaosGain} Chaos Pts`,
            });
          }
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
        if (msg.waitress && table) {
          table.waitress = msg.waitress;
          handleWaitressArrive(msg.waitress);
        }
        if (r.shooterBuzz >= 2) {
          toast(`🥴 Drunk shooter throw! The dice flew sideways!`, 'chaos');
        }
        if (msg.minigame) {
          currentMorphStage = 'closeup';
          renderTable({ suppressAutoDelta: true });
          mgDirector?.applyMinigameState(msg.minigame);
          renderMinigameOverlay(msg.minigame, 'closeup');
        } else {
          scene3d?.avatars?.onRollSettled(r, table);
          if (msg.botBailouts?.length) {
            const b = msg.botBailouts[0];
            setTimeout(() => {
              if (!table || table.minigame) return;
              audio.bailoutTrombone();
              scene3d?.avatars?.onBailout(b.playerId, b.name);
              toast(`${b.name} took a $1,000 bailout!`, '');
            }, 1400);
          }
          if (table?.winner || msg.winner) {
            syncVictoryDialog(table);
          } else if (r.pointMade) {
            audio.crowdCheer(1.25);
          } else if (r.event?.includes('front line winner')) {
            audio.crowdCheer(1.0);
          } else if (r.sevenOut) {
            audio.crowdGroan(1.2);
          } else if (r.event?.startsWith('Craps')) {
            audio.crowdGroan(0.85);
          } else if (mine?.net > 0) {
            audio.crowdCheer(mine.net >= 100 ? 1.1 : 0.7);
          }
        }
      };

      if (scene3d) {
        scene3d.playDiceRoll(r.d1, r.d2, onSettled, shooterPos, { shooterBuzz: r.shooterBuzz || 0 });
      } else onSettled();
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
      scene3d?.avatars?.onBailout(msg.playerId, msg.name);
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

    if (msg.t === 'waitress_arrive' && msg.waitress) {
      handleWaitressArrive(msg.waitress);
    }

    if (msg.t === 'waitress_leave') {
      lastWaitressId = null;
      syncWaitressUI(null);
      scene3d?.syncWaitress(null);
      if (msg.name) toast(`🍸 ${msg.name} headed back to the bar!`, '');
    }

    if (msg.t === 'drink_event') {
      handleDrinkEvent(msg);
    }

    if (msg.t === 'drunk_slip') {
      if (msg.playerId === me?.id) {
        audio.hiccup();
        const parts = [];
        if (msg.fromKey && msg.toKey) {
          parts.push(`Meant ${formatBetKey(msg.fromKey)} → slid to ${formatBetKey(msg.toKey)}!`);
        }
        if (msg.sideHiccup) {
          parts.push(`Hiccuped an extra $${msg.sideHiccup.amount} onto ${formatBetKey(msg.sideHiccup.key)}!`);
        }
        toast(`🥴 ${msg.quip || 'Fat-fingered!'} ${parts.join(' ')}`, 'chaos');
      } else if (msg.fromKey && msg.toKey) {
        toast(`🥴 ${msg.name} hiccuped their bet from ${formatBetKey(msg.fromKey)} → ${formatBetKey(msg.toKey)}!`, '');
      }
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

    if (msg.t === 'table_reset' || msg.t === 'table_endless') {
      undoStack = [];
      prevMyBank = null;
      prevMyOnTable = null;
      lastWinnerWonAt = null;
      closeVictoryDialog();
      if (msg.table) {
        table = msg.table;
        renderTable({ suppressAutoDelta: true });
      }
      return;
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
      if (table?.winner || msg.winner) syncVictoryDialog(table);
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
  disasterAudioActive = true;
  clearTimeout(disasterAudioTimer);
  disasterAudioTimer = setTimeout(() => {
    disasterAudioTimer = null;
    disasterAudioActive = false;
    syncAudioState();
  }, 3800);
  syncAudioState();
  audio.disasterSfx(d.kind);
  showDisasterBanner(d);
  scene3d?.disasters.play(d);
  scene3d?.avatars?.onDisaster(d);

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
  const myP = table.players?.[me?.id];
  const myBuzz = Math.max(0, Number(myP?.buzz) || 0);
  const myTier = D.getBuzzTier(myBuzz);
  const myHallucinate = Boolean(myP?.activeDrink?.id === 'absinthe' && !myP?.activeDrink?.wateredDown);
  scene3d?.syncTable(table, me?.id);
  scene3d?.syncWaitress(table.minigame ? null : table.waitress);
  scene3d?.setDrunkState({
    buzz: myBuzz,
    wobble: myP?.blackoutBuff?.kind === 'drunken_master' ? myTier.wobble * 0.35 : myTier.wobble,
    hallucinate: myHallucinate,
    blackoutBuff: myP?.blackoutBuff?.kind || null,
  });
  scene3d?.avatars?.syncPlayers(table, me?.id);

  const stEl = $('#screenTable');
  if (stEl) {
    stEl.dataset.buzz = String(myTier.tier);
    stEl.dataset.absinthe = myHallucinate ? '1' : '0';
    stEl.dataset.hangover = myP?.blackoutBuff?.kind === 'hangover' ? '1' : '0';
    stEl.dataset.drunkMaster = myP?.blackoutBuff?.kind === 'drunken_master' ? '1' : '0';
  }

  // Chaos selector & pill sync
  const chaosKey = table.chaosLevel && CHAOS_LEVELS[table.chaosLevel] ? table.chaosLevel : DEFAULT_CHAOS_LEVEL;
  const chaosCfg = CHAOS_LEVELS[chaosKey];
  if ($('#chaosSelect')) $('#chaosSelect').value = chaosKey;
  const chaosPill = $('#chaosPill');
  if (chaosPill && chaosCfg) {
    chaosPill.textContent = `${chaosCfg.icon} ${chaosCfg.label.toUpperCase()}`;
    chaosPill.classList.toggle('classic', chaosKey === 'classic');
    chaosPill.title = chaosCfg.description;
  }

  // Phase pill
  const pill = $('#phasePill');
  if (table.phase === 'point' && table.point) {
    pill.textContent = D.slurText(`POINT: ${table.point}`, myBuzz);
    pill.style.borderColor = '#e0b24c';
    pill.style.color = '#f0c969';
  } else {
    pill.textContent = D.slurText('COME OUT', myBuzz);
    pill.style.borderColor = '#d4a23a';
    pill.style.color = '#f0c969';
  }

  // Target pill
  const targetPill = $('#targetPill');
  const winTarget = Number(table.winTarget) || 0;
  if (targetPill) {
    targetPill.classList.toggle('won', Boolean(table.winner));
    targetPill.classList.toggle('endless', !table.winner && !winTarget);
    if (table.winner) {
      targetPill.textContent = `🏆 WON`;
      targetPill.title = `${table.winner.name} won with $${fmt(table.winner.netWorth)}`;
    } else if (winTarget > 0) {
      const myNet = myP ? (Number(myP.bankroll) || 0) + sumBets(myP.bets) : 0;
      const myPct = Math.min(100, Math.round((myNet / winTarget) * 100));
      targetPill.textContent = `🎯 $${fmt(winTarget)}`;
      targetPill.title = `Win target: $${fmt(winTarget)} · Your total: $${fmt(myNet)} (${myPct}%)`;
    } else {
      targetPill.textContent = `∞ ENDLESS`;
      targetPill.title = 'Endless mode — no win target';
    }
  }

  // Players strip (hide disconnected auto-fill bots so departed bots never clutter the strip)
  const ps = $('#players');
  const seated = table.order
    .map((id) => table.players[id])
    .filter((p) => p && (!p.isBot || p.connected));
  const netById = new Map(seated.map((p) => [p.id, (Number(p.bankroll) || 0) + sumBets(p.bets)]));
  const maxNet = seated.reduce((m, p) => Math.max(m, netById.get(p.id) || 0), 0);
  const leaders = maxNet > 1000 && seated.length > 1
    ? new Set(seated.filter((p) => netById.get(p.id) === maxNet).map((p) => p.id))
    : new Set();
  ps.innerHTML = seated
    .map((p) => {
      const isShooter = table.shooter === p.id;
      const opacity = p.connected ? 1 : 0.45;
      const netWorth = netById.get(p.id) || 0;
      const pct = winTarget > 0 ? Math.min(100, Math.round((netWorth / winTarget) * 100)) : 0;
      const isNearWin = winTarget > 0 && pct >= 75;
      const isLeader = leaders.has(p.id) && leaders.size === 1;
      const chipTitle = winTarget > 0
        ? `${p.name}${p.isBot ? ' (BOT)' : ''}: $${fmt(netWorth)} / $${fmt(winTarget)} (${pct}%)`
        : `${p.name}${p.isBot ? ' (BOT)' : ''}: $${fmt(netWorth)}`;
      const badge = playerEmoteBadges.get(p.id);
      const badgeHtml = badge && badge.until > Date.now()
        ? `<span class="player-emote-badge" aria-hidden="true">${escapeHtml(badge.emoji)}</span>`
        : '';
      const botHtml = p.isBot ? '<span class="player-bot-tag">BOT</span>' : '';
      const pTier = D.getBuzzTier(p.buzz || 0);
      const bacHtml = pTier.tier > 0
        ? `<span class="bac-badge" title="${escapeHtml(pTier.label)} · BAC ${D.formatBac(p.buzz || 0)}%">${pTier.icon}${D.formatBac(p.buzz || 0)}</span>`
        : '';
      const cls = [
        'player-chip',
        isShooter ? 'shooter' : '',
        p.isBot ? 'is-bot' : '',
        winTarget > 0 ? 'has-target' : '',
        isNearWin ? 'near-win' : '',
      ].filter(Boolean).join(' ');
      const style = `opacity:${opacity}${winTarget > 0 ? `;--win-pct:${pct}%` : ''}`;
      return `<div class="${cls}" data-player-id="${escapeHtml(p.id)}" title="${escapeHtml(chipTitle)}" style="${style}">
        <span class="player-dot" style="background:${p.color}"></span>
        <b>${isLeader ? '👑 ' : ''}${isShooter ? '🎲 ' : ''}${escapeHtml(p.name)}</b>${botHtml}
        <span>$${fmt(p.bankroll)}</span>${bacHtml}${badgeHtml}
      </div>`;
    })
    .join('');

  // Sync Table Bots toggle button label with server state
  const botsBtn = $('#btnToggleBots');
  if (botsBtn) botsBtn.textContent = `🎭 Table Bots: ${table.botsEnabled !== false ? 'AUTO' : 'OFF'}`;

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

  const isWon = Boolean(table.winner);
  $('#btnRefill').classList.toggle('hidden', isWon || !myP || myP.bankroll >= 100);
  const amShooter = table.shooter === me?.id;
  $('#btnRoll').disabled = isWon || !amShooter || Boolean(table.minigame) || rollAnimating;
  const rollLabel = $('#btnRoll span');
  if (rollLabel) {
    const rawRollTxt = isWon ? 'GAME OVER' : table.minigame ? 'PLAYING' : amShooter ? 'ROLL' : 'Waiting…';
    rollLabel.textContent = (isWon || table.minigame) ? rawRollTxt : D.slurText(rawRollTxt, myBuzz);
  }
  $('#btnSkip').classList.toggle('hidden', isWon || amShooter || !table.shooter);

  // Drink status pill in betting dock
  const drinkPill = $('#myDrinkPill');
  if (drinkPill && myP) {
    const hasStatus = myBuzz > 0 || Boolean(myP.activeDrink) || Boolean(myP.blackoutBuff) || Boolean(myP.waterShield);
    drinkPill.classList.toggle('hidden', !hasStatus);
    drinkPill.classList.toggle('master', myP.blackoutBuff?.kind === 'drunken_master');
    drinkPill.classList.toggle('hangover', myP.blackoutBuff?.kind === 'hangover');
    if (hasStatus) {
      const mod = D.computePlayerRollModifiers(myP, () => 0.5);
      const lbl = myP.blackoutBuff?.kind === 'drunken_master'
        ? `🥋 MASTER (${myP.blackoutBuff.rollsLeft}r)`
        : myP.blackoutBuff?.kind === 'hangover'
          ? `☀️ HANGOVER (${myP.blackoutBuff.rollsLeft}r)`
          : myP.activeDrink
            ? `${myP.activeDrink.icon || '🍸'} ${myP.activeDrink.rollsLeft}r`
            : `${myTier.icon || '🍺'} ${myTier.label}`;
      $('#myDrinkLabel').textContent = lbl;
      $('#myDrinkVal').textContent = mod.isWild
        ? '0.5–3.5×'
        : `${mod.payoutMult}×${myP.waterShield ? ' 🛡' : ''}`;
    }
  }

  // Hide betting dock & table chrome during mini-game (keep visible while dice are still rolling!)
  const hideForMg = Boolean(table.minigame) && !rollAnimating;
  $('#betDock').classList.toggle('hidden', hideForMg);
  $('#hudChrome').classList.toggle('hidden', hideForMg);
  $('#chipEventRegion')?.classList.toggle('hidden', hideForMg);
  if (hideForMg || table.chaosLevel === 'classic') {
    if (hideForMg) setMixerOpen(false);
    syncWaitressUI(null);
    $('#drinkMenuCard')?.classList.add('hidden');
  } else {
    syncWaitressUI(table.waitress);
  }

  renderMyBetsBar(myP);
  renderQuickBets();
  syncAudioState();
  syncVictoryDialog(table);
}

// ---------- Victory Podium Modal ----------
function closeVictoryDialog() {
  const dlg = $('#victoryDialog');
  if (dlg?.open) dlg.close();
}

function updateVictoryPlayAgainLabel() {
  const sel = $('#victoryTargetSelect');
  const btn = $('#btnVictoryPlayAgain');
  if (!sel || !btn) return;
  btn.textContent = sel.value === 'endless' ? 'Play Again (Endless)' : `Play Again ($${fmt(Number(sel.value))})`;
}

function syncVictoryDialog(t) {
  const dlg = $('#victoryDialog');
  if (!dlg) return;
  const w = t?.winner;
  if (!w) {
    closeVictoryDialog();
    return;
  }
  if (t.minigame || rollAnimating) return;

  const isMe = w.id === me?.id;
  $('#victoryTitle').textContent = isMe ? 'YOU WIN THE TABLE!' : `${w.name} WINS!`;
  const rollTxt = w.rolls === 1 ? '1 roll' : `${fmt(w.rolls)} rolls`;
  $('#victorySub').textContent =
    `Reached $${fmt(w.netWorth)} vs the $${fmt(w.target)} target in ${rollTxt}.`;

  const standings = Array.isArray(w.standings) && w.standings.length
    ? w.standings
    : [{ rank: 1, id: w.id, name: w.name, color: w.color, netWorth: w.netWorth, bankroll: w.bankroll, onTable: w.onTable, bailouts: w.bailouts }];

  $('#victoryStandings').innerHTML = standings
    .map((s) => {
      const cls = s.rank === 1 ? 'outro-row first' : 'outro-row';
      const split = s.onTable > 0 ? ` <span class="outro-score">($${fmt(s.bankroll)} + $${fmt(s.onTable)})</span>` : '';
      const bail = s.bailouts > 0 ? ` <span class="outro-score">· ${s.bailouts} bailout${s.bailouts === 1 ? '' : 's'}</span>` : '';
      return `<div class="${cls}">
        <span class="outro-left">
          <span class="outro-rank">${s.rank === 1 ? '🏆' : `#${s.rank}`}</span>
          <span class="outro-dot" style="background:${escapeHtml(s.color || '#f0c969')}"></span>
          <span>${escapeHtml(s.name)}${s.id === me?.id ? ' (You)' : ''}</span>${split}${bail}
        </span>
        <span class="outro-payout pos">$${fmt(s.netWorth)}</span>
      </div>`;
    })
    .join('');

  if (lastWinnerWonAt !== w.wonAt) {
    const sel = $('#victoryTargetSelect');
    if (sel) {
      sel.querySelector('option[data-custom="1"]')?.remove();
      const targetVal = Number(w.target);
      if (targetVal > 0 && !WIN_TARGET_PRESET_VALUES.includes(targetVal)) {
        const opt = document.createElement('option');
        opt.value = String(targetVal);
        opt.textContent = `$${fmt(targetVal)}`;
        opt.dataset.custom = '1';
        sel.insertBefore(opt, sel.querySelector('option[value="endless"]'));
      }
      sel.value = targetVal > 0 ? String(targetVal) : '10000';
      updateVictoryPlayAgainLabel();
    }
    lastWinnerWonAt = w.wonAt;
    audio.victoryJingle();
    audio.crowdCheer(1.4);
  }

  if (!dlg.open) dlg.showModal();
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
    syncAudioState();
    return;
  }
  syncAudioState();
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
  } else if (hud.drunkMod?.drunkMaster) {
    spec.classList.remove('hidden');
    spec.textContent = `🥋 DRUNKEN MASTER BONUS`;
  } else if (hud.drunkMod?.buzz >= 2) {
    spec.classList.remove('hidden');
    spec.textContent = `🥴 DRUNK BONUS · HICCUP POWER`;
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
  $('#lbBody').innerHTML = '<tr><td colspan="6">Loading…</td></tr>';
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
              <td>${(r.tableWins || 0) > 0 ? `🏆 ${fmt(r.tableWins)}` : '0'}</td>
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
      : `<tr><td colspan="${showChaosCols ? 9 : 6}">No players yet — start rolling!</td></tr>`;
  } catch {
    $('#lbBody').innerHTML = '<tr><td colspan="6">Could not load leaderboard.</td></tr>';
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

function parseCustomTarget(raw) {
  const cleaned = String(raw || '').replace(/[$,\s_]/g, '');
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return { error: `Enter a whole number between $${fmt(MIN_WIN_TARGET)} and $${fmt(MAX_WIN_TARGET)}.` };
  }
  const value = Math.floor(Number(cleaned));
  if (!Number.isFinite(value) || value < MIN_WIN_TARGET || value > MAX_WIN_TARGET) {
    return { error: `Win target must be between $${fmt(MIN_WIN_TARGET)} and $${fmt(MAX_WIN_TARGET)}.` };
  }
  return { value };
}

function setCustomTargetError(msg) {
  const input = $('#customTargetInput');
  const errEl = $('#customTargetError');
  if (errEl) errEl.textContent = msg || '';
  if (input) {
    if (msg) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

for (const radio of $$('input[name="winTargetPreset"]')) {
  radio.addEventListener('change', () => {
    const isCustom = radio.value === 'custom' && radio.checked;
    $('#customTargetWrap')?.classList.toggle('hidden', !isCustom);
    if (isCustom) {
      setCustomTargetError('');
      $('#customTargetInput')?.focus();
    } else {
      setCustomTargetError('');
    }
  });
}

$('#customTargetInput')?.addEventListener('input', () => {
  setCustomTargetError('');
});
$('#customTargetInput')?.addEventListener('blur', () => {
  const input = $('#customTargetInput');
  const selected = $('input[name="winTargetPreset"]:checked')?.value;
  if (selected !== 'custom' || !input?.value.trim()) return;
  const parsed = parseCustomTarget(input.value);
  if (parsed.error) setCustomTargetError(parsed.error);
});

function syncChaosLevelDesc() {
  const selected = $('input[name="chaosLevelPreset"]:checked')?.value || DEFAULT_CHAOS_LEVEL;
  const cfg = CHAOS_LEVELS[selected] || CHAOS_LEVELS[DEFAULT_CHAOS_LEVEL];
  const descEl = $('#chaosLevelDesc');
  if (descEl && cfg) descEl.textContent = cfg.description;
}

for (const radio of $$('input[name="chaosLevelPreset"]')) {
  radio.addEventListener('change', syncChaosLevelDesc);
}
syncChaosLevelDesc();

$('#newTableForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  audio.unlock();
  const preset = $('input[name="winTargetPreset"]:checked')?.value || '10000';
  const chaosLevel = $('input[name="chaosLevelPreset"]:checked')?.value || DEFAULT_CHAOS_LEVEL;
  let winTarget = 10000;
  if (preset === 'endless') {
    winTarget = null;
  } else if (preset === 'custom') {
    const parsed = parseCustomTarget($('#customTargetInput')?.value || '');
    if (parsed.error) {
      setCustomTargetError(parsed.error);
      $('#customTargetInput')?.focus();
      return;
    }
    winTarget = parsed.value;
  } else {
    winTarget = Number(preset) || 10000;
  }

  const btn = $('#btnNewTable');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/table', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ winTarget, chaosLevel }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.code) {
      toast(data.error || 'Could not start table', 'err');
      if (preset === 'custom') setCustomTargetError(data.error || 'Invalid win target');
      return;
    }
    go(`/t/${data.code}`);
  } catch {
    toast('Could not start table', 'err');
  } finally {
    if (btn) btn.disabled = false;
  }
});

$('#victoryDialog')?.addEventListener('cancel', (e) => {
  if (table?.winner) e.preventDefault();
});
$('#victoryTargetSelect')?.addEventListener('change', updateVictoryPlayAgainLabel);
$('#btnVictoryPlayAgain')?.addEventListener('click', () => {
  audio.unlock();
  const val = $('#victoryTargetSelect')?.value || '10000';
  const winTarget = val === 'endless' ? null : Number(val);
  send({ t: 'table_reset', winTarget });
});
$('#btnVictoryEndless')?.addEventListener('click', () => {
  audio.unlock();
  send({ t: 'table_continue_endless' });
});
$('#btnVictoryLobby')?.addEventListener('click', () => {
  closeVictoryDialog();
  go('/');
});

$('#codeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  audio.unlock();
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

$('#btnMute').addEventListener('click', (e) => {
  e.stopPropagation();
  audio.unlock();
  const isHidden = $('#audioMixer')?.classList.contains('hidden');
  setMixerOpen(isHidden);
});
$('#btnCloseMixer')?.addEventListener('click', () => setMixerOpen(false));
$('#btnMixerMuteAll')?.addEventListener('click', () => {
  audio.unlock();
  audio.toggleMute();
  syncAudioMixerUI();
});
for (const [ch, sel] of [
  ['music', '#volMusic'],
  ['ambience', '#volAmbience'],
  ['sfx', '#volSfx'],
]) {
  $(sel)?.addEventListener('input', (e) => {
    audio.unlock();
    const v = Math.max(0, Math.min(100, Number(e.target.value) || 0)) / 100;
    if (v > 0) lastChannelVolumes[ch] = v;
    audio.setChannelVolume(ch, v);
  });
}
for (const btn of $$('[data-mute-channel]')) {
  btn.addEventListener('click', () => {
    audio.unlock();
    const ch = btn.dataset.muteChannel;
    const cur = audio.getSettings()[ch] ?? 0;
    if (cur > 0) {
      lastChannelVolumes[ch] = cur;
      audio.setChannelVolume(ch, 0);
    } else {
      audio.setChannelVolume(ch, lastChannelVolumes[ch] || (ch === 'music' ? 0.2 : 0.5));
    }
  });
}
document.addEventListener('click', (e) => {
  const mixer = $('#audioMixer');
  if (!mixer || mixer.classList.contains('hidden')) return;
  if (mixer.contains(e.target) || $('#btnMute')?.contains(e.target)) return;
  setMixerOpen(false);
});
// Auto-unlock audio on first table interaction (direct /t/CODE visits).
const unlockOnGesture = () => {
  if (audio.tableActive || !$('#screenTable')?.classList.contains('hidden')) {
    audio.unlock();
  }
};
window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
window.addEventListener('keydown', unlockOnGesture, { passive: true });
syncAudioMixerUI();

$('#btnCam').addEventListener('click', () => {
  const mode = scene3d?.cycleCameraPreset();
  toast(`Camera: ${mode}`, '');
});

$('#chaosSelect').addEventListener('change', (e) => {
  send({ t: 'chaos_level', level: e.target.value });
});

$('#btnForceChaos').addEventListener('click', () => {
  const willOpen = $('#chaosDrawer').classList.contains('hidden');
  $('#chaosDrawer').classList.toggle('hidden');
  if (willOpen) setMixerOpen(false);
});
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

$('#btnQuickBets').addEventListener('click', () => {
  const willOpen = $('#quickBetSheet').classList.contains('hidden');
  $('#quickBetSheet').classList.toggle('hidden');
  if (willOpen) setEmoteBarOpen(false);
});
$('#btnEmote')?.addEventListener('click', () => {
  const willOpen = $('#emoteBar')?.classList.contains('hidden');
  setEmoteBarOpen(Boolean(willOpen));
  if (willOpen) $('#quickBetSheet')?.classList.add('hidden');
});
let showOtherBadges = false;
try {
  showOtherBadges = localStorage.getItem('showOtherBadges') === '1';
} catch {}
const syncBadgesBtn = () => {
  const btn = $('#btnBadges');
  if (!btn) return;
  btn.classList.toggle('active', showOtherBadges);
  btn.setAttribute('aria-pressed', showOtherBadges ? 'true' : 'false');
};
syncBadgesBtn();
$('#btnBadges')?.addEventListener('click', () => {
  showOtherBadges = !showOtherBadges;
  try {
    localStorage.setItem('showOtherBadges', showOtherBadges ? '1' : '0');
  } catch {}
  scene3d?.setOtherBadgesVisible(showOtherBadges);
  syncBadgesBtn();
});
$('#btnToggleBots')?.addEventListener('click', () => {
  audio.unlock();
  send({ t: 'toggle_bots' });
});
$('#btnBotEmote')?.addEventListener('click', () => {
  audio.unlock();
  send({ t: 'bot_emote' });
});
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
    closeDrinkMenu();
    setMixerOpen(false);
    setEmoteBarOpen(false);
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
  if (!inField && e.code === 'KeyM' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    audio.unlock();
    audio.toggleMute();
    syncAudioMixerUI();
    return;
  }
  if (
    !inField &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !table?.minigame &&
    !$('#victoryDialog')?.open &&
    !$('#screenTable')?.classList.contains('hidden') &&
    /^[1-6]$/.test(e.key)
  ) {
    const emote = EMOTE_LIST[Number(e.key) - 1];
    if (emote) {
      e.preventDefault();
      triggerMyEmote(emote.id);
      return;
    }
  }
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
  audio.setTabHidden(document.hidden);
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

// ---------- Emotes & Solo Preview Bot Crowd ----------
function buildEmoteBar() {
  const bar = $('#emoteBar');
  if (!bar) return;
  bar.innerHTML = EMOTE_LIST.map(
    (e) =>
      `<button type="button" class="emote-btn" data-emote="${escapeHtml(e.id)}" style="--emote-color:${escapeHtml(e.color)}" title="${escapeHtml(e.label)} (${escapeHtml(e.hotkey)})">` +
      `<span class="emote-emoji" aria-hidden="true">${escapeHtml(e.emoji)}</span>` +
      `<span>${escapeHtml(e.label)}</span>` +
      `<kbd class="emote-key">${escapeHtml(e.hotkey)}</kbd>` +
      `</button>`,
  ).join('');
  for (const btn of bar.querySelectorAll('[data-emote]')) {
    btn.addEventListener('click', () => triggerMyEmote(btn.dataset.emote));
  }
}

function setEmoteBarOpen(open) {
  const bar = $('#emoteBar');
  const btn = $('#btnEmote');
  if (!bar || !btn) return;
  bar.classList.toggle('hidden', !open);
  btn.classList.toggle('active', open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function setEmoteCooldownUI(onCooldown) {
  for (const btn of $$('#emoteBar .emote-btn')) {
    btn.classList.toggle('on-cooldown', onCooldown);
    btn.disabled = onCooldown;
  }
}

function showSelfEmoteBubble(def) {
  const el = $('#selfEmoteBubble');
  if (!el || !def) return;
  el.textContent = `${def.emoji} YOU: ${def.bubble}`;
  el.style.setProperty('--self-emote-color', def.color || '#ffd166');
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(selfEmoteTimer);
  selfEmoteTimer = setTimeout(() => el.classList.add('hidden'), 2250);
}

function pulsePlayerChipEmote(playerId, emoteId) {
  const def = EMOTE_MAP[emoteId];
  if (!def || !playerId) return;
  playerEmoteBadges.set(playerId, { emoji: def.emoji, until: Date.now() + 2600 });
  const chip = document.querySelector(`.player-chip[data-player-id="${CSS.escape(String(playerId))}"]`);
  if (!chip) return;
  chip.classList.remove('emote-pulse');
  void chip.offsetWidth;
  chip.classList.add('emote-pulse');
  let badge = chip.querySelector('.player-emote-badge');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'player-emote-badge';
    badge.setAttribute('aria-hidden', 'true');
    chip.appendChild(badge);
  }
  badge.textContent = def.emoji;
  setTimeout(() => {
    const rec = playerEmoteBadges.get(playerId);
    if (rec && rec.until <= Date.now()) {
      playerEmoteBadges.delete(playerId);
      badge.remove();
    }
  }, 2650);
}

function triggerMyEmote(emoteId) {
  const def = EMOTE_MAP[emoteId];
  if (!def || !table || table.minigame) return;
  if ($('#screenTable')?.classList.contains('hidden')) return;
  const now = Date.now();
  if (now - lastEmoteAt < EMOTE_COOLDOWN_MS) return;
  lastEmoteAt = now;
  audio.unlock();

  const lineIdx = Math.floor(Math.random() * 16);
  send({ t: 'emote', emote: emoteId, lineIdx });
  audio.playEmoteSfx(emoteId);
  const myTraits = getGremlinTraits(me?.id || 'local', me?.name || 'You');
  audio.speakLine(pickEmoteLine(emoteId, lineIdx), {
    pitch: myTraits.voicePitch,
    rate: myTraits.voiceRate,
    priority: true,
  });
  showSelfEmoteBubble(def);
  pulsePlayerChipEmote(me?.id, emoteId);
  if (emoteId === 'rage') scene3d?.addScreenShake(0.16);

  setEmoteCooldownUI(true);
  clearTimeout(emoteCooldownTimer);
  emoteCooldownTimer = setTimeout(() => setEmoteCooldownUI(false), EMOTE_COOLDOWN_MS);
}

// ---------- Cocktail Waitress & Drink Menu UI ----------
function getMyDrinkMod() {
  const myP = table?.players?.[me?.id];
  if (!myP) return { buzz: 0, wobble: 0, minigameSpeedMult: 1, drunkMaster: false };
  const buzz = Math.max(0, Number(myP.buzz) || 0);
  const tier = D.getBuzzTier(buzz);
  return {
    buzz,
    wobble: tier.wobble,
    minigameSpeedMult: D.getPlayerMinigameSpeedMult(myP),
    drunkMaster: myP.blackoutBuff?.kind === 'drunken_master',
  };
}

function openDrinkMenu() {
  if (!table?.waitress?.active || table.minigame) return;
  drinkMenuDismissedForId = null;
  $('#drinkMenuCard')?.classList.remove('hidden');
  renderDrinkMenu(table.waitress);
}

function closeDrinkMenu() {
  if (table?.waitress?.id) drinkMenuDismissedForId = table.waitress.id;
  $('#drinkMenuCard')?.classList.add('hidden');
}

function handleWaitressArrive(w) {
  if (!w || !w.active || w.id === lastWaitressId) return;
  lastWaitressId = w.id;
  drinkMenuDismissedForId = null;
  audio.waitressBell();
  toast(`🍸 ${w.name} arrived: "${w.greeting}"`, 'chaos');
  syncWaitressUI(w);
  scene3d?.syncWaitress(w);
}

function syncWaitressUI(w) {
  const banner = $('#waitressBanner');
  const card = $('#drinkMenuCard');
  clearInterval(waitressCountdownTimer);
  waitressCountdownTimer = null;

  if (!w || !w.active) {
    banner?.classList.add('hidden');
    card?.classList.add('hidden');
    return;
  }

  banner?.classList.remove('hidden');
  if ($('#waitressBannerName')) $('#waitressBannerName').textContent = `${w.name} is here!`;
  if ($('#drinkMenuTitle')) $('#drinkMenuTitle').textContent = `🍸 ${w.name.toUpperCase()}'S TRAY`;

  const updateTick = () => {
    const rem = Math.max(0, Math.ceil((w.leavesAt - (Date.now() + serverSkew)) / 1000));
    const txt = `${rem}s`;
    if ($('#waitressBannerTimer')) $('#waitressBannerTimer').textContent = txt;
    if ($('#drinkTimerChip')) $('#drinkTimerChip').textContent = txt;
  };
  updateTick();
  waitressCountdownTimer = setInterval(updateTick, 500);

  if (drinkMenuDismissedForId !== w.id && !table?.minigame) {
    card?.classList.remove('hidden');
  }
  renderDrinkMenu(w);
}

function renderDrinkMenu(w) {
  if (!w || !table) return;
  const myP = table.players?.[me?.id];
  const myBank = myP ? Number(myP.bankroll) || 0 : 0;
  const myBuzz = Math.max(0, Number(myP?.buzz) || 0);
  const myTier = D.getBuzzTier(myBuzz);
  const alreadyOrdered = Boolean(w.ordered?.[me?.id]);
  const socialUsed = Boolean(w.socialUsed?.[me?.id]);

  if ($('#drinkGreeting')) $('#drinkGreeting').textContent = `"${w.greeting}"`;
  if ($('#drinkBacLabel')) {
    $('#drinkBacLabel').textContent = `BAC ${D.formatBac(myBuzz)}% · ${myTier.icon ? `${myTier.icon} ` : ''}${myTier.label} (${myBuzz}/${D.BLACKOUT_BUZZ})`;
  }
  $('#stiffWarn')?.classList.toggle('hidden', !(myP && myP.stiffStreak >= 1));

  for (const tb of $$('.tip-btn')) {
    const tVal = Number(tb.dataset.tip) || 0;
    tb.classList.toggle('active', tVal === selectedTip);
    tb.disabled = tVal > myBank;
  }
  if (selectedTip > myBank) selectedTip = 0;

  const grid = $('#drinkGrid');
  if (grid) {
    grid.innerHTML = D.DRINK_ORDER.map((id) => {
      const dr = D.DRINKS[id];
      const buzzTag = dr.buzz > 0 ? `+${dr.buzz} buzz` : `${dr.buzz} buzz`;
      const disabled = alreadyOrdered || selectedTip > myBank;
      return `<button type="button" class="drink-item" data-drink-id="${dr.id}" style="--drink-col:${dr.color}" ${disabled ? 'disabled' : ''}>
        <div class="drink-item-top">
          <span class="drink-ico" aria-hidden="true">${dr.icon}</span>
          <span class="drink-buzz-tag">${buzzTag}</span>
        </div>
        <span class="drink-name">${escapeHtml(dr.name)}</span>
        <span class="drink-desc">${escapeHtml(dr.desc)}</span>
      </button>`;
    }).join('');
    for (const btn of grid.querySelectorAll('.drink-item')) {
      btn.addEventListener('click', () => {
        audio.unlock();
        const did = btn.dataset.drinkId;
        send({ t: 'drink_order', drinkId: did, tip: selectedTip });
      });
    }
  }

  $('#drinkOrderedNote')?.classList.toggle('hidden', !alreadyOrdered);

  const buyRoundBtn = $('#btnBuyRound');
  if (buyRoundBtn) {
    buyRoundBtn.disabled = socialUsed || myBank < D.BUY_ROUND_COST;
  }

  const others = (table.order || [])
    .map((id) => table.players?.[id])
    .filter((p) => p && p.connected && p.id !== me?.id);
  const sel = $('#shotTargetSelect');
  const shotBtn = $('#btnSendShot');
  if (sel) {
    const prev = sel.value;
    sel.innerHTML = others.length
      ? others.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}${table.shooter === p.id ? ' (Shooter)' : ''}</option>`).join('')
      : '<option value="">No rivals seated</option>';
    if (prev && others.some((p) => p.id === prev)) sel.value = prev;
  }
  if (shotBtn) {
    shotBtn.disabled = socialUsed || !others.length || myBank < D.CURSED_SHOT_COST;
  }
}

function showBlackoutOverlay(bo) {
  const ov = $('#blackoutOverlay');
  if (!ov || !bo) return;
  audio.blackoutThud();
  if ($('#blackoutHeadline')) $('#blackoutHeadline').textContent = bo.headline || 'BLACKOUT!';
  if ($('#blackoutSub')) $('#blackoutSub').textContent = bo.subtext || '';
  const sb = $('#blackoutSleepBet');
  if (sb) {
    if (bo.sleepBet) {
      sb.textContent = `Sleep-placed mystery bet: $${fmt(bo.sleepBet.amount)} on ${formatBetKey(bo.sleepBet.key)}!`;
      sb.classList.remove('hidden');
    } else {
      sb.classList.add('hidden');
    }
  }
  ov.classList.remove('hidden');
  clearTimeout(blackoutTimer);
  blackoutTimer = setTimeout(() => ov.classList.add('hidden'), 3200);
}

function handleDrinkEvent(msg) {
  const ev = msg.event;
  if (ev) {
    if (ev.kind === 'round') {
      audio.cheersClink();
      toast(ev.summary, 'win');
    } else if (ev.kind === 'shot') {
      audio.drinkPour(false);
      toast(ev.summary, 'chaos');
    } else if (ev.kind === 'order') {
      audio.drinkPour(ev.drinkId === 'water');
      if (ev.playerId === me?.id) {
        toast(`${ev.icon} ${ev.drinkId === 'water' ? 'Hydrated! -2 buzz & spill shield active.' : `${ev.drinkName} poured! Next rolls boosted!`}`, ev.drinkId === 'water' ? 'win' : 'chaos');
      } else {
        toast(ev.summary, '');
      }
    }
  }
  if (msg.punishment) {
    audio.splashSpill();
    toast(msg.punishment.message, 'err');
  }
  const bos = Array.isArray(msg.blackouts) && msg.blackouts.length
    ? msg.blackouts
    : msg.blackout
      ? [msg.blackout]
      : [];
  for (const bo of bos) {
    if (bo.playerId === me?.id) {
      showBlackoutOverlay(bo);
    } else {
      toast(`😵 ${bo.name} BLACKED OUT → ${bo.headline}!`, 'chaos');
    }
  }
}

$('#waitressBanner')?.addEventListener('click', () => {
  audio.unlock();
  openDrinkMenu();
});
$('#btnCloseDrinkMenu')?.addEventListener('click', () => closeDrinkMenu());
for (const tb of $$('.tip-btn')) {
  tb.addEventListener('click', () => {
    selectedTip = Number(tb.dataset.tip) || 0;
    if (table?.waitress) renderDrinkMenu(table.waitress);
  });
}
$('#btnBuyRound')?.addEventListener('click', () => {
  audio.unlock();
  send({ t: 'drink_social', action: 'round' });
});
$('#btnSendShot')?.addEventListener('click', () => {
  audio.unlock();
  const targetId = $('#shotTargetSelect')?.value;
  if (targetId) send({ t: 'drink_social', action: 'shot', targetId });
});
$('#blackoutOverlay')?.addEventListener('click', () => {
  clearTimeout(blackoutTimer);
  $('#blackoutOverlay')?.classList.add('hidden');
});

// Boot
buildChipRack();
buildEmoteBar();
applyChaosVisibility();
route();
if (me?.token) verifySession();
