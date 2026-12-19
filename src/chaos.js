// Pure Chaos & Mini-Game Engine for Craps++.
// No I/O: the Table Durable Object owns persistence, alarms, and WebSockets.
import * as D from './drinks.js';

export const CHAOS_LEVELS = {
  classic: {
    label: 'Classic',
    icon: '🎲',
    chaosEnabled: false,
    postRollChance: 0,
    ambientMinMs: 0,
    ambientMaxMs: 0,
    description: 'Straight craps. No mini-games, disasters, or drinks.',
  },
  mild: {
    label: 'Mild',
    icon: '😇',
    chaosEnabled: true,
    postRollChance: 0.14,
    ambientMinMs: 75000,
    ambientMaxMs: 120000,
    description: 'Light chaos. Mostly craps, occasional act of God.',
  },
  unhinged: {
    label: 'Unhinged',
    icon: '🤪',
    chaosEnabled: true,
    postRollChance: 0.32,
    ambientMinMs: 32000,
    ambientMaxMs: 60000,
    description: 'Peak bowling-alley madness. Disasters & brawls galore.',
  },
  overdose: {
    label: 'Acid Overdose',
    icon: '☢',
    chaosEnabled: true,
    postRollChance: 0.62,
    ambientMinMs: 15000,
    ambientMaxMs: 28000,
    description: 'Absolute sensory meltdown. God has left the pit.',
  },
};

export const DEFAULT_CHAOS_LEVEL = 'unhinged';

export function isChaosEnabled(level) {
  return CHAOS_LEVELS[level]?.chaosEnabled !== false;
}

export function normalizeChaosLevel(raw) {
  if (raw === undefined || raw === null || raw === '') return DEFAULT_CHAOS_LEVEL;
  const key = String(raw);
  return Object.prototype.hasOwnProperty.call(CHAOS_LEVELS, key) ? key : null;
}

export function enterClassicMode(t) {
  if (!t) return t;
  t.waitress = null;
  t.activeWeather = null;
  t.shooterMinigames = [];
  for (const p of Object.values(t.players || {})) {
    p.buzz = 0;
    p.activeDrink = null;
    p.blackoutBuff = null;
    p.stiffStreak = 0;
    p.waterShield = false;
    p.glasses = [];
    p.rollsSinceDrink = 0;
  }
  return t;
}

export const DISASTER_KINDS = ['flood', 'lightning', 'tornado', 'earthquake', 'acid_rain', 'meteor'];

export const MAX_MINIGAME_SCORE = 800;

