// Craps. live table client. The server owns all state; this file only renders it and sends intents.
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const fmt = (n) => Number(n).toLocaleString();
const POINTS = [4, 5, 6, 8, 9, 10];
const CHIPS = [
  [5, '#b8323a'], [10, '#2b5fa8'], [25, '#2f7d4f'], [50, '#d06a2a'],
  [100, '#2a2a2e'], [500, '#7a3fa0'], [1000, '#c8942e'],
];
const BET_LABELS = { pass: 'Pass Line', passOdds: 'Pass odds', dp: "Don't Pass", dpOdds: "Don't Pass odds", come: 'Come', dc: "Don't Come", field: 'Field',
  any7: 'Any 7', anyCraps: 'Any Craps', prop2: '2 (Aces)', prop3: '3 (Ace-Deuce)', prop11: '11 (Yo)', prop12: '12 (Boxcars)',
  horn: 'Horn', ce: 'C&E', hard4: 'Hard 4', hard6: 'Hard 6', hard8: 'Hard 8', hard10: 'Hard 10' };
const betLabel = (k) => {
  if (BET_LABELS[k]) return BET_LABELS[k];
  const [, kind, n] = k.match(/^(place|comeOdds|come|dcOdds|dc)(\d+)$/) || [];
  return { place: 'Place', come: 'Come', comeOdds: 'Come odds', dc: "Don't Come", dcOdds: "Don't Come odds" }[kind] + ' ' + n;
};
const canRemove = (t, k) => (k === 'pass' ? t.phase === 'comeout' : !/^come\d+$/.test(k));

const store = {
  get me() { try { return JSON.parse(localStorage.getItem('crapsMe')); } catch { return null; } },
  set me(v) { v ? localStorage.setItem('crapsMe', JSON.stringify(v)) : localStorage.removeItem('crapsMe'); },
};

let me = store.me;
let table = null;
let ws = null;
let wsRetry = 0;
let chip = Number(localStorage.getItem('crapsChip')) || 5;
let undoStack = []; // keys we placed, most recent last
let rolling = false;
let pendingState = null;
let serverSkew = 0;

// ---------- routing ----------
function route() {
  const m = location.pathname.match(/^\/t\/([A-Z0-9]{4})$/i);
  const code = m && m[1].toUpperCase();
  for (const s of $$('.screen')) s.classList.add('hidden');
  $('#btnShare').classList.toggle('hidden', !code);
  if (!me) return show('#screenJoin');
  if (!code) {
    $('#lobbyName').textContent = me.name;
    disconnect();
    return show('#screenLobby');
  }
  $('#tableCode').textContent = code;
  show('#screenTable');
  connect(code);
}
const show = (s) => $(s).classList.remove('hidden');
const go = (path) => { history.pushState(null, '', path); route(); };
addEventListener('popstate', route);

// ---------- join / lobby ----------
$('#joinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#joinError').textContent = '';
  const res = await fetch('/api/join', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: $('#joinName').value, pin: $('#joinPin').value }),
  }).then((r) => r.json()).catch(() => ({ error: "Couldn't reach the server" }));
  if (res.error) return ($('#joinError').textContent = res.error);
  me = store.me = { id: res.id, name: res.name, token: res.token };
  toast(res.created ? `Welcome, ${res.name}!` : `Welcome back, ${res.name}`);
  route();
});
$('#btnSignOut').onclick = () => { store.me = me = null; route(); };
$('#btnNewTable').onclick = async () => {
  const { code } = await fetch('/api/table', { method: 'POST' }).then((r) => r.json());
  go('/t/' + code);
  share(true);
};
$('#codeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#codeInput').value.trim().toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(code)) go('/t/' + code);
  else toast('Codes are 4 letters');
});
$('#btnShare').onclick = () => share(false);
async function share(quiet) {
  const url = location.href;
  if (!quiet && navigator.share) {
    try { return await navigator.share({ title: 'Craps. table', text: 'Come shoot dice with me', url }); } catch { return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Text it to your friends!'); } catch { if (!quiet) toast(url); }
}

// ---------- socket ----------
function connect(code) {
  if (ws && ws.code === code && ws.readyState <= 1) return;
  disconnect();
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const sock = new WebSocket(`${proto}://${location.host}/api/table/${code}/ws?token=${encodeURIComponent(me.token)}`);
  sock.code = code;
  ws = sock;
  sock.onopen = () => { wsRetry = 0; $('#conn').classList.add('hidden'); };
  sock.onmessage = (e) => onMessage(JSON.parse(e.data));
  sock.onclose = async (e) => {
    if (ws !== sock) return;
    ws = null;
    if (e.code === 1006 && wsRetry === 0) {
      // Might be an unknown token (e.g. server data reset). Check before retrying.
      const ok = await fetch('/api/me?token=' + encodeURIComponent(me.token)).then((r) => r.ok).catch(() => true);
      if (!ok) { store.me = me = null; return route(); }
    }
    $('#conn').classList.remove('hidden');
    setTimeout(() => sock.code === currentCode() && connect(sock.code), Math.min(8000, 500 * 2 ** wsRetry++));
  };
}
function disconnect() {
  if (ws) { const s = ws; ws = null; s.close(); }
}
const currentCode = () => (location.pathname.match(/^\/t\/([A-Z0-9]{4})$/i) || [])[1]?.toUpperCase();
const send = (msg) => (ws && ws.readyState === 1 ? ws.send(JSON.stringify(msg)) : toast('Reconnecting…'));
setInterval(() => ws && ws.readyState === 1 && ws.send('{"t":"ping"}'), 25000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && me && currentCode() && !ws) connect(currentCode());
});

