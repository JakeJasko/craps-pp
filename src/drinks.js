// Pure Cocktail Waitress, Drink Modifiers & Drunkenness Engine for Craps++.
// Zero I/O: shared by the Table Durable Object (server) and Three.js HUD (client).

export const DRINK_ORDER = ['beer', 'tequila', 'jungle', 'espresso', 'absinthe', 'water'];

export const DRINKS = {
  beer: {
    id: 'beer',
    name: 'Well Beer',
    icon: '🍺',
    color: '#f0b93b',
    glass: 'pint',
    buzz: 1,
    durationRolls: 3,
    payoutMult: 1.25,
    chaosMult: 1.15,
    minigameSpeedMult: 1.0,
    hallucinate: false,
    desc: '1.25× chip wins · +15% Chaos · Easy buzz',
  },
  tequila: {
    id: 'tequila',
    name: 'Liquid Courage Tequila',
    icon: '🥃',
    color: '#ff8c24',
    glass: 'shot',
    buzz: 2,
    durationRolls: 3,
    payoutMult: 1.15,
    hardPropMult: 2.0,
    chaosMult: 1.5,
    minigameSpeedMult: 1.0,
    hallucinate: false,
    desc: '2× Hardways & Props (1.15× other wins) · 1.5× Chaos',
  },
  jungle: {
    id: 'jungle',
    name: 'Neon Jungle Juice',
    icon: '🍹',
    color: '#ff2f92',
    glass: 'tropical',
    buzz: 2,
    durationRolls: 3,
    payoutMult: 'wild',
    wildMin: 0.5,
    wildMax: 3.5,
    chaosMult: 1.6,
    minigameSpeedMult: 1.0,
    hallucinate: false,
    desc: 'Random 0.5×–3.5× payout multiplier EVERY roll · 1.6× Chaos',
  },
  espresso: {
    id: 'espresso',
    name: 'Espresso Martini',
    icon: '🍸',
    color: '#8d5524',
    glass: 'martini',
    buzz: 1,
    durationRolls: 3,
    payoutMult: 1.5,
    chaosMult: 1.35,
    minigameSpeedMult: 1.28,
    hallucinate: false,
    desc: '1.5× chip wins · Hyper mini-game speed · +35% Chaos',
  },
  absinthe: {
    id: 'absinthe',
    name: 'Pit Boss Absinthe',
    icon: '🧪',
    color: '#39ff14',
    glass: 'coupe',
    buzz: 3,
    durationRolls: 2,
    payoutMult: 3.0,
    chaosMult: 2.25,
    minigameSpeedMult: 1.12,
    hallucinate: true,
    desc: '3× chip wins · 2.25× Chaos · Psychedelic vision',
  },
  water: {
    id: 'water',
    name: 'Casino Tap Water',
    icon: '💧',
    color: '#64d2ff',
    glass: 'water',
    buzz: -2,
    durationRolls: 2,
    payoutMult: 1.0,
    chaosMult: 1.0,
    clearsBlackout: true,
    shieldsSplash: true,
    minigameSpeedMult: 1.0,
    hallucinate: false,
    desc: '-2 Buzz · Cures Hangover · Shields chips from spills',
  },
};

export const BLACKOUT_BUZZ = 5;
export const POST_BLACKOUT_BUZZ = 3;
export const CURSED_SHOT_COST = 50;
export const BUY_ROUND_COST = 100;
export const TIP_OPTIONS = [0, 5, 25];
export const WAITRESS_VISIT_MS = 22000;

export const WAITRESS_NAMES = ['Brenda', 'Misty', 'Jolene', 'Tammi', 'Roxanne'];

const WAITRESS_GREETINGS = [
  'Cocktails, sugar? Comps are free — tips keep the pours heavy!',
  'Who needs a drink before the dice ruin your night?',
  'Fresh tray! First one’s on the house, stiff me twice and watch out.',
  'High rollers, hydrate or obliterate — what’ll it be?',
  'Neon Jungle Juice is glowing extra bright tonight, honey!',
];

const SLIP_QUIPS = [
  'Oof, fat-fingered it!',
  'Whoa, table’s spinning — chip slid sideways!',
  'Aimed true, hiccuped sideways!',
  'Bartender poured that one strong…',
];