export const MINIGAME_META = {
  mitosis: {
    id: 'mitosis',
    title: 'DICE MITOSIS APOCALYPSE',
    subtitle: 'SNAKE EYES MUTATION EVENT',
    triggerLabel: 'Snake Eyes (1-1)',
    premise:
      'The dice sprout bloodshot eyes and aggressively clone: 2 → 4 → 8 → 16 → SWARM! Run for your ceramic life, stomp golden pips, and shove rivals into the horde.',
    flavor: 'The dice sprout bloodshot eyes and clone into a swarm (2 → 4 → 8 → 16!).',
    objective: 'Survive the horde, stomp golden pips for points, and shove rivals into the dice.',
    controlsDesktop: 'WASD / Arrows: Run · Space: Shove / Jump · Shift: Panic Dash',
    controlsMobile: 'Stick: Run · SHOVE: Knockback · DASH: Panic Sprint',
    accent: '#ff2f7a',
    morphMs: 5200,
    introTimeoutMs: 15000,
    countdownMs: 3000,
    durationMs: 20000,
    outroMs: 4200,
  },
  brawl: {
    id: 'brawl',
    title: 'CHIP DEATHMATCH BRAWL',
    subtitle: 'YOUR BIGGEST BET FIGHTS TO THE DEATH',
    triggerLabel: 'Doubles / Hardways',
    premise:
      'Every player’s biggest betted chip stands up, grows limbs, and pulls a weapon scaled to its dollar value. Slam rivals into the electrified cage rails and shatter them!',
    flavor: 'Your biggest betted chip grows limbs and grabs a weapon scaled to its dollar value.',
    objective: 'Slam rival chips into the electrified cage rails and shatter them.',
    controlsDesktop: 'WASD / Arrows: Move · Space / Click: Swing · Shift: Dash-Slam',
    controlsMobile: 'Stick: Move · SLASH: Attack · SLAM: Heavy Dash',
    accent: '#ff7b00',
    morphMs: 5200,
    introTimeoutMs: 15000,
    countdownMs: 3000,
    durationMs: 32000,
    outroMs: 4200,
  },
  bowling: {
    id: 'bowling',
    title: 'CURSED BOWLING MASSACRE',
    subtitle: 'STRIKE! (YOUR CHIPS ARE THE PINS)',
    triggerLabel: 'Seven-Out',
    premise:
      'The seven-dice fuse into a grinning 2-ton purple bowling ball tearing down the felt lane. Dodge the cursed strikes and snatch spilled casino gold!',
    flavor: 'The seven-dice fuse into a 2-ton purple bowling ball tearing down the felt.',
    objective: 'Dodge the cursed strikes and snatch spilled casino gold.',
    controlsDesktop: 'A / D or ← / →: Strafe · W / S: Depth · Space: Dive-Dodge',
    controlsMobile: 'Stick: Dodge · DIVE: Roll Under / Leap',
    accent: '#a84cff',
    morphMs: 5200,
    introTimeoutMs: 15000,
    countdownMs: 3000,
    durationMs: 19000,
    outroMs: 4200,
  },
  launch: {
    id: 'launch',
    title: 'ACID CHIP LAUNCH',
    subtitle: 'HUMAN CANNONBALL TORNADO',
    triggerLabel: 'Yo-11 / Point Made',
    premise:
      'The felt warps into a neon bowling-pin launchpad! You get 3 shots: lock power, steer mid-air through multiplier hoops, demolish screaming pins, and avoid the TAX SHREDDER.',
    flavor: 'The felt warps into a neon bowling-pin launchpad — you get 3 shots.',
    objective: 'Lock power, steer through multiplier hoops, smash pins, and avoid the Tax Shredder.',
    controlsDesktop: 'Space: Lock Power & Fire · A / D / W / S: Air-Steer',
    controlsMobile: 'FIRE: Lock & Launch · Stick: Air-Steer',
    accent: '#00f5a0',
    morphMs: 5200,
    introTimeoutMs: 15000,
    countdownMs: 3000,
    durationMs: 20000,
    outroMs: 4200,
  },
  hotpotato: {
    id: 'hotpotato',
    title: 'HOT POTATO CURSED DIE',
    subtitle: 'PASS THE SCREAMING EYEBALL OR EXPLODE',
    triggerLabel: 'Ace-Deuce (3)',
    premise:
      'A ticking, screaming 3-eyed die glues itself to a random chip. Dash into someone to pass the curse before it blows $150 straight into everyone else’s pockets!',
    flavor: 'A ticking, screaming 3-eyed die glues itself to a random chip.',
    objective: 'Dash into a rival to pass the curse before it blows $150 to everyone else.',
    controlsDesktop: 'WASD / Arrows: Chase / Flee · Space / Shift: Lunge-Tag Dash',
    controlsMobile: 'Stick: Move · DASH: Lunge-Tag Pass',
    accent: '#ffea00',
    morphMs: 5200,
    introTimeoutMs: 15000,
    countdownMs: 3000,
    durationMs: 18000,
    outroMs: 4200,
  },
};

export const AI_BOTS = [
  { id: 'bot-rick', name: 'Slick Rick', color: '#ff3b8d', bankroll: 850 },
  { id: 'bot-carl', name: 'Cursed Carl', color: '#00e5ff', bankroll: 620 },
  { id: 'bot-gary', name: 'Pit Boss Gary', color: '#ffe140', bankroll: 1200 },
];

export const VALID_DISASTER_ZONES = [
  'pass',
  'dp',
  'field',
  'come',
  'dc',
  'place4',
  'place5',
  'place6',
  'place8',
  'place9',
  'place10',
  'hard4',
  'hard6',
  'hard8',
  'hard10',
  'any7',
  'anyCraps',
  'prop2',
  'prop3',
  'prop11',
  'prop12',
  'horn',
  'ce',
];

