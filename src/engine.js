// Pure craps rules engine. No I/O: the Table Durable Object owns persistence.
// Bets live in player.bets as a flat map: key -> amount (integer chips).
//
// Keys:
//   pass, passOdds, dp, dpOdds          line bets + odds
//   come, dc                            pending come / don't come (point phase only)
//   come4..come10, comeOdds4..          come bets that travelled to a number
//   dc4..dc10, dcOdds4..                don't come bets that travelled
//   place4..place10                     place bets (off on the come-out roll)
//   field                               one-roll field bet
//   hard4, hard6, hard8, hard10         hardways (off on the come-out roll, stay up after a win)
//   any7, anyCraps, prop2, prop3, prop11, prop12, horn, ce   one-roll center bets

import * as D from './drinks.js';

export const POINTS = [4, 5, 6, 8, 9, 10];
export const START_BANKROLL = 1000;
export const REFILL_BELOW = 100;
export const DEFAULT_WIN_TARGET = 10000;
export const MIN_WIN_TARGET = 2000;
export const MAX_WIN_TARGET = 10000000;
export const WIN_TARGET_PRESETS = [5000, 10000, 25000, 100000, null];

// Max odds multiple (3-4-5x) for take odds; lay odds are capped at 6x the flat bet.
const ODDS_MULT = { 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3 };
// True odds [win, per]: pays win for every `per` wagered.
const TAKE_ODDS = { 4: [2, 1], 5: [3, 2], 6: [6, 5], 8: [6, 5], 9: [3, 2], 10: [2, 1] };
const LAY_ODDS = { 4: [1, 2], 5: [2, 3], 6: [5, 6], 8: [5, 6], 9: [2, 3], 10: [1, 2] };
const PLACE_PAY = { 4: [9, 5], 5: [7, 5], 6: [7, 6], 8: [7, 6], 9: [7, 5], 10: [9, 5] };
const FIELD_WIN = new Set([2, 3, 4, 9, 10, 11, 12]);
const HARD_PAY = { 4: 7, 6: 9, 8: 9, 10: 7 }; // to 1
const CRAPS = new Set([2, 3, 12]);
// One-roll center bets: profit multiplier for a given total, or 0 if the bet loses.
// Horn is split four ways (2, 3, 11, 12); C&E is split between any craps and 11.
export const CENTER = {
  any7: { label: 'Any 7', profit: (t) => (t === 7 ? 4 : 0) },
  anyCraps: { label: 'Any Craps', profit: (t) => (CRAPS.has(t) ? 7 : 0) },
  prop2: { label: '2 (Aces)', profit: (t) => (t === 2 ? 30 : 0) },
  prop3: { label: '3 (Ace-Deuce)', profit: (t) => (t === 3 ? 15 : 0) },
  prop11: { label: '11 (Yo)', profit: (t) => (t === 11 ? 15 : 0) },
  prop12: { label: '12 (Boxcars)', profit: (t) => (t === 12 ? 30 : 0) },
  // quarter wins 30:1 or 15:1, the other three quarters lose
  horn: { label: 'Horn', profit: (t) => (t === 2 || t === 12 ? 27 / 4 : t === 3 || t === 11 ? 3 : 0) },
  // half wins 7:1 (craps) or 15:1 (11), the other half loses
  ce: { label: 'C&E', profit: (t) => (CRAPS.has(t) ? 3 : t === 11 ? 7 : 0) },
};

const pay = (amount, [win, per]) => Math.floor((amount * win) / per);

export function normalizeWinTarget(raw) {
  if (raw === undefined) return DEFAULT_WIN_TARGET;
  if (raw === null || raw === 0 || raw === '' || raw === 'endless' || raw === 'none') return null;
  const val = Math.floor(Number(raw));
  if (!Number.isFinite(val) || val < MIN_WIN_TARGET || val > MAX_WIN_TARGET) {
    throw new BetError(
      `Win target must be between $${MIN_WIN_TARGET.toLocaleString()} and $${MAX_WIN_TARGET.toLocaleString()}, or Endless`,
    );
  }
  return val;
}

export function newTable(opts = {}) {
  return {
    phase: 'comeout', // 'comeout' | 'point'
    point: null,
    players: {}, // id -> { id, name, color, bankroll, bets, connected, joinedAt }
    order: [], // seating order of player ids
    shooter: null, // player id
    shooterSince: 0,
    shooterMinigames: [], // minigame types already triggered naturally during this shooter's hand
    rollNo: 0,
    lastRollAt: 0,
    history: [], // last rolls: { d1, d2, total, shooter }
    chaosLevel: 'unhinged', // 'mild' | 'unhinged' | 'overdose'
    minigame: null,
    lastDisaster: null,
    disasterSeq: 0,
    activeWeather: null,
    waitress: null,
    waitressSeq: 0,
    rollsSinceWaitress: 0,
    nextWaitressRollTarget: 4,
    winTarget: normalizeWinTarget(opts.winTarget),
    winner: null,
    gameNumber: 1,
    botsEnabled: opts.botsEnabled !== undefined ? Boolean(opts.botsEnabled) : true,
  };
}