const DRINK_ADJACENCY = {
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

const HARD_PROP_KEYS = new Set(['any7', 'anyCraps', 'prop2', 'prop3', 'prop11', 'prop12', 'horn', 'ce']);

const randPick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];
const randInt = (min, max, rng = Math.random) => Math.floor(rng() * (max - min + 1)) + min;

export class DrinkError extends Error {}

export function isZoneLegalForPhase(t, key) {
  if (key === 'pass' || key === 'dp') return t.phase === 'comeout';
  if (key === 'come' || key === 'dc') return t.phase === 'point';
  return true;
}

export function getLegalAdjacentZone(t, key, rng = Math.random) {
  const normalized = String(key || '').replace(/^(come|dc)(\d+)$/, 'place$2');
  const neighbors = DRINK_ADJACENCY[normalized] || ['field', 'place6', 'place8', 'any7'];
  const legal = neighbors.filter((k) => k !== key && isZoneLegalForPhase(t, k));
  if (legal.length > 0) return randPick(legal, rng);
  const fallback = ['field', 'place6', 'place8', 'any7'].filter((k) => k !== key);
  return randPick(fallback, rng);
}

export function getBuzzTier(buzz = 0) {
  const b = Math.max(0, Math.floor(Number(buzz) || 0));
  if (b <= 0) return { tier: 0, label: 'Sober', icon: '', slipChance: 0, wobble: 0, drunkChaosBonus: 0 };
  if (b === 1) return { tier: 1, label: 'Buzzed', icon: '🍺', slipChance: 0, wobble: 0.12, drunkChaosBonus: 0.1 };
  if (b === 2) return { tier: 2, label: 'Tipsy', icon: '🥴', slipChance: 0.18, wobble: 0.3, drunkChaosBonus: 0.25 };
  if (b === 3) return { tier: 3, label: 'Sloshed', icon: '😵‍💫', slipChance: 0.35, wobble: 0.58, drunkChaosBonus: 0.5 };
  return { tier: 4, label: 'Hammered', icon: '🤪', slipChance: 0.52, wobble: 0.92, drunkChaosBonus: 0.85 };
}

export function formatBac(buzz = 0) {
  return (Math.max(0, Number(buzz) || 0) * 0.055).toFixed(2);
}

export function getWaitressDelayMs(chaosLevel, rng = Math.random) {
  if (chaosLevel === 'mild') return randInt(65000, 95000, rng);
  if (chaosLevel === 'overdose') return randInt(28000, 48000, rng);
  return randInt(42000, 70000, rng);
}

export function getWaitressRollInterval(rng = Math.random) {
  return randInt(3, 5, rng);
}

export function ensurePlayerDrinkState(p) {
  if (!p) return p;
  if (typeof p.buzz !== 'number' || !Number.isFinite(p.buzz)) p.buzz = 0;
  if (p.activeDrink === undefined) p.activeDrink = null;
  if (p.blackoutBuff === undefined) p.blackoutBuff = null;
  if (typeof p.stiffStreak !== 'number' || !Number.isFinite(p.stiffStreak)) p.stiffStreak = 0;
  if (typeof p.waterShield !== 'boolean') p.waterShield = false;
  if (!Array.isArray(p.glasses)) p.glasses = [];
  if (typeof p.rollsSinceDrink !== 'number' || !Number.isFinite(p.rollsSinceDrink)) p.rollsSinceDrink = 0;
  if (typeof p.drinksOrdered !== 'number' || !Number.isFinite(p.drinksOrdered)) p.drinksOrdered = 0;
  if (typeof p.blackouts !== 'number' || !Number.isFinite(p.blackouts)) p.blackouts = 0;
  return p;
}

export function createWaitressVisit(t, now = Date.now(), rng = Math.random) {
  t.waitressSeq = (t.waitressSeq || 0) + 1;
  t.rollsSinceWaitress = 0;
  t.nextWaitressRollTarget = getWaitressRollInterval(rng);
  const name = randPick(WAITRESS_NAMES, rng);
  const greeting = randPick(WAITRESS_GREETINGS, rng);
  const visit = {
    id: `w-${now}-${t.waitressSeq}`,
    seq: t.waitressSeq,
    active: true,
    arrivedAt: now,
    leavesAt: now + WAITRESS_VISIT_MS,
    name,
    greeting,
    ordered: {},
    socialUsed: {},
    servedEvents: [],
  };
  t.waitress = visit;
  return visit;
}

function pushGlass(p, glass, color) {
  p.glasses.push({ glass, color });
  if (p.glasses.length > 8) p.glasses.splice(0, p.glasses.length - 8);
}

