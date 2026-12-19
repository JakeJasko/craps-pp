import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import * as C from '../src/chaos.js';
import * as D from '../src/drinks.js';

function makeTable(...ids) {
  const t = E.newTable();
  for (const id of ids) E.addPlayer(t, { id, name: id.toUpperCase() }, 1000);
  return t;
}

const seqRng = (arr) => {
  let i = 0;
  return () => arr[i++ % arr.length];
};

test('menu contains all 6 drinks with valid buzz/BAC tiers', () => {
  assert.deepEqual(D.DRINK_ORDER, ['beer', 'tequila', 'jungle', 'espresso', 'absinthe', 'water']);
  for (const id of D.DRINK_ORDER) {
    assert.ok(D.DRINKS[id], `missing ${id}`);
  }
  assert.equal(D.formatBac(0), '0.00');
  assert.equal(D.formatBac(2), '0.11');
  assert.equal(D.getBuzzTier(0).label, 'Sober');
  assert.equal(D.getBuzzTier(1).label, 'Buzzed');
  assert.equal(D.getBuzzTier(2).label, 'Tipsy');
  assert.equal(D.getBuzzTier(3).label, 'Sloshed');
  assert.equal(D.getBuzzTier(4).label, 'Hammered');
});

test('ordering drinks applies tip bonuses, stiff punishments, and water shield', () => {
  const t = makeTable('alice');
  D.createWaitressVisit(t, 1000);

  // Tip $25 boosts multiplier and extends duration by +2 rolls
  const r1 = D.orderDrink(t, 'alice', 'beer', 25, 1000);
  assert.equal(t.players.alice.bankroll, 975);
  assert.equal(t.players.alice.buzz, 1);
  assert.equal(t.players.alice.activeDrink.rollsLeft, 5);
  assert.equal(t.players.alice.activeDrink.tipBonus, 0.4);
  assert.equal(r1.punishment, null);
  assert.throws(() => D.orderDrink(t, 'alice', 'beer', 0, 1000), /One drink/);

  // Stiffing twice triggers punishment: branch 0 -> watered_down
  t.waitress = null;
  D.createWaitressVisit(t, 2000);
  D.orderDrink(t, 'alice', 'beer', 0, 2000);
  assert.equal(t.players.alice.stiffStreak, 1);

  t.waitress = null;
  D.createWaitressVisit(t, 3000);
  const r3 = D.orderDrink(t, 'alice', 'espresso', 0, 3000, () => 0.1);
  assert.equal(r3.punishment.type, 'watered_down');
  assert.equal(t.players.alice.activeDrink.wateredDown, true);

  // Water reduces buzz, sets shield, cures hangover, and never increments stiffStreak
  t.players.alice.blackoutBuff = { kind: 'hangover', rollsLeft: 2 };
  const streakBefore = t.players.alice.stiffStreak;
  t.waitress = null;
  D.createWaitressVisit(t, 4000);
  D.orderDrink(t, 'alice', 'water', 0, 4000);
  assert.equal(t.players.alice.buzz, 1); // 3 - 2 = 1
  assert.equal(t.players.alice.blackoutBuff, null);
  assert.equal(t.players.alice.waterShield, true);
  assert.equal(t.players.alice.stiffStreak, streakBefore);

  // Water shield blocks tray spill punishment
  E.placeBet(t, 'alice', 'pass', 20);
  t.players.alice.stiffStreak = 1;
  t.waitress = null;
  D.createWaitressVisit(t, 5000);
  const blocked = D.orderDrink(t, 'alice', 'beer', 0, 5000, () => 0.9);
  assert.equal(blocked.punishment.type, 'tray_spill_blocked');
  assert.equal(t.players.alice.waterShield, false);
});