// Spatial adjacency across the craps felt layout for physical disasters.
export const BET_ADJACENCY = {
  pass: ['dp', 'field', 'come'],
  dp: ['pass', 'field'],
  field: ['pass', 'dp', 'come', 'dc', 'place5', 'place6', 'place8', 'place9'],
  come: ['field', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'dc'],
  dc: ['come', 'place4', 'place5', 'any7'],
  place4: ['place5', 'dc', 'come', 'hard4'],
  place5: ['place4', 'place6', 'come', 'field', 'hard6'],
  place6: ['place5', 'place8', 'come', 'field', 'hard6', 'any7'],
  place8: ['place6', 'place9', 'come', 'field', 'hard8', 'any7'],
  place9: ['place8', 'place10', 'come', 'field', 'hard10'],
  place10: ['place9', 'come', 'hard10', 'horn'],
  hard4: ['hard6', 'place4', 'any7', 'prop2'],
  hard6: ['hard4', 'hard8', 'place6', 'any7', 'prop3'],
  hard8: ['hard6', 'hard10', 'place8', 'any7', 'prop11'],
  hard10: ['hard8', 'place10', 'any7', 'prop12'],
  any7: ['hard6', 'hard8', 'anyCraps', 'ce', 'place6', 'place8'],
  anyCraps: ['any7', 'ce', 'horn', 'prop2', 'prop3', 'prop12'],
  ce: ['any7', 'anyCraps', 'horn', 'prop11'],
  horn: ['ce', 'anyCraps', 'prop2', 'prop3', 'prop11', 'prop12'],
  prop2: ['prop3', 'hard4', 'horn', 'anyCraps'],
  prop3: ['prop2', 'prop11', 'hard6', 'horn', 'anyCraps'],
  prop11: ['prop3', 'prop12', 'hard8', 'horn', 'ce'],
  prop12: ['prop11', 'hard10', 'horn', 'anyCraps'],
};

const randPick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
const randInt = (min, max, rng = Math.random) => Math.floor(rng() * (max - min + 1)) + min;

// Detect which mini-game should trigger from a resolved roll.
export function detectMinigameTrigger(roll) {
  if (!roll) return null;
  if (roll.d1 === 1 && roll.d2 === 1) return 'mitosis';
  if (roll.sevenOut) return 'bowling';
  if (roll.d1 === roll.d2 && roll.d1 >= 2) return 'brawl';
  if (roll.total === 11 || roll.pointMade) return 'launch';
  if (roll.total === 3) return 'hotpotato';
  return null;
}

// Return the mini-game type for a roll only if chaos is enabled and it hasn't already fired during the current shooter's hand.
export function pickMinigameForRoll(roll, usedTypes = [], chaosLevel) {
  if (chaosLevel !== undefined && !isChaosEnabled(chaosLevel)) return null;
  const type = detectMinigameTrigger(roll);
  if (!type) return null;
  if (Array.isArray(usedTypes) && usedTypes.includes(type)) return null;
  return type;
}

export function getAmbientDelayMs(chaosLevel, rng = Math.random) {
  if (!isChaosEnabled(chaosLevel)) return 0;
  const cfg = CHAOS_LEVELS[chaosLevel] || CHAOS_LEVELS.unhinged;
  return randInt(cfg.ambientMinMs, cfg.ambientMaxMs, rng);
}

export function shouldTriggerPostRollDisaster(chaosLevel, rng = Math.random) {
  if (!isChaosEnabled(chaosLevel)) return false;
  const cfg = CHAOS_LEVELS[chaosLevel] || CHAOS_LEVELS.unhinged;
  return rng() < cfg.postRollChance;
}

// Weapon & power scaling derived from a player's single biggest active bet.
export function getWeaponForAmount(amount) {
  if (amount >= 500) {
    return { tier: 5, weapon: 'Neon Plasma Halberd', shortWeapon: 'Halberd', power: 2.35, hp: 145, scale: 1.48 };
  }
  if (amount >= 100) {
    return { tier: 4, weapon: 'Revving Chainsaw', shortWeapon: 'Chainsaw', power: 1.85, hp: 125, scale: 1.32 };
  }
  if (amount >= 25) {
    return { tier: 3, weapon: 'Spiked Bat', shortWeapon: 'Bat', power: 1.45, hp: 112, scale: 1.18 };
  }
  if (amount >= 10) {
    return { tier: 2, weapon: 'Brass Knuckles', shortWeapon: 'Knuckles', power: 1.2, hp: 100, scale: 1.08 };
  }
  if (amount >= 1) {
    return { tier: 1, weapon: 'Plastic Spork', shortWeapon: 'Spork', power: 0.95, hp: 90, scale: 0.98 };
  }
  return { tier: 0, weapon: 'Pocket Lint', shortWeapon: 'Lint', power: 0.72, hp: 80, scale: 0.9 };
}