function pushServed(t, text) {
  if (!t.waitress) return;
  if (!Array.isArray(t.waitress.servedEvents)) t.waitress.servedEvents = [];
  t.waitress.servedEvents.push(text);
  if (t.waitress.servedEvents.length > 6) {
    t.waitress.servedEvents.splice(0, t.waitress.servedEvents.length - 6);
  }
}

export function triggerBlackout(t, playerId, now = Date.now(), rng = Math.random) {
  const p = t.players[playerId];
  if (!p) throw new DrinkError('Not seated');
  ensurePlayerDrinkState(p);

  p.blackouts = (p.blackouts || 0) + 1;
  p.chaosPoints = (p.chaosPoints || 0) + 40;
  p.buzz = POST_BLACKOUT_BUZZ;

  // Sleep-placed mystery bet capped safely (~10% of bankroll, rounded down to $5, max $50).
  let sleepBet = null;
  if (p.bankroll >= 5) {
    const rawAmt = Math.min(50, Math.max(5, Math.floor((p.bankroll * 0.1) / 5) * 5));
    const amt = Math.min(rawAmt, p.bankroll);
    const pool =
      t.phase === 'point'
        ? ['field', 'come', 'place6', 'place8', 'hard6', 'hard8', 'any7', 'horn']
        : ['pass', 'dp', 'field', 'any7', 'anyCraps', 'horn', 'place6', 'place8'];
    const key = randPick(pool, rng);
    p.bets[key] = (p.bets[key] || 0) + amt;
    p.bankroll -= amt;
    sleepBet = { key, amount: amt };
  }

  // 50/50 coinflip between Drunken Master and Fluorescent Hangover.
  const isMaster = rng() < 0.5;
  const outcome = isMaster ? 'drunken_master' : 'hangover';
  p.blackoutBuff = { kind: outcome, rollsLeft: 2 };

  const headline = isMaster ? '🥋 DRUNKEN MASTER!' : '☀️ FLUORESCENT HANGOVER!';
  const subtext = isMaster
    ? 'You woke up enlightened! 2.5×+ payouts, 2× Chaos & steady hands for 2 rolls.'
    : 'Oh no, the casino lights hurt! 0.75× payouts for 2 rolls (or order Tap Water).';

  const blackout = {
    playerId,
    name: p.name,
    sleepBet,
    outcome,
    headline,
    subtext,
    at: now,
  };
  return blackout;
}

export function getTipBonus(tip) {
  if (tip === 25) return { tipBonus: 0.4, extraRolls: 2, chaos: 40 };
  if (tip === 5) return { tipBonus: 0.15, extraRolls: 1, chaos: 15 };
  return { tipBonus: 0, extraRolls: 0, chaos: 0 };
}