function onMessage(msg) {
  if (msg.now) serverSkew = msg.now - Date.now();
  if (msg.t === 'error') return toast(msg.msg);
  if (msg.t === 'state') {
    if (rolling) pendingState = msg.table;
    else render(msg.table);
  }
  if (msg.t === 'roll') animateRoll(msg.roll, msg.table);
}

// ---------- rendering ----------
const playerOf = (id) => table?.players[id];
const mine = () => playerOf(me.id);

function render(t) {
  table = t;
  const p = mine();
  if (!p) return;
  const myTurn = t.shooter === me.id;

  // players strip
  const strip = $('#players');
  strip.replaceChildren(
    ...t.order.map((id) => {
      const pl = t.players[id];
      const el = document.createElement('div');
      el.className = 'player' + (id === t.shooter ? ' shooter' : '') + (pl.connected ? '' : ' off');
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = pl.color;
      const name = document.createElement('span');
      name.textContent = (id === t.shooter ? '🎲 ' : '') + pl.name + (id === me.id ? ' (you)' : '');
      const bank = document.createElement('b');
      bank.textContent = fmt(pl.bankroll);
      el.append(dot, name, bank);
      return el;
    }),
  );

  // status
  const pill = $('#phasePill');
  pill.textContent = t.phase === 'point' ? `Point ${t.point}` : 'Opening roll';
  pill.classList.toggle('point', t.phase === 'point');
  $('#rollNo').textContent = 'Roll ' + String(t.rollNo).padStart(2, '0');
  $('#bankroll').textContent = fmt(p.bankroll);
  const on = Object.values(p.bets).reduce((a, b) => a + b, 0);
  $('#onTable').textContent = fmt(on);
  $('#btnRefill').classList.toggle('hidden', p.bankroll >= 100);

  // felt pucks + zone availability
  $('#felt').classList.toggle('off', t.phase === 'comeout');
  for (const el of $$('.num')) el.classList.toggle('on', Number(el.dataset.n) === t.point);
  const avail = {
    pass: t.phase === 'comeout', dp: t.phase === 'comeout', come: t.phase === 'point', dc: t.phase === 'point',
    passOdds: t.phase === 'point' && !!p.bets.pass, dpOdds: t.phase === 'point' && !!p.bets.dp,
  };
  for (const el of $$('.zone[data-bet]')) el.classList.toggle('disabled', avail[el.dataset.bet] === false);

  // chips on the felt
  for (const el of $$('.felt .chips')) el.replaceChildren();
  const ids = [me.id, ...t.order.filter((id) => id !== me.id)];
  for (const id of ids) {
    const pl = t.players[id];
    for (const [k, amt] of Object.entries(pl.bets)) {
      if (!amt) continue;
      let host, tag = '';
      let m;
      if ((m = k.match(/^(place|comeOdds|come|dcOdds|dc)(\d+)$/))) {
        host = $(`.num[data-n="${m[2]}"] .chips`);
        tag = { place: '', come: 'C', comeOdds: 'C+', dc: 'DC', dcOdds: 'DC+' }[m[1]];
      } else host = $(`.zone[data-bet="${k}"] .chips`);
      if (host) host.append(chipEl(amt, pl.color, id === me.id, tag, `${pl.name}: ${betLabel(k)} ${amt}`));
    }
  }

  // roll box
  const shooter = playerOf(t.shooter);
  $('#btnRoll').classList.toggle('hidden', !myTurn);
  $('#btnRoll').disabled = rolling;
  $('#btnSkip').classList.toggle('hidden', myTurn || !shooter);
  if (myTurn) {
    $('#rollTitle').textContent = "You're the shooter";
    $('#rollSub').textContent = t.phase === 'point' ? `Hit ${t.point} before a 7.` : 'Place your bets, then roll.';
  } else {
    $('#rollTitle').textContent = shooter ? `${shooter.name} is shooting` : 'Waiting for players';
    $('#rollSub').textContent = 'Pick a chip and tap a bet on the table.';
  }

  // history
  const hist = $('#history');
  if (t.history.length) {
    hist.replaceChildren(
      ...t.history.map((h) => {
        const el = document.createElement('span');
        el.className = 'h' + (h.total === 7 ? ' seven' : '');
        el.textContent = h.total;
        el.title = `${h.d1} + ${h.d2}`;
        return el;
      }),
    );
  }
  if ($('#dlgBets').open) renderMyBets();
}