const COLORS = ['#e2b04a', '#4aa3e2', '#e2574a', '#5bd18b', '#b77be8', '#e88bc4', '#4ad6d1', '#f08c3a'];

export function addPlayer(t, { id, name }, now = Date.now()) {
  if (!t.players[id]) {
    const used = new Set(Object.values(t.players).map((p) => p.color));
    t.players[id] = {
      id,
      name,
      color: COLORS.find((c) => !used.has(c)) || COLORS[t.order.length % COLORS.length],
      bankroll: START_BANKROLL,
      bets: {},
      connected: true,
      joinedAt: now,
      chaosPoints: 0,
      minigameWins: 0,
      chipsFried: 0,
      bailouts: 0,
      disastersSurvived: 0,
    };
    D.ensurePlayerDrinkState(t.players[id]);
    t.order.push(id);
  }
  D.ensurePlayerDrinkState(t.players[id]);
  t.players[id].name = name;
  t.players[id].connected = true;
  if (!t.shooter || !t.players[t.shooter]?.connected || (!t.players[id]?.isBot && t.players[t.shooter]?.isBot)) {
    setShooter(t, id, now);
  }
  return t.players[id];
}

export function setConnected(t, id, connected, now = Date.now()) {
  const p = t.players[id];
  if (!p) return;
  p.connected = connected;
  if (!connected && t.shooter === id) advanceShooter(t, now);
}

function setShooter(t, id, now) {
  t.shooter = id;
  t.shooterSince = now;
  t.shooterMinigames = [];
}

// Passes the dice to the next connected player in seat order (preferring humans over bots).
export function advanceShooter(t, now = Date.now()) {
  const n = t.order.length;
  if (!n) return (t.shooter = null);
  const start = Math.max(0, t.order.indexOf(t.shooter));
  for (let i = 1; i <= n; i++) {
    const id = t.order[(start + i) % n];
    if (t.players[id]?.connected && !t.players[id]?.isBot) return setShooter(t, id, now);
  }
  for (let i = 1; i <= n; i++) {
    const id = t.order[(start + i) % n];
    if (t.players[id]?.connected) return setShooter(t, id, now);
  }
  t.shooter = null;
}

export const onTable = (p) => Object.values(p.bets).reduce((a, b) => a + b, 0);

export const playerNetWorth = (p) => (Number(p?.bankroll) || 0) + (p ? onTable(p) : 0);

export function checkWinner(t, now = Date.now()) {
  if (!t || t.winner || !t.winTarget) return null;
  const standings = Object.values(t.players)
    .filter((p) => !p.isBot)
    .map((p) => ({
    id: p.id,
    name: p.name,
    color: p.color,
    bankroll: Number(p.bankroll) || 0,
    onTable: onTable(p),
    netWorth: playerNetWorth(p),
    bailouts: Number(p.bailouts) || 0,
    connected: Boolean(p.connected),
  }));
  standings.sort((a, b) => {
    if (b.netWorth !== a.netWorth) return b.netWorth - a.netWorth;
    if (a.bailouts !== b.bailouts) return a.bailouts - b.bailouts;
    if (b.bankroll !== a.bankroll) return b.bankroll - a.bankroll;
    return a.name.localeCompare(b.name);
  });
  if (!standings.length || standings[0].netWorth < t.winTarget) return null;
  const top = standings[0];
  t.winner = {
    id: top.id,
    name: top.name,
    color: top.color,
    netWorth: top.netWorth,
    bankroll: top.bankroll,
    onTable: top.onTable,
    target: t.winTarget,
    bailouts: top.bailouts,
    rolls: t.rollNo,
    wonAt: now,
    standings: standings.map((s, idx) => ({ ...s, rank: idx + 1 })),
  };
  return t.winner;
}