export function orderDrink(t, playerId, drinkId, tip = 0, now = Date.now(), rng = Math.random, opts = {}) {
  const p = t.players[playerId];
  if (!p) throw new DrinkError('Not seated');
  ensurePlayerDrinkState(p);

  if (!opts.force && (!t.waitress || !t.waitress.active)) {
    throw new DrinkError('The waitress is back at the bar right now.');
  }
  const drink = DRINKS[drinkId];
  if (!drink) throw new DrinkError('Unknown drink');
  tip = Number(tip) || 0;
  if (!TIP_OPTIONS.includes(tip)) throw new DrinkError('Invalid tip amount');
  if (!opts.force && t.waitress?.ordered?.[playerId]) {
    throw new DrinkError('One drink per round, hon!');
  }
  if (tip > p.bankroll) throw new DrinkError('Not enough chips for that tip');

  p.bankroll -= tip;
  const bonus = getTipBonus(tip);
  let netDelta = -tip;
  let chaosGain = 0;
  let drinksDelta = 0;
  let punishment = null;
  let blackout = null;
  let summary = '';

  if (drinkId === 'water') {
    p.buzz = Math.max(0, p.buzz - 2);
    if (p.blackoutBuff?.kind === 'hangover') p.blackoutBuff = null;
    p.waterShield = true;
    p.glasses.splice(0, Math.min(2, p.glasses.length));
    pushGlass(p, drink.glass, drink.color);
    if (tip > 0) {
      p.stiffStreak = 0;
      chaosGain += bonus.chaos;
      p.chaosPoints = (p.chaosPoints || 0) + bonus.chaos;
    }
    summary = `${p.name} ordered Casino Tap Water${tip > 0 ? ` (+$${tip} tip)` : ''} — -2 buzz & spill shield!`;
  } else {
    drinksDelta = 1;
    p.drinksOrdered = (p.drinksOrdered || 0) + 1;
    p.rollsSinceDrink = 0;
    pushGlass(p, drink.glass, drink.color);

    let wateredDown = false;
    if (tip > 0) {
      p.stiffStreak = 0;
      chaosGain += bonus.chaos;
      p.chaosPoints = (p.chaosPoints || 0) + bonus.chaos;
    } else {
      p.stiffStreak = (p.stiffStreak || 0) + 1;
      if (p.stiffStreak >= 2) {
        p.stiffStreak = 0;
        if (rng() < 0.5) {
          wateredDown = true;
          punishment = {
            type: 'watered_down',
            playerId,
            name: p.name,
            message: `No tip AGAIN, ${p.name}? Enjoy this warm flat well beer!`,
          };
        } else if (p.waterShield) {
          p.waterShield = false;
          punishment = {
            type: 'tray_spill_blocked',
            playerId,
            name: p.name,
            message: `${p.name}'s Tap Water shield blocked the waitress's revenge spill!`,
          };
        } else {
          const movable = Object.entries(p.bets || {}).filter(([k, amt]) => amt > 0 && !/Odds/.test(k));
          if (movable.length > 0) {
            const [fromKey, amt] = randPick(movable, rng);
            const toKey = getLegalAdjacentZone(t, fromKey, rng);
            delete p.bets[fromKey];
            p.bets[toKey] = (p.bets[toKey] || 0) + amt;
            punishment = {
              type: 'tray_spill',
              playerId,
              name: p.name,
              fromKey,
              toKey,
              amount: amt,
              message: `Oops! Waitress "accidentally" splashed ${p.name}'s $${amt} from ${fromKey} → ${toKey}!`,
            };
          } else if (p.bankroll >= 10) {
            p.bankroll -= 10;
            netDelta -= 10;
            punishment = {
              type: 'tray_spill',
              playerId,
              name: p.name,
              fee: 10,
              message: `No tip twice! ${p.name} got slapped with a $10 sticky-rail cleaning fee!`,
            };
          } else {
            punishment = {
              type: 'watered_down',
              playerId,
              name: p.name,
              message: `No tip AGAIN, ${p.name}? Enjoy this warm flat well beer!`,
            };
            wateredDown = true;
          }
        }
      }
    }

    p.activeDrink = {
      id: drink.id,
      name: wateredDown ? 'Warm Flat Beer' : drink.name,
      icon: drink.icon,
      rollsLeft: wateredDown ? 2 : drink.durationRolls + bonus.extraRolls,
      tipBonus: wateredDown ? 0 : bonus.tipBonus,
      wateredDown,
    };

    p.buzz += drink.buzz;
    summary = wateredDown
      ? `${p.name} stiffed the waitress and got a Warm Flat Beer!`
      : `${p.name} ordered ${drink.icon} ${drink.name}${tip > 0 ? ` (+$${tip} tip)` : ''}!`;

    if (p.buzz >= BLACKOUT_BUZZ) {
      blackout = triggerBlackout(t, playerId, now, rng);
    }
  }

  if (t.waitress) {
    t.waitress.ordered[playerId] = { drinkId, tip, at: now };
    pushServed(t, summary);
  }

  const event = {
    kind: 'order',
    playerId,
    name: p.name,
    drinkId,
    drinkName: drink.name,
    icon: drink.icon,
    tip,
    buzz: p.buzz,
    waterShield: p.waterShield,
    wateredDown: Boolean(p.activeDrink?.wateredDown && drinkId !== 'water'),
    summary,
    at: now,
  };

  const leaderboardUpdates = [
    {
      id: playerId,
      net: netDelta,
      chaosPoints: chaosGain + (blackout ? 40 : 0),
      drinksOrdered: drinksDelta,
      blackouts: blackout ? 1 : 0,
    },
  ];

  return { event, blackout, punishment, leaderboardUpdates };
}

