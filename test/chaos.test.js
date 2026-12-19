import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import * as C from '../src/chaos.js';

function makeTable(...names) {
  const t = E.newTable();
  for (const n of names) E.addPlayer(t, { id: n, name: n.toUpperCase() });
  return t;
}

const fixedRng = (seq) => {
  let i = 0;
  return () => seq[i++ % seq.length];
};

test('detectMinigameTrigger maps all 5 special roll events', () => {
  assert.equal(C.detectMinigameTrigger({ d1: 1, d2: 1, total: 2 }), 'mitosis');
  assert.equal(C.detectMinigameTrigger({ d1: 3, d2: 4, total: 7, sevenOut: true }), 'bowling');
  assert.equal(C.detectMinigameTrigger({ d1: 4, d2: 4, total: 8 }), 'brawl');
  assert.equal(C.detectMinigameTrigger({ d1: 6, d2: 6, total: 12 }), 'brawl');
  assert.equal(C.detectMinigameTrigger({ d1: 5, d2: 6, total: 11 }), 'launch');
  assert.equal(C.detectMinigameTrigger({ d1: 2, d2: 4, total: 6, pointMade: true }), 'launch');
  assert.equal(C.detectMinigameTrigger({ d1: 1, d2: 2, total: 3 }), 'hotpotato');
  assert.equal(C.detectMinigameTrigger({ d1: 2, d2: 3, total: 5 }), null);
});

test('formatTriggerRoll returns exact headlines and suspense teases', () => {
  const t = makeTable('jake');
  const s = C.formatTriggerRoll('mitosis', { d1: 1, d2: 1, total: 2, shooter: 'jake' }, t);
  assert.equal(s.headline, 'SNAKE EYES!');
  assert.equal(s.shooterName, 'JAKE');
  assert.ok(s.tease.length > 0);
  assert.equal(C.formatTriggerRoll('brawl', { d1: 4, d2: 4, total: 8 }, t).headline, 'HARD 8!');
  assert.equal(C.formatTriggerRoll('bowling', { d1: 3, d2: 4, total: 7, sevenOut: true }, t).headline, 'SEVEN OUT!');
  assert.equal(C.formatTriggerRoll('launch', { d1: 5, d2: 6, total: 11 }, t).headline, 'YO-ELEVEN!');
  assert.equal(C.formatTriggerRoll('hotpotato', { d1: 1, d2: 2, total: 3 }, t).headline, 'ACE-DEUCE!');
});

test('getChipFighterStats scales weapons by biggest active bet with Pocket Lint fallback', () => {
  const p = { bets: {} };
  assert.equal(C.getChipFighterStats(p).weapon, 'Pocket Lint');
  assert.equal(C.getChipFighterStats(p).tier, 0);

  p.bets = { field: 5 };
  assert.equal(C.getChipFighterStats(p).weapon, 'Plastic Spork');

  p.bets = { field: 5, pass: 15 };
  assert.equal(C.getChipFighterStats(p).weapon, 'Brass Knuckles');

  p.bets.place6 = 50;
  assert.equal(C.getChipFighterStats(p).weapon, 'Spiked Bat');

  p.bets.hard8 = 120;
  assert.equal(C.getChipFighterStats(p).weapon, 'Revving Chainsaw');

  p.bets.pass = 600;
  assert.equal(C.getChipFighterStats(p).weapon, 'Neon Plasma Halberd');
  assert.equal(C.getChipFighterStats(p).tier, 5);
});

test('createMinigame backfills AI bots up to 3 fighters and handles ready state', () => {
  const t = makeTable('alice');
  E.placeBet(t, 'alice', 'pass', 50);
  const mg = C.createMinigame(t, 'brawl', { d1: 4, d2: 4, total: 8 }, 1000);
  t.minigame = mg;
  assert.equal(mg.participants.length, 3);
  assert.equal(mg.participants[0].isBot, false);
  assert.equal(mg.participants[1].isBot, true);
  assert.equal(mg.participants[2].isBot, true);

  mg.phase = 'intro';
  assert.equal(C.allConnectedReady(t), false);
  assert.equal(C.markReady(t, 'alice'), true);
  assert.equal(C.allConnectedReady(t), true);
});