export function resetTableForNewGame(t, opts = {}, now = Date.now()) {
  if (opts.winTarget !== undefined) t.winTarget = normalizeWinTarget(opts.winTarget);
  t.phase = 'comeout';
  t.point = null;
  t.rollNo = 0;
  t.lastRollAt = 0;
  t.history = [];
  t.winner = null;
  t.minigame = null;
  t.shooterMinigames = [];
  t.activeWeather = null;
  t.lastDisaster = null;
  t.waitress = null;
  t.rollsSinceWaitress = 0;
  t.nextWaitressRollTarget = 4;
  t.gameNumber = (t.gameNumber || 1) + 1;
  for (const p of Object.values(t.players)) {
    p.bankroll = p.isBot && p.startBankroll ? p.startBankroll : START_BANKROLL;
    p.bets = {};
    p.bailouts = 0;
    p.buzz = 0;
    p.activeDrink = null;
    p.blackoutBuff = null;
    p.stiffStreak = 0;
    p.waterShield = false;
    p.glasses = [];
    p.rollsSinceDrink = 0;
  }
  if (!t.shooter || !t.players[t.shooter]?.connected || t.players[t.shooter]?.isBot) advanceShooter(t, now);
  else t.shooterSince = now;
  return t;
}

export function continueEndless(t) {
  t.winner = null;
  t.winTarget = null;
  return t;
}

class BetError extends Error {}

// Validates and places a bet, deducting from bankroll. Adding to an existing bet is allowed.
export function placeBet(t, playerId, key, amount) {
  if (t.winner) throw new BetError('Table won! Start a new game or continue endless.');
  const p = t.players[playerId];
  if (!p) throw new BetError('Not seated');
  amount = Math.floor(Number(amount));
  if (!Number.isFinite(amount) || amount <= 0) throw new BetError('Bad amount');
  if (amount > p.bankroll) throw new BetError('Not enough chips');

  const cur = p.bets[key] || 0;
  const point = t.phase === 'point';
  let m;

  if (key === 'pass' || key === 'dp') {
    if (point) throw new BetError('Line bets go down on the come-out roll');
  } else if (key === 'come' || key === 'dc') {
    if (!point) throw new BetError('Come bets need a point. Use the Pass Line');
  } else if (key === 'passOdds') {
    if (!point || !p.bets.pass) throw new BetError('Need a Pass Line bet and a point');
    if (cur + amount > p.bets.pass * ODDS_MULT[t.point])
      throw new BetError(`Max odds is ${ODDS_MULT[t.point]}x on ${t.point}`);
  } else if (key === 'dpOdds') {
    if (!point || !p.bets.dp) throw new BetError("Need a Don't Pass bet and a point");
    if (cur + amount > p.bets.dp * 6) throw new BetError('Max lay odds is 6x');
  } else if ((m = key.match(/^comeOdds(\d+)$/))) {
    const n = +m[1];
    if (!p.bets['come' + n]) throw new BetError(`No Come bet on ${n}`);
    if (cur + amount > p.bets['come' + n] * ODDS_MULT[n]) throw new BetError(`Max odds is ${ODDS_MULT[n]}x on ${n}`);
  } else if ((m = key.match(/^dcOdds(\d+)$/))) {
    const n = +m[1];
    if (!p.bets['dc' + n]) throw new BetError(`No Don't Come bet on ${n}`);
    if (cur + amount > p.bets['dc' + n] * 6) throw new BetError('Max lay odds is 6x');
  } else if ((m = key.match(/^place(\d+)$/))) {
    if (!POINTS.includes(+m[1])) throw new BetError('Bad number');
  } else if ((m = key.match(/^hard(\d+)$/))) {
    if (!HARD_PAY[+m[1]]) throw new BetError('Bad hardway');
  } else if (key !== 'field' && !CENTER[key]) {
    throw new BetError('Unknown bet');
  }

  p.bets[key] = cur + amount;
  p.bankroll -= amount;
}

// Whether a bet can be taken back down right now.
export function canRemove(t, key) {
  if (key === 'pass') return t.phase === 'comeout';
  if (/^come\d+$/.test(key)) return false; // contract bet once travelled
  return true;
}

export function removeBet(t, playerId, key) {
  if (t.winner) throw new BetError('Table won! Start a new game or continue endless.');
  const p = t.players[playerId];
  if (!p || !p.bets[key]) throw new BetError('No bet there');
  if (!canRemove(t, key)) throw new BetError("That bet can't come down");
  const keys = [key];
  if (key === 'dp') keys.push('dpOdds');
  let m;
  if ((m = key.match(/^dc(\d+)$/))) keys.push('dcOdds' + m[1]);
  for (const k of keys) {
    p.bankroll += p.bets[k] || 0;
    delete p.bets[k];
  }
}

export function clearBets(t, playerId) {
  const p = t.players[playerId];
  if (!p || t.winner) return;
  for (const k of Object.keys(p.bets)) if (p.bets[k] && canRemove(t, k)) removeBet(t, playerId, k);
}

