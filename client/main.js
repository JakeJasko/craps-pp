import { AudioEngine } from './audio.js';
import { CrapsScene3D } from './scene3d.js';
import { MinigameDirector } from './minigames.js';
import { CHIP_COLORS, BET_ZONES } from './models.js';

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

// Unified input state (Keyboard + Mobile Touch Virtual Joystick)
const keysDown = new Set();
const touchInput = { x: 0, z: 0, action: false, dash: false };

function getInput() {
  let x = touchInput.x;
  let z = touchInput.z;
  if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) x -= 1;
  if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) x += 1;
  if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) z -= 1;
  if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) z += 1;
  return {
    x: Math.max(-1, Math.min(1, x)),
    z: Math.max(-1, Math.min(1, z)),
    action: touchInput.action || keysDown.has('Space') || keysDown.has('KeyJ'),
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
function disconnect() {
  if (ws) {
    try { ws.close(); } catch {}
    ws = null;
  }
}

function connect(code) {
  disconnect();
  if (!me?.token) return go('/');
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = `${proto}//${location.host}/api/table/${code}/ws?token=${encodeURIComponent(me.token)}`;
  $('#conn').classList.remove('hidden');
  ws = new WebSocket(url);

  ws.addEventListener('open', () => {
    wsRetry = 0;
    $('#conn').classList.add('hidden');
  });

  ws.addEventListener('close', () => {
    if (currentCode !== code || !me) return;
    $('#conn').classList.remove('hidden');
    const delay = Math.min(5000, 600 * Math.pow(1.6, wsRetry++));
    setTimeout(() => {
      if (currentCode === code && me) connect(code);
    }, delay);
  });

  ws.addEventListener('message', (ev) => {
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
    if (msg.table) {
      table = msg.table;
      renderTable();
    }
    if (msg.notice) toast(msg.notice, 'chaos');

    if (msg.t === 'bailout') {
      audio.bailoutTrombone();
      toast(`${msg.name} refilled to $1,000`, '');
    }

    if (msg.t === 'roll' && msg.roll) {
      const r = msg.roll;
      audio.diceRoll();
      scene3d?.playDiceRoll(r.d1, r.d2, () => {
        toast(`🎲 ${r.d1} + ${r.d2} = ${r.total} — ${r.event}`, r.results?.[me?.id]?.net > 0 ? 'win' : '');
        const mine = r.results?.[me?.id];
        if (mine && mine.net !== 0) {
          toast(`You ${mine.net > 0 ? 'WON' : 'lost'} $${fmt(Math.abs(mine.net))}`, mine.net > 0 ? 'win' : 'err');
        }
        if (msg.disaster) handleDisaster(msg.disaster);
        if (msg.minigame) mgDirector?.applyMinigameState(msg.minigame);
      });
      renderMinigameOverlay(msg.minigame || table?.minigame || null);
      return;
    }

    if (msg.t === 'disaster' && msg.disaster) {
      handleDisaster(msg.disaster);
    }

    if (msg.t === 'mg_phase' || msg.t === 'mg_outro') {
      const mg = msg.minigame || table?.minigame;
      mgDirector?.applyMinigameState(mg);
      renderMinigameOverlay(mg);
      if (msg.summary) toast(msg.summary, 'chaos');
    }

    if (msg.t === 'mg_end') {
      mgDirector?.applyMinigameState(null);
      renderMinigameOverlay(null);
    }

    if (msg.t === 'state' && table?.minigame) {
      mgDirector?.applyMinigameState(table.minigame);
      renderMinigameOverlay(table.minigame);
    }
  });
}

function handleDisaster(d) {
  if (!d || d.seq === lastDisasterSeq) return;
  lastDisasterSeq = d.seq;
  sessionChaosSeen = true;
  audio.disasterSfx(d.kind);
  showDisasterBanner(d);
  scene3d?.disasters.play(d);
  for (const eff of (d.effects || []).slice(0, 3)) {
    toast(eff.text, eff.type === 'mutate' || eff.type === 'bonus' ? 'win' : 'chaos');
  }
}

// ---------- Rendering Table HUD ----------
function renderTable() {
  if (!table) return;
  scene3d?.syncTable(table);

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
  const myOnTable = Object.values(myP?.bets || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const wagerEl = $('#myWagerInfo');
  if (wagerEl) {
    wagerEl.textContent = `On table $${fmt(myOnTable)}`;
    wagerEl.classList.toggle('hidden', myOnTable <= 0);
  }
  $('#myBankInfo').textContent = myP ? `$${fmt(myP.bankroll)}` : '$0';
  $('#btnRefill').classList.toggle('hidden', !myP || myP.bankroll >= 100);
  const amShooter = table.shooter === me?.id;
  $('#btnRoll').disabled = !amShooter || Boolean(table.minigame);
  const rollLabel = $('#btnRoll span');
  if (rollLabel) {
    rollLabel.textContent = table.minigame ? 'PLAYING' : amShooter ? 'ROLL' : 'Waiting…';
  }
  $('#btnSkip').classList.toggle('hidden', amShooter || !table.shooter);

  // Hide betting dock & table chrome during mini-game so mini-game HUD has clean space
  $('#betDock').classList.toggle('hidden', Boolean(table.minigame));
  $('#hudChrome').classList.toggle('hidden', Boolean(table.minigame));

  renderQuickBets();
}

// ---------- Mario Party Mini-Game Overlay ----------
function renderMinigameOverlay(mg) {
  const overlay = $('#mgOverlay');
  clearInterval(countdownTimer);
  clearInterval(introTimer);

  if (!mg) {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');
  $('#mgMorphBanner').classList.toggle('hidden', mg.phase !== 'morph');
  $('#mgIntroCard').classList.toggle('hidden', mg.phase !== 'intro');
  $('#mgCountdown').classList.toggle('hidden', mg.phase !== 'countdown');
  $('#mgPlayHud').classList.toggle('hidden', mg.phase !== 'playing');
  $('#mgOutroCard').classList.toggle('hidden', mg.phase !== 'outro');

  if (mg.phase === 'morph') {
    $('#mgMorphSub').textContent = mg.meta.triggerLabel.toUpperCase();
    $('#mgMorphTitle').textContent = mg.meta.title;
  } else if (mg.phase === 'intro') {
    $('#mgIntroTrigger').textContent = mg.meta.triggerLabel.toUpperCase();
    $('#mgIntroTitle').textContent = mg.meta.title;
    $('#mgIntroPremise').textContent = mg.meta.premise;
    $('#mgCtrlDesktop').textContent = mg.meta.controlsDesktop;
    $('#mgCtrlMobile').textContent = mg.meta.controlsMobile;

    const myPart = mg.participants.find((p) => p.id === me?.id);
    if (myPart) {
      $('#mgMyFighter').textContent =
        myPart.betAmount > 0
          ? `Your Fighter: $${fmt(myPart.betAmount)} chip · Weapon: ${myPart.weapon} (PWR ${myPart.power}x)`
          : `Your Fighter: $0 Pocket Lint · Place a bigger bet next time for a Chainsaw!`;
    } else {
      $('#mgMyFighter').textContent = 'Spectating this madness!';
    }

    $('#mgReadyList').innerHTML = mg.participants
      .map((p) => {
        const isReady = Boolean(mg.ready?.[p.id]);
        return `<span class="ready-pill ${isReady ? 'ready' : ''}">${isReady ? '✓' : '…'} ${escapeHtml(p.name)}${p.isBot ? ' (BOT)' : ''}</span>`;
      })
      .join('');

    const myReady = Boolean(mg.ready?.[me?.id]);
    const rBtn = $('#btnMgReady');
    rBtn.disabled = myReady;
    rBtn.textContent = myReady ? 'WAITING FOR OTHERS…' : "READY / LET'S GO!";

    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((mg.phaseEndsAt - (Date.now() + serverSkew)) / 1000));
      $('#mgIntroTimer').textContent = `Auto-start in ${rem}s`;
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
  } else if (mg.phase === 'outro' && mg.results) {
    $('#mgOutroTitle').textContent = `${mg.results.winnerName} WINS!`;
    $('#mgOutroList').innerHTML = mg.results.rankings
      .map(
        (r) => `<div class="outro-row ${r.rank === 1 ? 'first' : ''}">
          <span>#${r.rank} <span style="color:${r.color}">●</span> ${escapeHtml(r.name)} (${r.score} pts${r.exploded ? ' 💥' : ''})</span>
          <span style="color:${r.payout >= 0 ? '#00f5a0' : '#ff6b6b'}">${r.payout >= 0 ? '+' : ''}$${fmt(r.payout)}</span>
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

// Keyboard input for mini-games + modal Escape + secret Ctrl+Shift+C host chaos toggle
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    $('#lbModal').classList.add('hidden');
    $('#chaosDrawer').classList.add('hidden');
    return;
  }
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyC') {
    e.preventDefault();
    toggleChaosUnlock();
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && table?.minigame) {
    e.preventDefault();
  }
  keysDown.add(e.code);
});
window.addEventListener(
  'touchstart',
  () => $('.mg-touch-controls')?.classList.add('force-show'),
  { once: true, passive: true },
);
window.addEventListener('keyup', (e) => keysDown.delete(e.code));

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

// Boot
buildChipRack();
applyChaosVisibility();
route();