test('settleMinigame awards real bonus chips and tracks chaos wins', () => {
  const t = makeTable('alice', 'bob');
  t.minigame = C.createMinigame(t, 'mitosis', { d1: 1, d2: 1, total: 2 }, 1000);
  const res = C.settleMinigame(t, { alice: { score: 100 }, bob: { score: 40 } }, 2000);
  assert.equal(res.rankings[0].id, 'alice');
  assert.equal(t.players.alice.bankroll, 1000 + 250 + 200); // 1st bonus: 250 + topScore*2
  assert.equal(t.players.bob.bankroll, 1000 + 125); // 2nd bonus
  assert.equal(t.players.alice.minigameWins, 1);
  assert.ok(t.players.alice.chaosPoints > 0);
});

test('settleMinigame caps inflated winner scores at MAX_MINIGAME_SCORE', () => {
  const t = makeTable('alice', 'bob');
  t.minigame = C.createMinigame(t, 'launch', { d1: 5, d2: 6, total: 11 }, 1000);
  const res = C.settleMinigame(t, { alice: { score: 50000 }, bob: { score: 40 } }, 2000);
  assert.equal(res.rankings[0].id, 'alice');
  assert.equal(res.rankings[0].score, C.MAX_MINIGAME_SCORE);
  assert.equal(res.rankings[0].payout, 250 + 2 * C.MAX_MINIGAME_SCORE);
  assert.equal(t.players.alice.bankroll, 1000 + 250 + 2 * C.MAX_MINIGAME_SCORE);
});

test('hotpotato settlement redistributes exploded player penalty to survivors', () => {
  const t = makeTable('alice', 'bob');
  t.minigame = C.createMinigame(t, 'hotpotato', { d1: 1, d2: 2, total: 3 }, 1000);
  const beforeAlice = t.players.alice.bankroll;
  const beforeBob = t.players.bob.bankroll;
  C.settleMinigame(t, { alice: { score: 100 }, bob: { score: 20, exploded: true } }, 2000);
  assert.ok(t.players.alice.bankroll > beforeAlice);
  assert.ok(t.players.bob.bankroll < beforeBob + 125);
});

test('all 6 natural disasters mutate bets cleanly without NaN or negative values', () => {
  for (const kind of C.DISASTER_KINDS) {
    const t = makeTable('alice', 'bob');
    E.placeBet(t, 'alice', 'pass', 40);
    E.placeBet(t, 'alice', 'field', 20);
    E.placeBet(t, 'bob', 'place6', 60);
    E.placeBet(t, 'bob', 'hard8', 25);

    const { disaster } = C.applyDisaster(t, kind, fixedRng([0.1, 0.4, 0.7, 0.2, 0.9]), 5000);
    assert.equal(disaster.kind, kind);
    assert.ok(disaster.title.length > 0);

    for (const p of Object.values(t.players)) {
      assert.ok(Number.isFinite(p.bankroll) && p.bankroll >= 0, `${kind} bankroll`);
      for (const [k, amt] of Object.entries(p.bets)) {
        assert.ok(Number.isInteger(amt) && amt > 0, `${kind} invalid bet ${k}=${amt}`);
        assert.ok(C.VALID_DISASTER_ZONES.includes(k), `${kind} invalid destination ${k}`);
      }
    }
  }
});

test('lightning fries a real bet and tracks chipsFried', () => {
  const t = makeTable('alice');
  E.placeBet(t, 'alice', 'field', 75);
  const { disaster, leaderboardUpdates } = C.applyDisaster(t, 'lightning', fixedRng([0.0]), 9000);
  assert.equal(disaster.kind, 'lightning');
  assert.equal(t.players.alice.bets.field, undefined);
  assert.equal(t.players.alice.chipsFried, 75);
  assert.equal(leaderboardUpdates[0].chipsFried, 75);
});

test('resolveRoll reports pointMade and sevenOut flags accurately', () => {
  const t = makeTable('a');
  const r1 = E.resolveRoll(t, 3, 3, 1); // sets point 6
  assert.equal(r1.pointMade, false);
  assert.equal(r1.sevenOut, false);
  const r2 = E.resolveRoll(t, 2, 4, 2); // makes point 6
  assert.equal(r2.pointMade, true);
  assert.equal(r2.sevenOut, false);
  E.resolveRoll(t, 2, 2, 3); // sets point 4
  const r4 = E.resolveRoll(t, 3, 4, 4); // seven out
  assert.equal(r4.sevenOut, true);
  assert.equal(r4.pointMade, false);
});