export function sendCursedShot(t, senderId, targetId, now = Date.now(), rng = Math.random) {
  const sender = t.players[senderId];
  const target = t.players[targetId];
  if (!sender) throw new DrinkError('Not seated');
  if (!t.waitress || !t.waitress.active) throw new DrinkError('Waitress is not at the table!');
  if (t.waitress.socialUsed?.[senderId]) throw new DrinkError('Already bought a round/shot this visit!');
  if (!target || !target.connected) throw new DrinkError('That player is not at the table');
  if (senderId === targetId) throw new DrinkError('Pick another player to sabotage!');
  if (sender.bankroll < CURSED_SHOT_COST) throw new DrinkError(`Need $${CURSED_SHOT_COST} to send a Cursed Shot`);

  ensurePlayerDrinkState(sender);
  ensurePlayerDrinkState(target);

  sender.bankroll -= CURSED_SHOT_COST;
  sender.chaosPoints = (sender.chaosPoints || 0) + 25;
  t.waitress.socialUsed[senderId] = true;

  target.buzz += 2;
  target.rollsSinceDrink = 0;
  target.activeDrink = {
    id: 'tequila',
    name: `Cursed Shot from ${sender.name}`,
    icon: '🥃',
    rollsLeft: 2,
    tipBonus: 0.25,
    wateredDown: false,
    fromShot: sender.name,
  };
  pushGlass(target, 'shot', '#ff4d00');

  let blackout = null;
  if (target.buzz >= BLACKOUT_BUZZ) {
    blackout = triggerBlackout(t, targetId, now, rng);
  }

  const summary = `🎯 ${sender.name} sent a Cursed Tequila Shot to ${target.name}! (+2 buzz)`;
  pushServed(t, summary);

  const event = {
    kind: 'shot',
    playerId: senderId,
    name: sender.name,
    targetId,
    targetName: target.name,
    cost: CURSED_SHOT_COST,
    icon: '🥃',
    summary,
    at: now,
  };

  const leaderboardUpdates = [
    { id: senderId, net: -CURSED_SHOT_COST, chaosPoints: 25 },
  ];
  if (blackout) {
    leaderboardUpdates.push({ id: targetId, chaosPoints: 40, blackouts: 1 });
  }

  return { event, blackout, blackouts: blackout ? [blackout] : [], leaderboardUpdates };
}

export function buyRound(t, senderId, now = Date.now(), rng = Math.random) {
  const sender = t.players[senderId];
  if (!sender) throw new DrinkError('Not seated');
  if (!t.waitress || !t.waitress.active) throw new DrinkError('Waitress is not at the table!');
  if (t.waitress.socialUsed?.[senderId]) throw new DrinkError('Already bought a round/shot this visit!');
  if (sender.bankroll < BUY_ROUND_COST) throw new DrinkError(`Need $${BUY_ROUND_COST} to buy a round`);

  ensurePlayerDrinkState(sender);
  sender.bankroll -= BUY_ROUND_COST;
  sender.chaosPoints = (sender.chaosPoints || 0) + 50;
  t.waitress.socialUsed[senderId] = true;

  const blackouts = [];
  const lbUpdates = [{ id: senderId, net: -BUY_ROUND_COST, chaosPoints: 50 }];

  for (const p of Object.values(t.players)) {
    if (!p.connected) continue;
    ensurePlayerDrinkState(p);
    p.buzz += 1;
    p.rollsSinceDrink = 0;
    p.activeDrink = {
      id: 'round',
      name: `${sender.name}'s House Round`,
      icon: '🥂',
      rollsLeft: 2,
      tipBonus: 0.1,
      wateredDown: false,
      fromRound: sender.name,
      customMult: 1.5,
      customChaosMult: 1.25,
    };
    pushGlass(p, 'coupe', '#f0c969');
    if (p.buzz >= BLACKOUT_BUZZ) {
      const bo = triggerBlackout(t, p.id, now, rng);
      blackouts.push(bo);
      lbUpdates.push({ id: p.id, chaosPoints: 40, blackouts: 1 });
    }
  }

  const summary = `🥂 ${sender.name} bought a ROUND FOR THE TABLE! (+1 buzz & 1.5× wins!)`;
  pushServed(t, summary);

  const event = {
    kind: 'round',
    playerId: senderId,
    name: sender.name,
    cost: BUY_ROUND_COST,
    icon: '🥂',
    summary,
    at: now,
  };

  return { event, blackout: blackouts[0] || null, blackouts, leaderboardUpdates: lbUpdates };
}

export function isHardOrPropKey(key) {
  return /^hard\d+$/.test(key) || HARD_PROP_KEYS.has(key);
}