function chipEl(amount, color, isMine, tag, title) {
  const el = document.createElement('span');
  el.className = 'chip-s' + (isMine ? ' mine' : '');
  el.style.background = color;
  el.title = title;
  el.textContent = amount >= 1000 ? (amount / 1000).toFixed(amount % 1000 ? 1 : 0) + 'K' : amount;
  if (tag) {
    const t = document.createElement('span');
    t.className = 'tag';
    t.textContent = tag;
    el.append(t);
  }
  return el;
}

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
function drawDie(el, n) {
  el.replaceChildren(
    ...Array.from({ length: 9 }, (_, i) => {
      const pip = document.createElement('i');
      if (!PIPS[n].includes(i + 1)) pip.style.visibility = 'hidden';
      return pip;
    }),
  );
}

function animateRoll(roll, nextTable) {
  rolling = true;
  pendingState = nextTable;
  $('#btnRoll').disabled = true;
  const dice = $('#dice');
  const [a, b] = dice.children;
  dice.classList.remove('landed');
  dice.classList.add('rolling');
  sound('rattle');
  const spin = setInterval(() => { drawDie(a, 1 + ((Math.random() * 6) | 0)); drawDie(b, 1 + ((Math.random() * 6) | 0)); }, 90);
  setTimeout(() => {
    clearInterval(spin);
    drawDie(a, roll.d1);
    drawDie(b, roll.d2);
    dice.classList.remove('rolling');
    dice.classList.add('landed');
    rolling = false;
    render(pendingState);
    pendingState = null;
    showResult(roll);
  }, 1100);
}

function showResult(roll) {
  const r = roll.results[me.id];
  const banner = $('#banner');
  banner.querySelector('.b-total').textContent = roll.total;
  banner.querySelector('.b-event').textContent = roll.event;
  const net = banner.querySelector('.b-net');
  net.textContent = r && r.net ? (r.net > 0 ? '+' : '') + fmt(r.net) : '';
  net.className = 'b-net ' + (r?.net > 0 ? 'win' : 'lose');
  banner.classList.remove('hidden');
  banner.style.animation = 'none';
  void banner.offsetWidth;
  banner.style.animation = '';
  clearTimeout(showResult.t);
  showResult.t = setTimeout(() => banner.classList.add('hidden'), 1800);
  if (r?.net > 0) { sound('win'); navigator.vibrate?.(60); }

  // table feed
  const shooter = playerOf(roll.shooter);
  const items = [`🎲 ${shooter ? shooter.name : 'Shooter'} rolled ${roll.d1}+${roll.d2} = ${roll.total}: ${roll.event}`];
  for (const [id, res] of Object.entries(roll.results)) {
    if (!res.net) continue;
    const name = id === me.id ? 'You' : playerOf(id)?.name || '?';
    items.push([res.net > 0 ? 'win' : 'lose', `${name} ${res.net > 0 ? 'won' : 'lost'} ${fmt(Math.abs(res.net))}`]);
  }
  const feed = $('#feed');
  for (const it of items.reverse()) {
    const li = document.createElement('li');
    if (Array.isArray(it)) { li.className = it[0]; li.textContent = '  ' + it[1]; }
    else li.textContent = it;
    feed.prepend(li);
  }
  while (feed.children.length > 60) feed.lastChild.remove();
  undoStack = undoStack.filter((k) => mine()?.bets[k]);
}

// ---------- interactions ----------
function renderRack() {
  $('#rack').replaceChildren(
    ...CHIPS.map(([v, c]) => {
      const b = document.createElement('button');
      b.className = 'chip' + (v === chip ? ' sel' : '');
      b.style.background = c;
      b.textContent = v >= 1000 ? '1K' : v;
      b.onclick = () => { chip = v; localStorage.setItem('crapsChip', v); renderRack(); };
      return b;
    }),
  );
}