test('hitting blackout buzz caps sleep-bet safely and flips master vs hangover', () => {
  const t = makeTable('alice');
  t.players.alice.buzz = 3;
  D.createWaitressVisit(t, 1000);
  // Absinthe adds +3 -> buzz 6 >= 5 -> blackout!
  // rng sequence: first call < 0.5 chooses drunken_master for coinflip, zone pick uses earlier call
  const rMaster = D.orderDrink(t, 'alice', 'absinthe', 5, 1000, seqRng([0.1, 0.2]));
  assert.ok(rMaster.blackout);
  assert.equal(rMaster.blackout.outcome, 'drunken_master');
  assert.equal(t.players.alice.buzz, D.POST_BLACKOUT_BUZZ);
  assert.ok(rMaster.blackout.sleepBet.amount <= 50);
  assert.equal(rMaster.blackout.sleepBet.amount % 5, 0);
  assert.equal(t.players.alice.blackouts, 1);
  assert.equal(D.isZoneLegalForPhase(t, rMaster.blackout.sleepBet.key), true);

  // Force point phase + hangover outcome (rng >= 0.5)
  t.phase = 'point';
  t.point = 6;
  const boHang = D.triggerBlackout(t, 'alice', 2000, seqRng([0.0, 0.9]));
  assert.equal(boHang.outcome, 'hangover');
  assert.equal(D.isZoneLegalForPhase(t, boHang.sleepBet.key), true);
  assert.equal(t.players.alice.blackoutBuff.kind, 'hangover');
});

test('resolveRoll applies drink payout multipliers, Chaos Points, and decays over rolls', () => {
  // Sober player math is untouched
  const tSober = makeTable('s');
  E.placeBet(tSober, 's', 'pass', 20);
  const rSober = E.resolveRoll(tSober, 3, 4, 1);
  assert.equal(tSober.players.s.bankroll, 1020);
  assert.equal(rSober.results.s.drinkBonus, undefined);
  assert.equal(rSober.results.s.chaosGain, undefined);

  // Beer 1.25x profit-only scaling
  const tBeer = makeTable('a');
  D.createWaitressVisit(tBeer, 1);
  D.orderDrink(tBeer, 'a', 'beer', 0, 1);
  E.placeBet(tBeer, 'a', 'pass', 20);
  const rBeer = E.resolveRoll(tBeer, 3, 4, 2);
  assert.equal(tBeer.players.a.bankroll, 1025); // 20 * 1.25 = 25 profit
  assert.equal(rBeer.results.a.drinkMult, 1.25);
  assert.equal(rBeer.results.a.drinkBonus, 5);
  assert.ok(rBeer.results.a.chaosGain > 0);
  assert.equal(tBeer.players.a.activeDrink.rollsLeft, 2);

  // Tequila 2x on Hardways/Props vs 1.15x on Pass
  const tTeq = makeTable('a');
  D.createWaitressVisit(tTeq, 1);
  D.orderDrink(tTeq, 'a', 'tequila', 0, 1);
  tTeq.phase = 'point';
  tTeq.point = 6;
  E.placeBet(tTeq, 'a', 'hard8', 10); // base profit 90 (9:1) -> 2x = 180
  E.placeBet(tTeq, 'a', 'place8', 12); // base profit 14 (7:6) -> 1.15x = 16 (rounded)
  const rTeq = E.resolveRoll(tTeq, 4, 4, 2);
  assert.equal(rTeq.results.a.lines.find((l) => l.key === 'hard8').win, 180);
  assert.equal(rTeq.results.a.lines.find((l) => l.key === 'place8').win, 16);

  // Jungle Juice stays inside [0.5, 3.5]
  const tJ = makeTable('a');
  D.createWaitressVisit(tJ, 1);
  D.orderDrink(tJ, 'a', 'jungle', 0, 1);
  const mLow = D.computePlayerRollModifiers(tJ.players.a, () => 0.0);
  const mHigh = D.computePlayerRollModifiers(tJ.players.a, () => 0.999);
  assert.equal(mLow.payoutMult, 0.5);
  assert.equal(mHigh.payoutMult, 3.5);

  // Absinthe 3x + Hangover 0.75x + Drunken Master >= 2.5x
  const tA = makeTable('a');
  D.createWaitressVisit(tA, 1);
  D.orderDrink(tA, 'a', 'absinthe', 0, 1);
  assert.equal(D.computePlayerRollModifiers(tA.players.a).payoutMult, 3.0);
  tA.players.a.activeDrink = null;
  tA.players.a.blackoutBuff = { kind: 'hangover', rollsLeft: 2 };
  assert.equal(D.computePlayerRollModifiers(tA.players.a).payoutMult, 0.75);
  tA.players.a.blackoutBuff = { kind: 'drunken_master', rollsLeft: 2 };
  assert.ok(D.computePlayerRollModifiers(tA.players.a).payoutMult >= 2.5);

  // Buzz decays by 1 after 3 rolls
  const tDec = makeTable('a');
  tDec.players.a.buzz = 2;
  E.resolveRoll(tDec, 2, 3, 1);
  E.resolveRoll(tDec, 2, 3, 2);
  assert.equal(tDec.players.a.buzz, 2);
  E.resolveRoll(tDec, 2, 3, 3);
  assert.equal(tDec.players.a.buzz, 1);
});