export function refill(t, playerId) {
  if (t.winner) throw new BetError('Table won! Start a new game or continue endless.');
  const p = t.players[playerId];
  if (!p) throw new BetError('Not seated');
  if (p.bankroll >= REFILL_BELOW) throw new BetError(`Refill is only for stacks under ${REFILL_BELOW}`);
  p.bankroll = START_BANKROLL;
  p.bailouts = (p.bailouts || 0) + 1;
}

// Resolves one roll against every player's bets. Mutates t.
// Returns { d1, d2, total, results: { [playerId]: { lines: [...], net, won } }, event }
// where each line is { key, label, outcome: 'win'|'lose'|'push'|'move', stake, win }.
export function resolveRoll(t, d1, d2, now = Date.now(), rng = Math.random) {
  const total = d1 + d2;
  const point = t.phase === 'point';
  const results = {};
  const shooter = t.shooter;
  const shooterBuzz = shooter ? Math.max(0, Number(t.players[shooter]?.buzz) || 0) : 0;

  for (const p of Object.values(t.players)) {
    D.ensurePlayerDrinkState(p);
    const drinkMod = D.computePlayerRollModifiers(p, rng);
    const lines = [];
    const b = p.bets;
    let drinkBonus = 0;
    let appliedMult = null;
    // win: profit paid; the stake is returned unless `stay` (bet keeps working).
    const win = (key, profit, label, stay = false) => {
      const stake = b[key];
      let adjProfit = profit;
      let mult;
      if (drinkMod.active && profit > 0) {
        const m = D.computeBetPayoutMultiplier(drinkMod, key);
        adjProfit = Math.max(1, Math.round(profit * m));
        drinkBonus += adjProfit - profit;
        if (m !== 1) {
          mult = m;
          appliedMult = appliedMult === null ? m : Math.max(appliedMult, m);
        }
      }
      p.bankroll += adjProfit + (stay ? 0 : stake);
      if (!stay) delete b[key];
      lines.push({
        key,
        label,
        outcome: 'win',
        stake,
        win: adjProfit,
        ...(stay ? { stay: true } : {}),
        ...(mult !== undefined ? { drinkMult: mult } : {}),
      });
    };
    const lose = (key, label) => {
      lines.push({ key, label, outcome: 'lose', stake: b[key], win: -b[key] });
      delete b[key];
    };
    const push = (key, label) => {
      p.bankroll += b[key];
      lines.push({ key, label, outcome: 'push', stake: b[key], win: 0 });
      delete b[key];
    };

    // Field (one roll)
    if (b.field) {
      if (FIELD_WIN.has(total)) win('field', b.field * (total === 2 ? 2 : total === 12 ? 3 : 1), 'Field');
      else lose('field', 'Field');
    }

    // Center bets (one roll)
    for (const [k, c] of Object.entries(CENTER)) {
      if (!b[k]) continue;
      const mult = c.profit(total);
      if (mult) win(k, Math.floor(b[k] * mult), c.label);
      else lose(k, c.label);
    }

    // Hardways: off on the come-out roll, stay up after a win.
    if (point) {
      for (const n of [4, 6, 8, 10]) {
        const k = 'hard' + n;
        if (!b[k]) continue;
        if (total === n && d1 === d2) win(k, b[k] * HARD_PAY[n], `Hard ${n}`, true);
        else if (total === n || total === 7) lose(k, `Hard ${n}`);
      }
    }

    // Place bets: off on the come-out roll, stay up after a win.
    if (point) {
      for (const n of POINTS) {
        const k = 'place' + n;
        if (!b[k]) continue;
        if (total === n) win(k, pay(b[k], PLACE_PAY[n]), `Place ${n}`, true);
        else if (total === 7) lose(k, `Place ${n}`);
      }
    }

    // Come bets already on a number (odds are off on the come-out roll).
    for (const n of POINTS) {
      const k = 'come' + n, ok = 'comeOdds' + n;
      if (!b[k]) continue;
      if (total === n) {
        win(k, b[k], `Come ${n}`);
        if (b[ok]) point ? win(ok, pay(b[ok], TAKE_ODDS[n]), `Come ${n} odds`) : push(ok, `Come ${n} odds`);
      } else if (total === 7) {
        lose(k, `Come ${n}`);
        if (b[ok]) point ? lose(ok, `Come ${n} odds`) : push(ok, `Come ${n} odds`);
      }
    }
    // Don't come bets on a number (lay odds always working).
    for (const n of POINTS) {
      const k = 'dc' + n, ok = 'dcOdds' + n;
      if (!b[k]) continue;
      if (total === 7) {
        win(k, b[k], `Don't Come ${n}`);
        if (b[ok]) win(ok, pay(b[ok], LAY_ODDS[n]), `Don't Come ${n} odds`);
      } else if (total === n) {
        lose(k, `Don't Come ${n}`);
        if (b[ok]) lose(ok, `Don't Come ${n} odds`);
      }
    }

    // Pending come / don't come (resolved after existing ones so a slot is free to travel to).
    if (b.come) {
      if (total === 7 || total === 11) win('come', b.come, 'Come');
      else if (total === 2 || total === 3 || total === 12) lose('come', 'Come');
      else {
        b['come' + total] = (b['come' + total] || 0) + b.come;
        lines.push({ key: 'come', label: `Come → ${total}`, outcome: 'move', stake: b.come, win: 0 });
        delete b.come;
      }
    }
    if (b.dc) {
      if (total === 2 || total === 3) win('dc', b.dc, "Don't Come");
      else if (total === 12) push('dc', "Don't Come (bar 12)");
      else if (total === 7 || total === 11) lose('dc', "Don't Come");
      else {
        b['dc' + total] = (b['dc' + total] || 0) + b.dc;
        lines.push({ key: 'dc', label: `Don't Come → ${total}`, outcome: 'move', stake: b.dc, win: 0 });
        delete b.dc;
      }
    }

    // Line bets
    if (!point) {
      if (b.pass) {
        if (total === 7 || total === 11) win('pass', b.pass, 'Pass Line');
        else if (total === 2 || total === 3 || total === 12) lose('pass', 'Pass Line');
      }
      if (b.dp) {
        if (total === 2 || total === 3) win('dp', b.dp, "Don't Pass");
        else if (total === 12) push('dp', "Don't Pass (bar 12)");
        else if (total === 7 || total === 11) lose('dp', "Don't Pass");
      }
    } else if (total === t.point) {
      if (b.pass) win('pass', b.pass, 'Pass Line');
      if (b.passOdds) win('passOdds', pay(b.passOdds, TAKE_ODDS[t.point]), 'Pass odds');
      if (b.dp) lose('dp', "Don't Pass");
      if (b.dpOdds) lose('dpOdds', "Don't Pass odds");
    } else if (total === 7) {
      if (b.pass) lose('pass', 'Pass Line');
      if (b.passOdds) lose('passOdds', 'Pass odds');
      if (b.dp) win('dp', b.dp, "Don't Pass");
      if (b.dpOdds) win('dpOdds', pay(b.dpOdds, LAY_ODDS[t.point]), "Don't Pass odds");
    }

    const net = lines.reduce((a, l) => a + (l.outcome === 'move' ? 0 : l.win), 0);
    const won = lines.reduce((a, l) => a + (l.win > 0 ? l.win : 0), 0);
    let chaosGain = 0;
    if (won > 0 && drinkMod.active) {
      chaosGain = Math.max(5, Math.round(10 * drinkMod.chaosMult));
      p.chaosPoints = (p.chaosPoints || 0) + chaosGain;
    }
    if (lines.length) {
      const entry = { lines, net, won };
      if (drinkMod.active && (drinkBonus !== 0 || appliedMult !== null || chaosGain > 0)) {
        entry.drinkMult = appliedMult ?? drinkMod.payoutMult;
        entry.drinkBonus = drinkBonus;
        entry.drinkLabel = drinkMod.label;
        if (chaosGain > 0) entry.chaosGain = chaosGain;
      }
      results[p.id] = entry;
    }
    D.decayPlayerDrinksAfterRoll(p);
  }

  // Table state transitions
  let event;
  let pointMade = false;
  let sevenOut = false;
  if (!point) {
    if (POINTS.includes(total)) {
      t.phase = 'point';
      t.point = total;
      event = `Point is ${total}`;
    } else if (total === 7 || total === 11) event = `${total}, front line winner!`;
    else event = `Craps ${total}`;
  } else if (total === t.point) {
    event = `${total}, winner! Point made`;
    t.phase = 'comeout';
    t.point = null;
    pointMade = true;
  } else if (total === 7) {
    event = 'Seven out';
    t.phase = 'comeout';
    t.point = null;
    sevenOut = true;
    advanceShooter(t, now);
  } else event = `Point is still ${t.point}`;

  t.rollNo++;
  t.rollsSinceWaitress = (t.rollsSinceWaitress || 0) + 1;
  t.lastRollAt = now;
  t.history.unshift({ d1, d2, total, shooter });
  t.history.length = Math.min(t.history.length, 30);
  return { d1, d2, total, results, event, shooter, shooterBuzz, pointMade, sevenOut };
}

export { BetError };