function bet(key) {
  if (!table || rolling) return;
  send({ t: 'bet', key, amount: chip });
  undoStack.push(key);
  sound('chip');
}

for (const el of $$('.zone[data-bet]')) el.addEventListener('click', () => bet(el.dataset.bet));
for (const el of $$('.num')) {
  el.addEventListener('click', () => {
    const n = el.dataset.n;
    const mode = $('#numMode').value;
    if (mode === 'place') return bet('place' + n);
    const base = mode === 'comeOdds' ? 'come' : 'dc';
    if (!mine()?.bets[base + n]) return toast(`You need a ${base === 'come' ? 'Come' : "Don't Come"} bet on ${n} first`);
    bet(mode + n);
  });
}
$('#btnRoll').onclick = () => { if (!rolling) send({ t: 'roll' }); };
$('#btnSkip').onclick = () => send({ t: 'skip' });
$('#btnRefill').onclick = () => send({ t: 'refill' });
$('#btnClear').onclick = () => { send({ t: 'clear' }); undoStack = []; };
$('#btnUndo').onclick = () => {
  const p = mine();
  while (undoStack.length) {
    const k = undoStack.pop();
    if (p?.bets[k] && canRemove(table, k)) return send({ t: 'remove', key: k });
  }
  toast('Nothing to undo');
};
$('#btnMyBets').onclick = () => { renderMyBets(); $('#dlgBets').showModal(); };

function renderMyBets() {
  const p = mine();
  const list = $('#myBets');
  const entries = Object.entries(p?.bets || {}).filter(([, v]) => v);
  if (!entries.length) {
    const li = document.createElement('li');
    li.className = 'muted';
    li.textContent = 'No bets on the table.';
    return list.replaceChildren(li);
  }
  list.replaceChildren(
    ...entries.map(([k, v]) => {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = betLabel(k);
      const amt = document.createElement('b');
      amt.textContent = fmt(v);
      li.append(label, amt);
      if (canRemove(table, k)) {
        const btn = document.createElement('button');
        btn.className = 'btn';
        btn.textContent = 'Take down';
        btn.onclick = () => send({ t: 'remove', key: k });
        li.append(btn);
      } else {
        const lock = document.createElement('small');
        lock.className = 'muted';
        lock.textContent = 'locked';
        li.append(lock);
      }
      return li;
    }),
  );
}

// ---------- leaderboard ----------
$('#btnLeaderboard').onclick = async () => {
  const dlg = $('#dlgLeaderboard');
  const body = dlg.querySelector('tbody');
  body.replaceChildren();
  dlg.showModal();
  const rows = await fetch('/api/leaderboard').then((r) => r.json()).catch(() => []);
  body.replaceChildren(
    ...rows.map((r, i) => {
      const tr = document.createElement('tr');
      if (me && r.name === me.name) tr.className = 'me';
      for (const [v, cls] of [[i + 1], [r.name], [(r.net > 0 ? '+' : '') + fmt(r.net), r.net >= 0 ? 'win' : 'lose'], [fmt(r.bigWin)], [fmt(r.rollsShot)]]) {
        const td = document.createElement('td');
        td.textContent = v;
        if (cls) td.className = cls;
        tr.append(td);
      }
      return tr;
    }),
  );
  if (!rows.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'muted';
    td.textContent = 'No rolls yet. Be the first!';
    tr.append(td);
    body.append(tr);
  }
};

// ---------- toast + sound ----------
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.remove('hidden');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add('hidden'), 2400);
}

let audio;
function sound(kind) {
  try {
    audio ||= new AudioContext();
    const now = audio.currentTime;
    const blip = (freq, at, dur, type = 'square', vol = 0.04) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, now + at);
      g.gain.exponentialRampToValueAtTime(0.0001, now + at + dur);
      o.connect(g).connect(audio.destination);
      o.start(now + at);
      o.stop(now + at + dur);
    };
    if (kind === 'chip') blip(1800, 0, 0.05, 'triangle', 0.05);
    if (kind === 'rattle') for (let i = 0; i < 8; i++) blip(300 + Math.random() * 500, i * 0.11, 0.04, 'square', 0.03);
    if (kind === 'win') [660, 880, 1100].forEach((f, i) => blip(f, i * 0.09, 0.15, 'triangle', 0.06));
  } catch {}
}

// ---------- boot ----------
drawDie($('#dice').children[0], 6);
drawDie($('#dice').children[1], 5);
renderRack();
route();