export function getChipFighterStats(player) {
  const bets = player?.bets || {};
  let bestKey = null;
  let bestAmount = 0;
  for (const [key, val] of Object.entries(bets)) {
    const amt = Number(val) || 0;
    if (amt > bestAmount) {
      bestAmount = amt;
      bestKey = key;
    }
  }
  const w = getWeaponForAmount(bestAmount);
  return {
    betKey: bestKey,
    betAmount: bestAmount,
    ...w,
  };
}

export function formatTriggerRoll(type, roll, table = null) {
  const defaults = {
    mitosis: { d1: 1, d2: 1, total: 2 },
    brawl: { d1: 4, d2: 4, total: 8 },
    bowling: { d1: 3, d2: 4, total: 7, sevenOut: true },
    launch: { d1: 5, d2: 6, total: 11 },
    hotpotato: { d1: 1, d2: 2, total: 3 },
  };
  const r = roll || defaults[type] || { d1: 1, d2: 1, total: 2 };
  const d1 = r.d1 ?? 1;
  const d2 = r.d2 ?? 1;
  const total = r.total ?? d1 + d2;
  let headline = `${total}!`;
  let tease = 'Something weird is happening…';

  if (type === 'mitosis' || (d1 === 1 && d2 === 1)) {
    headline = 'SNAKE EYES!';
    tease = 'Wait… why are the dice shaking?';
  } else if (type === 'bowling' || r.sevenOut) {
    headline = 'SEVEN OUT!';
    tease = 'Seven out… the dice are fusing!';
  } else if (type === 'brawl' || (d1 === d2 && d1 >= 2)) {
    headline = `HARD ${total}!`;
    tease = 'Doubles! The chips are waking up…';
  } else if (r.pointMade) {
    headline = `POINT ${total} MADE!`;
    tease = 'Hot roll! The felt is warping…';
  } else if (type === 'launch' || total === 11) {
    headline = 'YO-ELEVEN!';
    tease = 'Yo-11! The table is tilting into orbit…';
  } else if (type === 'hotpotato' || total === 3) {
    headline = 'ACE-DEUCE!';
    tease = 'Wait… is that die ticking?!';
  }

  const shooterId = r.shooter || table?.shooter || null;
  const shooterName = (shooterId && table?.players?.[shooterId]?.name) || null;
  return { d1, d2, total, headline, tease, shooterName };
}

export function createMinigame(t, type, triggerRoll = null, now = Date.now(), rng = Math.random) {
  const meta = MINIGAME_META[type];
  if (!meta) throw new Error(`Unknown minigame type: ${type}`);

  const connectedPlayers = Object.values(t.players).filter((p) => p.connected);
  const participants = connectedPlayers.map((p) => {
    const stats = getChipFighterStats(p);
    D.ensurePlayerDrinkState(p);
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      isBot: Boolean(p.isBot),
      buzz: p.buzz || 0,
      minigameSpeedMult: D.getPlayerMinigameSpeedMult(p),
      drunkMaster: p.blackoutBuff?.kind === 'drunken_master',
      ...stats,
    };
  });

  // Always backfill with chaotic AI bots until at least 3 fighters exist (up to 6 total).
  let botIdx = 0;
  while (participants.length < 3 && botIdx < AI_BOTS.length) {
    const bot = AI_BOTS[botIdx++];
    // Pick a comedic bet amount scaled to chaos level so bots vary from Spork to Chainsaw.
    const sampleAmounts = [5, 15, 50, 120, 250];
    const betAmount = randPick(sampleAmounts, rng);
    const w = getWeaponForAmount(betAmount);
    participants.push({
      id: bot.id,
      name: bot.name,
      color: bot.color,
      isBot: true,
      betKey: randPick(['pass', 'field', 'place6', 'place8', 'hard6'], rng),
      betAmount,
      ...w,
    });
  }

  const ready = {};
  for (const p of participants) {
    if (p.isBot) ready[p.id] = true;
  }

  const mg = {
    id: `mg-${now}-${Math.floor(rng() * 1e6)}`,
    type,
    meta,
    phase: 'morph', // 'morph' | 'intro' | 'countdown' | 'playing' | 'outro'
    triggerRoll: formatTriggerRoll(type, triggerRoll, t),
    seed: Math.floor(rng() * 0x7fffffff),
    participants,
    ready,
    startedAt: now,
    phaseEndsAt: now + meta.morphMs,
    results: null,
  };
  return mg;
}