const round2 = (n) => Math.round(n * 100) / 100;
const clampMult = (n) => round2(Math.min(5.0, Math.max(0.5, n)));

export function computePlayerRollModifiers(p, rng = Math.random) {
  if (!p) return { active: false, payoutMult: 1, hardPropMult: 1, chaosMult: 1, label: null };
  const buzz = Math.max(0, Number(p.buzz) || 0);
  const ad = p.activeDrink || null;
  const bo = p.blackoutBuff || null;

  if (buzz === 0 && !ad && !bo) {
    return { active: false, payoutMult: 1, hardPropMult: 1, chaosMult: 1, label: null };
  }

  let baseMult = 1.0;
  let hardPropBase = null;
  let chaosMult = 1.0;
  let labelParts = [];

  if (ad) {
    if (ad.wateredDown) {
      baseMult = 0.85;
      labelParts.push('Warm Flat Beer');
    } else if (typeof ad.customMult === 'number') {
      baseMult = ad.customMult + (ad.tipBonus || 0);
      chaosMult = ad.customChaosMult || 1.25;
      labelParts.push(ad.name);
    } else {
      const def = DRINKS[ad.id];
      if (def) {
        if (def.payoutMult === 'wild') {
          const steps = 13; // 0.50 .. 3.50 in 0.25 increments
          baseMult = 0.5 + Math.floor(rng() * steps) * 0.25;
        } else {
          baseMult = def.payoutMult;
        }
        baseMult += ad.tipBonus || 0;
        if (typeof def.hardPropMult === 'number') {
          hardPropBase = def.hardPropMult + (ad.tipBonus || 0);
        }
        chaosMult = def.chaosMult || 1.0;
        labelParts.push(ad.name || def.name);
      }
    }
  }

  let payoutMult = baseMult;
  let hardPropMult = hardPropBase !== null ? hardPropBase : baseMult;

  if (bo?.kind === 'drunken_master') {
    payoutMult = Math.max(2.5, payoutMult * 1.5);
    hardPropMult = Math.max(2.5, hardPropMult * 1.5);
    chaosMult *= 2.0;
    labelParts.push('Drunken Master');
  } else if (bo?.kind === 'hangover') {
    payoutMult *= 0.75;
    hardPropMult *= 0.75;
    labelParts.push('Hangover');
  }

  const tier = getBuzzTier(buzz);
  chaosMult = round2(chaosMult + tier.drunkChaosBonus);
  payoutMult = clampMult(payoutMult);
  hardPropMult = clampMult(hardPropMult);

  return {
    active: true,
    payoutMult,
    hardPropMult,
    chaosMult,
    label: labelParts.join(' + ') || tier.label,
    isWild: ad?.id === 'jungle' && !ad?.wateredDown,
  };
}

export function computeBetPayoutMultiplier(mod, betKey) {
  if (!mod || !mod.active) return 1;
  if (isHardOrPropKey(betKey) && typeof mod.hardPropMult === 'number') {
    return mod.hardPropMult;
  }
  return mod.payoutMult;
}

export function getPlayerMinigameSpeedMult(p) {
  if (!p) return 1.0;
  const ad = p.activeDrink;
  if (!ad || ad.wateredDown || ad.customMult) return 1.0;
  return DRINKS[ad.id]?.minigameSpeedMult || 1.0;
}

export function getMinigameRewardMultipliers(p) {
  if (!p) return { payoutMult: 1, chaosMult: 1 };
  const buzz = Math.max(0, Number(p.buzz) || 0);
  const ad = p.activeDrink;
  const bo = p.blackoutBuff;
  if (buzz === 0 && !ad && !bo) return { payoutMult: 1, chaosMult: 1 };
  const mod = computePlayerRollModifiers(p, () => 0.6); // deterministic avg for jungle juice
  return {
    payoutMult: round2(Math.min(2.5, Math.max(0.75, mod.payoutMult))),
    chaosMult: round2(Math.min(3.0, Math.max(1.0, mod.chaosMult))),
  };
}