test('pickMinigameForRoll caps each mini-game type to once per shooter hand', () => {
  const mitosisRoll = { d1: 1, d2: 1, total: 2 };
  const brawlRoll = { d1: 4, d2: 4, total: 8 };
  const launchRoll = { d1: 5, d2: 6, total: 11 };
  const bowlingRoll = { d1: 3, d2: 4, total: 7, sevenOut: true };

  const used = [];
  assert.equal(C.pickMinigameForRoll(mitosisRoll, used), 'mitosis');
  used.push('mitosis');
  assert.equal(C.pickMinigameForRoll(mitosisRoll, used), null);

  assert.equal(C.pickMinigameForRoll(brawlRoll, used), 'brawl');
  used.push('brawl');
  assert.equal(C.pickMinigameForRoll(brawlRoll, used), null);
  assert.equal(C.pickMinigameForRoll(launchRoll, used), 'launch');

  assert.equal(C.pickMinigameForRoll(bowlingRoll, used), 'bowling');
  used.push('bowling');
  assert.equal(C.pickMinigameForRoll(bowlingRoll, used), null);
});

test('shooterMinigames resets on seven-out (even solo), skip, disconnect, and new game', () => {
  // Solo seven-out
  const solo = makeTable('solo');
  solo.shooterMinigames.push('mitosis', 'brawl');
  E.resolveRoll(solo, 3, 3, 1); // point 6
  assert.deepEqual(solo.shooterMinigames, ['mitosis', 'brawl']);
  const sevenOut = E.resolveRoll(solo, 3, 4, 2);
  assert.equal(sevenOut.sevenOut, true);
  assert.deepEqual(solo.shooterMinigames, []);

  // Skip / advanceShooter
  const multi = makeTable('alice', 'bob');
  multi.shooterMinigames.push('launch');
  E.advanceShooter(multi, 10);
  assert.equal(multi.shooter, 'bob');
  assert.deepEqual(multi.shooterMinigames, []);

  // Disconnect
  multi.shooterMinigames.push('hotpotato');
  E.setConnected(multi, 'bob', false, 20);
  assert.equal(multi.shooter, 'alice');
  assert.deepEqual(multi.shooterMinigames, []);

  // New game reset (even when shooter stays the same)
  multi.shooterMinigames.push('mitosis');
  E.resetTableForNewGame(multi, {}, 30);
  assert.equal(multi.shooter, 'alice');
  assert.deepEqual(multi.shooterMinigames, []);
});

test('classic chaos level disables chaos, disasters, mini-games, and clears drinks', () => {
  assert.equal(C.isChaosEnabled('classic'), false);
  assert.equal(C.isChaosEnabled('mild'), true);
  assert.equal(C.isChaosEnabled('unhinged'), true);
  assert.equal(C.isChaosEnabled('overdose'), true);
  assert.equal(C.isChaosEnabled(undefined), true);

  assert.equal(C.normalizeChaosLevel(undefined), 'unhinged');
  assert.equal(C.normalizeChaosLevel(''), 'unhinged');
  assert.equal(C.normalizeChaosLevel('classic'), 'classic');
  assert.equal(C.normalizeChaosLevel('bogus'), null);

  assert.equal(C.pickMinigameForRoll({ d1: 1, d2: 1, total: 2 }, [], 'classic'), null);
  assert.equal(C.pickMinigameForRoll({ d1: 1, d2: 1, total: 2 }, [], 'unhinged'), 'mitosis');
  assert.equal(C.shouldTriggerPostRollDisaster('classic', () => 0), false);
  assert.equal(C.getAmbientDelayMs('classic', () => 0.5), 0);

  const t = makeTable('alice', 'bob');
  t.waitress = { active: true, name: 'Brenda' };
  t.activeWeather = { kind: 'flood' };
  t.shooterMinigames = ['mitosis'];
  t.players.alice.buzz = 3;
  t.players.alice.activeDrink = { id: 'absinthe' };
  t.players.alice.blackoutBuff = { kind: 'hangover', rollsLeft: 2 };
  t.players.alice.stiffStreak = 2;
  t.players.alice.waterShield = true;
  t.players.alice.glasses = ['whiskey'];
  t.players.alice.rollsSinceDrink = 4;

  C.enterClassicMode(t);
  assert.equal(t.waitress, null);
  assert.equal(t.activeWeather, null);
  assert.deepEqual(t.shooterMinigames, []);
  assert.equal(t.players.alice.buzz, 0);
  assert.equal(t.players.alice.activeDrink, null);
  assert.equal(t.players.alice.blackoutBuff, null);
  assert.equal(t.players.alice.stiffStreak, 0);
  assert.equal(t.players.alice.waterShield, false);
  assert.deepEqual(t.players.alice.glasses, []);
  assert.equal(t.players.alice.rollsSinceDrink, 0);
});