export function markReady(t, playerId) {
  const mg = t.minigame;
  if (!mg || mg.phase !== 'intro') return false;
  if (!mg.participants.some((p) => p.id === playerId && !p.isBot)) return false;
  mg.ready[playerId] = true;
  return true;
}

export function allConnectedReady(t) {
  const mg = t.minigame;
  if (!mg) return false;
  const humans = mg.participants.filter((p) => !p.isBot && t.players[p.id]?.connected);
  if (humans.length === 0) return true;
  return humans.every((p) => Boolean(mg.ready[p.id]));
}

export function generateFallbackScores(mg, rng = Math.random) {
  const scores = {};
  for (const p of mg.participants) {
    scores[p.id] = randInt(20, 140, rng);
  }
  return scores;
}

// Settle a mini-game, updating real bankrolls and chaos stats.
// Returns { rankings, leaderboardUpdates, summaryText }.
export function settleMinigame(t, rawScores = {}, now = Date.now()) {
  const mg = t.minigame;
  if (!mg) return null;
  if (mg.results) return mg.results;

  const entries = mg.participants.map((p) => {
    const raw = rawScores[p.id];
    const score = typeof raw === 'object' && raw !== null ? Number(raw.score) || 0 : Number(raw) || 0;
    const exploded = typeof raw === 'object' && raw !== null ? Boolean(raw.exploded) : false;
    const eliminated = typeof raw === 'object' && raw !== null ? Boolean(raw.eliminated) : false;
    const kos = typeof raw === 'object' && raw !== null ? Math.max(0, Math.floor(Number(raw.kos) || 0)) : 0;
    return {
      id: p.id,
      name: p.name,
      color: p.color,
      isBot: p.isBot,
      weapon: p.weapon,
      score: Math.min(MAX_MINIGAME_SCORE, Math.max(0, Math.round(score))),
      exploded,
      eliminated,
      kos,
      payout: 0,
      chaosGain: 0,
    };
  });

  // Sort: highest score first, then not-exploded, then not-eliminated.
  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.exploded !== b.exploded) return a.exploded ? 1 : -1;
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    return a.name.localeCompare(b.name);
  });

  const topScore = entries[0]?.score || 0;
  const leaderboardUpdates = [];

  // Hot Potato special penalty: exploded chip loses up to $150 redistributed to survivors.
  let potatoPot = 0;
  if (mg.type === 'hotpotato') {
    const boomed = entries.filter((e) => e.exploded);
    for (const loser of boomed) {
      if (t.players[loser.id]) {
        const penalty = Math.min(t.players[loser.id].bankroll, 150);
        t.players[loser.id].bankroll -= penalty;
        loser.payout -= penalty;
        potatoPot += penalty;
      } else {
        loser.payout -= 150;
        potatoPot += 150;
      }
    }
    const survivors = entries.filter((e) => !e.exploded);
    if (survivors.length > 0 && potatoPot > 0) {
      const share = Math.floor(potatoPot / survivors.length);
      for (const s of survivors) {
        s.payout += share;
        if (t.players[s.id]) {
          t.players[s.id].bankroll += share;
        }
      }
    }
  }

  // Standard placement payouts (real bonus chips!)
  const basePayouts = [250 + Math.floor(topScore * 2), 125, 60];
  entries.forEach((e, idx) => {
    let bonus = basePayouts[idx] ?? 20;
    let chaosGain = Math.max(10, Math.round(e.score + (idx === 0 ? 120 : idx === 1 ? 60 : 30) + e.kos * 25));
    let drinkMult = 1;
    if (!e.isBot && t.players[e.id]) {
      const dm = D.getMinigameRewardMultipliers(t.players[e.id]);
      if (dm.payoutMult !== 1) {
        drinkMult = dm.payoutMult;
        bonus = Math.max(1, Math.round(bonus * dm.payoutMult));
      }
      if (dm.chaosMult !== 1) {
        chaosGain = Math.max(10, Math.round(chaosGain * dm.chaosMult));
      }
    }
    e.rank = idx + 1;
    e.payout += bonus;
    e.chaosGain = chaosGain;
    if (drinkMult !== 1) e.drinkMult = drinkMult;

    if (t.players[e.id]) {
      const pl = t.players[e.id];
      pl.bankroll = Math.max(0, Math.floor(pl.bankroll + bonus));
      pl.chaosPoints = (pl.chaosPoints || 0) + e.chaosGain;
      if (idx === 0) pl.minigameWins = (pl.minigameWins || 0) + 1;
      if (!e.isBot) {
        leaderboardUpdates.push({
          id: e.id,
          net: e.payout,
          bigWin: Math.max(0, e.payout),
          chaosPoints: e.chaosGain,
          minigameWins: idx === 0 ? 1 : 0,
        });
      }
    }
  });

  const winner = entries[0];
  const results = {
    type: mg.type,
    title: mg.meta.title,
    winnerId: winner?.id || null,
    winnerName: winner?.name || 'Nobody',
    rankings: entries,
    settledAt: now,
    summaryText: winner
      ? `${winner.name} wins ${mg.meta.title} (+$${winner.payout.toLocaleString()})!`
      : `${mg.meta.title} ended in total carnage!`,
  };
  mg.results = results;
  return { rankings: entries, leaderboardUpdates, summaryText: results.summaryText, results };
}