export function decayPlayerDrinksAfterRoll(p) {
  if (!p) return;
  ensurePlayerDrinkState(p);
  if (p.activeDrink) {
    p.activeDrink.rollsLeft = (p.activeDrink.rollsLeft || 0) - 1;
    if (p.activeDrink.rollsLeft <= 0) p.activeDrink = null;
  }
  if (p.blackoutBuff) {
    p.blackoutBuff.rollsLeft = (p.blackoutBuff.rollsLeft || 0) - 1;
    if (p.blackoutBuff.rollsLeft <= 0) p.blackoutBuff = null;
  }
  if (p.buzz > 0) {
    p.rollsSinceDrink = (p.rollsSinceDrink || 0) + 1;
    if (p.rollsSinceDrink >= 3) {
      p.rollsSinceDrink = 0;
      p.buzz = Math.max(0, p.buzz - 1);
      if (p.glasses.length > 0) p.glasses.shift();
    }
  } else {
    p.rollsSinceDrink = 0;
  }
}

export function applyDrunkBetSlip(t, playerId, key, amount, rng = Math.random) {
  const p = t.players[playerId];
  if (!p) return { key, slipped: false };
  ensurePlayerDrinkState(p);
  const amt = Math.floor(Number(amount) || 0);

  if (p.buzz < 2 || p.blackoutBuff?.kind === 'drunken_master' || /Odds/.test(key)) {
    return { key, slipped: false };
  }

  // Only allow drunk slips on valid base bet keys.
  if (!DRINK_ADJACENCY[key] || !isZoneLegalForPhase(t, key) || amt <= 0 || amt > p.bankroll) {
    return { key, slipped: false };
  }

  const tier = getBuzzTier(p.buzz);
  let slipped = false;
  let finalKey = key;
  let quip = null;
  if (rng() < tier.slipChance) {
    finalKey = getLegalAdjacentZone(t, key, rng);
    slipped = finalKey !== key;
    if (slipped) quip = randPick(SLIP_QUIPS, rng);
  }

  let sideHiccup = null;
  if (p.buzz >= 4 && rng() < 0.15 && p.bankroll >= amt + 5) {
    sideHiccup = { key: 'any7', amount: 5 };
  }

  return {
    key: finalKey,
    slipped,
    fromKey: slipped ? key : null,
    toKey: slipped ? finalKey : null,
    quip,
    sideHiccup,
  };
}

const SLUR_EXACT_HEAVY = {
  'PASS LINE': 'PASH LYNE',
  'Pass Line': 'Pash Lyne',
  "DON'T PASS": 'DONT PASHH',
  "Don't Pass": 'Dont Pashh',
  "DON'T PASS BAR 12": 'DONT PASHH BUR 12',
  FIELD: 'FEELD',
  Field: 'Feeld',
  COME: 'C’MON',
  Come: 'C’mon',
  "DON'T COME": 'DONT C’MON',
  "Don't Come": 'Dont C’mon',
  'ANY 7': 'ANY SEBEN?',
  'Any 7': 'Any Seben?',
  'ANY CRAPS': 'ANY CRAPSH',
  'Any Craps': 'Any Crapsh',
  'COME OUT': 'C’MONNN OUT',
  ROLL: 'SHEND IT!',
  'Waiting…': 'Wayting…',
  HORN: 'HOOOORN',
  Horn: 'Hoooorn',
};

const SLUR_EXACT_LIGHT = {
  'Pass Line': 'Pash Line',
  'PASS LINE': 'PASH LINE',
  'COME OUT': "C'mon Out",
  ROLL: 'ROLLL',
  Field: 'Feeld',
  'Any 7': 'Any Seben',
};

export function slurText(text, buzz = 0) {
  const s = String(text ?? '');
  const b = Math.floor(Number(buzz) || 0);
  if (b <= 1 || !s) return s;

  if (b === 2) {
    if (SLUR_EXACT_LIGHT[s]) return SLUR_EXACT_LIGHT[s];
    return s.replace(/\bPOINT:/g, 'POYNT:').replace(/s\b/gi, (m) => (m === 'S' ? 'SH' : 'sh'));
  }

  if (SLUR_EXACT_HEAVY[s]) return SLUR_EXACT_HEAVY[s];
  return s
    .replace(/\bPOINT:/g, 'POYNT:')
    .replace(/\bPlace (\d+)\b/g, 'Plash $1')
    .replace(/\bHard (\d+)\b/g, 'Harrd $1')
    .replace(/\bTap any zone on the table to bet\b/i, 'Tap sumthing shiny to bet… hic!')
    .replace(/s(?=[aeiou\s.,!?]|$)/g, 'sh')
    .replace(/S(?=[AEIOU\s.,!?]|$)/g, 'SH');
}