test('drunk bet slips only move to phase-legal zones and Drunken Master is steady', () => {
  const t = makeTable('a');
  // Sober never slips
  assert.equal(D.applyDrunkBetSlip(t, 'a', 'pass', 10, () => 0.0).slipped, false);

  // Point phase: Tipsy slips to a legal adjacent zone (never pass/dp)
  t.phase = 'point';
  t.point = 6;
  t.players.a.buzz = 4;
  const slip = D.applyDrunkBetSlip(t, 'a', 'field', 10, () => 0.01);
  assert.equal(slip.slipped, true);
  assert.equal(D.isZoneLegalForPhase(t, slip.toKey), true);
  assert.ok(slip.sideHiccup);

  // Drunken Master never slips
  t.players.a.blackoutBuff = { kind: 'drunken_master', rollsLeft: 2 };
  assert.equal(D.applyDrunkBetSlip(t, 'a', 'field', 10, () => 0.0).slipped, false);
});

test('social sabotage: sendCursedShot and buyRound charge, limit once per visit, and can blackout', () => {
  const t = makeTable('alice', 'bob');
  D.createWaitressVisit(t, 1000);
  t.players.bob.buzz = 3;

  const s = D.sendCursedShot(t, 'alice', 'bob', 1000, () => 0.1);
  assert.equal(t.players.alice.bankroll, 950);
  assert.ok(s.blackout); // 3 + 2 = 5 -> blackout!
  assert.equal(t.players.bob.blackouts, 1);
  assert.throws(() => D.buyRound(t, 'alice', 1000), /Already bought/);

  const b = D.buyRound(t, 'bob', 1000);
  assert.equal(t.players.alice.buzz, 1);
  assert.equal(b.event.kind, 'round');
  assert.equal(t.players.alice.activeDrink.customMult, 1.5);
});

test('slurText preserves sober/buzzed text and slurs tipsy+ labels', () => {
  assert.equal(D.slurText('Pass Line', 0), 'Pass Line');
  assert.equal(D.slurText('Pass Line', 1), 'Pass Line');
  assert.equal(D.slurText('Pass Line', 2), 'Pash Line');
  assert.equal(D.slurText('PASS LINE', 3), 'PASH LYNE');
  assert.equal(D.slurText('ROLL', 4), 'SHEND IT!');
});

test('settleMinigame keeps sober payouts untouched and boosts drunk payouts', () => {
  const t = makeTable('alice', 'bob');
  D.createWaitressVisit(t, 1);
  D.orderDrink(t, 'alice', 'espresso', 0, 1);
  t.minigame = C.createMinigame(t, 'mitosis', { d1: 1, d2: 1, total: 2 }, 100);
  assert.equal(t.minigame.participants.find((p) => p.id === 'alice').minigameSpeedMult, 1.28);
  const res = C.settleMinigame(t, { alice: { score: 100 }, bob: { score: 40 } }, 200);
  const aliceR = res.rankings.find((r) => r.id === 'alice');
  const bobR = res.rankings.find((r) => r.id === 'bob');
  assert.ok(aliceR.payout > 450); // boosted above sober 450
  assert.equal(bobR.payout, 125); // sober unchanged
});