// Helper: list all active non-odds bet positions that can be physically hit by disasters.
function collectMovableBets(t) {
  const list = [];
  for (const p of Object.values(t.players)) {
    for (const [key, amount] of Object.entries(p.bets || {})) {
      if (amount > 0 && !/Odds/.test(key)) {
        list.push({ playerId: p.id, name: p.name, color: p.color, key, amount });
      }
    }
  }
  return list;
}

// Safely move chips from player[fromKey] to player[toKey] without creating negatives or 0s.
function moveChipAmount(p, fromKey, toKey, amount) {
  const cur = p.bets[fromKey] || 0;
  const move = Math.min(cur, Math.max(0, Math.floor(amount)));
  if (move <= 0 || fromKey === toKey) return 0;
  const left = cur - move;
  if (left <= 0) delete p.bets[fromKey];
  else p.bets[fromKey] = left;
  p.bets[toKey] = (p.bets[toKey] || 0) + move;
  return move;
}

function getAdjacentTarget(key, rng = Math.random) {
  const normalized = key.replace(/^(come|dc)(\d+)$/, 'place$2');
  const neighbors = BET_ADJACENCY[normalized] || ['field', 'pass', 'place6', 'place8', 'any7'];
  const valid = neighbors.filter((k) => VALID_DISASTER_ZONES.includes(k) && k !== key);
  return valid.length ? randPick(valid, rng) : 'field';
}

// Execute a natural disaster directly against table state `t`.
// Returns rich payload for 3D WebGL animation + leaderboard updates.
export function applyDisaster(t, requestedKind = null, rng = Math.random, now = Date.now()) {
  const kind = requestedKind && DISASTER_KINDS.includes(requestedKind) ? requestedKind : randPick(DISASTER_KINDS, rng);
  t.disasterSeq = (t.disasterSeq || 0) + 1;
  const effects = [];
  const leaderboardUpdates = [];
  let title = '';
  let subtitle = '';
  let weather = kind;
  let craterKey = null;
  let direction = rng() < 0.5 ? 1 : -1;
  const friedByPlayer = {};

  const addFried = (playerId, amt) => {
    friedByPlayer[playerId] = (friedByPlayer[playerId] || 0) + amt;
    const pl = t.players[playerId];
    if (pl) pl.chipsFried = (pl.chipsFried || 0) + amt;
  };

  const movable = collectMovableBets(t);

  if (kind === 'flood') {
    title = 'TSUNAMI FLASH FLOOD!';
    subtitle = movable.length
      ? 'A cursed wave washes bets across the felt!'
      : 'Water floods the table! The felt is soaked and smells like bowling shoes.';
    const targets = movable.slice().sort(() => rng() - 0.5).slice(0, Math.max(1, Math.ceil(movable.length * 0.7)));
    for (const item of targets) {
      const p = t.players[item.playerId];
      if (!p || !p.bets[item.key]) continue;
      const toKey = getAdjacentTarget(item.key, rng);
      const moved = moveChipAmount(p, item.key, toKey, p.bets[item.key]);
      if (moved > 0) {
        effects.push({
          type: 'move',
          playerId: p.id,
          name: p.name,
          color: p.color,
          fromKey: item.key,
          toKey,
          amount: moved,
          text: `${p.name}'s $${moved} surfed ${item.key} → ${toKey}`,
        });
      }
    }
  } else if (kind === 'lightning') {
    title = 'WRATH OF GOD: LIGHTNING!';
    if (movable.length > 0) {
      const victim = randPick(movable, rng);
      const p = t.players[victim.playerId];
      const cur = p.bets[victim.key] || 0;
      if (cur > 0) {
        delete p.bets[victim.key];
        addFried(p.id, cur);
        craterKey = victim.key;
        subtitle = `${p.name}'s $${cur} on ${victim.key} got vaporized into ash!`;
        effects.push({
          type: 'fry',
          playerId: p.id,
          name: p.name,
          color: p.color,
          fromKey: victim.key,
          toKey: null,
          amount: cur,
          text: `⚡ ${p.name}'s $${cur} fried on ${victim.key}!`,
        });
      }
    } else {
      craterKey = randPick(['field', 'any7', 'place6', 'place8'], rng);
      subtitle = 'ZAP! Missed every chip and scorched the pit boss’s toupee.';
    }
  } else if (kind === 'tornado') {
    title = 'EF-5 CASINO TORNADO!';
    subtitle = movable.length
      ? 'Chips are sucked into the vortex and scrambled!'
      : 'A screaming funnel shreds the house cocktails!';
    if (movable.length >= 2) {
      // Pick up to 6 bets and rotate their owners/zones wildly.
      const picked = movable.slice().sort(() => rng() - 0.5).slice(0, Math.min(6, movable.length));
      // Snapshot & remove first
      const removed = [];
      for (const item of picked) {
        const p = t.players[item.playerId];
        const amt = p?.bets[item.key] || 0;
        if (amt > 0) {
          delete p.bets[item.key];
          removed.push({ ...item, amount: amt });
        }
      }
      // Rotate destinations so chips truly scramble across spaces & players.
      removed.forEach((item, i) => {
        const next = removed[(i + 1) % removed.length];
        const destPlayer = t.players[next.playerId] || t.players[item.playerId];
        const destKey = next.key === item.key ? getAdjacentTarget(item.key, rng) : next.key;
        destPlayer.bets[destKey] = (destPlayer.bets[destKey] || 0) + item.amount;
        effects.push({
          type: 'swap',
          playerId: item.playerId,
          toPlayerId: destPlayer.id,
          name: item.name,
          toName: destPlayer.name,
          color: item.color,
          fromKey: item.key,
          toKey: destKey,
          amount: item.amount,
          text:
            destPlayer.id !== item.playerId
              ? `${item.name}'s $${item.amount} blew to ${destPlayer.name} (${destKey})`
              : `${item.name}'s $${item.amount} spun ${item.key} → ${destKey}`,
        });
      });
    } else if (movable.length === 1) {
      const item = movable[0];
      const p = t.players[item.playerId];
      const toKey = randPick(VALID_DISASTER_ZONES.filter((k) => k !== item.key), rng);
      const moved = moveChipAmount(p, item.key, toKey, p.bets[item.key] || 0);
      if (moved > 0) {
        effects.push({
          type: 'move',
          playerId: p.id,
          name: p.name,
          color: p.color,
          fromKey: item.key,
          toKey,
          amount: moved,
          text: `${p.name}'s $${moved} yeeted ${item.key} → ${toKey}`,
        });
      }
    }
  } else if (kind === 'earthquake') {
    title = 'MAGNITUDE 9.8 QUAKE!';
    subtitle = 'The mahogany table splits open and shakes everything loose!';
    for (const item of movable) {
      if (rng() > 0.65) continue;
      const p = t.players[item.playerId];
      if (!p || !p.bets[item.key]) continue;
      const toKey = getAdjacentTarget(item.key, rng);
      const moved = moveChipAmount(p, item.key, toKey, p.bets[item.key]);
      if (moved > 0) {
        effects.push({
          type: 'move',
          playerId: p.id,
          name: p.name,
          color: p.color,
          fromKey: item.key,
          toKey,
          amount: moved,
          text: `${p.name}'s $${moved} rattled ${item.key} → ${toKey}`,
        });
      }
    }
    // Bonus loose floor coins for connected players!
    for (const p of Object.values(t.players)) {
      if (!p.connected) continue;
      const coins = randInt(15, 45, rng);
      p.bankroll += coins;
      effects.push({
        type: 'bonus',
        playerId: p.id,
        name: p.name,
        color: p.color,
        fromKey: 'field',
        toKey: null,
        amount: coins,
        text: `${p.name} scooped +$${coins} off the cracked floor!`,
      });
    }
  } else if (kind === 'acid_rain') {
    title = 'RADIOACTIVE ACID RAIN!';
    subtitle = movable.length
      ? 'Sizzling drops melt 25% of bets — but mutate one stack 2X!'
      : 'Neon acid burns holes straight through the velvet!';
    if (movable.length > 0) {
      const luckyIdx = Math.floor(rng() * movable.length);
      movable.forEach((item, idx) => {
        const p = t.players[item.playerId];
        const cur = p?.bets[item.key] || 0;
        if (cur <= 0) return;
        if (idx === luckyIdx) {
          const gained = Math.max(5, cur);
          p.bets[item.key] = cur + gained;
          effects.push({
            type: 'mutate',
            playerId: p.id,
            name: p.name,
            color: p.color,
            fromKey: item.key,
            toKey: item.key,
            amount: p.bets[item.key],
            delta: gained,
            text: `☢ ${p.name}'s ${item.key} MUTATED 2X ($${cur} → $${p.bets[item.key]})!`,
          });
        } else {
          const melted = Math.max(1, Math.floor(cur * 0.25));
          const next = cur - melted;
          if (next <= 0) delete p.bets[item.key];
          else p.bets[item.key] = next;
          addFried(p.id, melted);
          effects.push({
            type: 'melt',
            playerId: p.id,
            name: p.name,
            color: p.color,
            fromKey: item.key,
            toKey: item.key,
            amount: next,
            delta: -melted,
            text: `🧪 Acid ate $${melted} of ${p.name}'s ${item.key}`,
          });
        }
      });
    }
  } else if (kind === 'meteor') {
    craterKey = movable.length ? randPick(movable, rng).key : randPick(['field', 'any7', 'place6', 'place8'], rng);
    title = 'METEOR IMPACT: DINOSAUR MODE!';
    subtitle = `A blazing rock craters ${craterKey.toUpperCase()} and blasts nearby stacks outward!`;
    for (const item of movable) {
      const p = t.players[item.playerId];
      const cur = p?.bets[item.key] || 0;
      if (cur <= 0) continue;
      if (item.key === craterKey) {
        const lost = Math.max(1, Math.ceil(cur * 0.5));
        const remain = cur - lost;
        addFried(p.id, lost);
        if (remain <= 0) {
          delete p.bets[item.key];
          effects.push({
            type: 'fry',
            playerId: p.id,
            name: p.name,
            color: p.color,
            fromKey: item.key,
            toKey: null,
            amount: lost,
            text: `☄ ${p.name}'s $${lost} on ${item.key} got crushed!`,
          });
        } else {
          const toKey = getAdjacentTarget(item.key, rng);
          delete p.bets[item.key];
          p.bets[toKey] = (p.bets[toKey] || 0) + remain;
          effects.push({
            type: 'blast',
            playerId: p.id,
            name: p.name,
            color: p.color,
            fromKey: item.key,
            toKey,
            amount: remain,
            delta: -lost,
            text: `☄ ${p.name} lost $${lost}; $${remain} blasted → ${toKey}`,
          });
        }
      } else if (rng() < 0.6) {
        const toKey = getAdjacentTarget(item.key, rng);
        const moved = moveChipAmount(p, item.key, toKey, cur);
        if (moved > 0) {
          effects.push({
            type: 'move',
            playerId: p.id,
            name: p.name,
            color: p.color,
            fromKey: item.key,
            toKey,
            amount: moved,
            text: `Shockwave hurled ${p.name}'s $${moved} → ${toKey}`,
          });
        }
      }
    }
  }

  // Record survived disaster & leaderboard fried deltas.
  for (const p of Object.values(t.players)) {
    if (!p.connected) continue;
    p.disastersSurvived = (p.disastersSurvived || 0) + 1;
    p.chaosPoints = (p.chaosPoints || 0) + 15;
    leaderboardUpdates.push({
      id: p.id,
      net: -(friedByPlayer[p.id] || 0),
      chaosPoints: 15,
      chipsFried: friedByPlayer[p.id] || 0,
    });
  }

  const disaster = {
    seq: t.disasterSeq,
    kind,
    title,
    subtitle,
    weather,
    craterKey,
    direction,
    effects,
    at: now,
  };
  t.lastDisaster = disaster;
  t.activeWeather = weather;
  return { disaster, leaderboardUpdates };
}
