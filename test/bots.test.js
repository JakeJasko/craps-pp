import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';
import * as C from '../src/chaos.js';
import * as B from '../src/bots.js';
import { isValidEmote } from '../src/emotes.js';

const fixedRng = (seq) => {
  let i = 0;
  return () => seq[i++ % seq.length];
};

test('syncTableBots auto-fills up to 4 players and scales down as humans join', () => {
  const t = E.newTable();
  // No humans -> 0 bots
  let r = B.syncTableBots(t);
  assert.equal(r.activeBotIds.length, 0);

  // 1 human -> 3 bots
  E.addPlayer(t, { id: 'h1', name: 'Alice' });
  r = B.syncTableBots(t);
  assert.equal(r.activeBotIds.length, 3);
  assert.equal(t.shooter, 'h1');
  assert.equal(t.players.bot_sal.bankroll, 90);
  assert.ok(Object.values(t.players).filter((p) => p.connected && p.isBot).length === 3);

  // Place a removable bet on Broke Sal, then add 2nd human so Broke Sal departs and refunds bet
  E.placeBet(t, 'bot_sal', 'field', 10);
  E.addPlayer(t, { id: 'h2', name: 'Bob' });
  r = B.syncTableBots(t);
  assert.equal(r.activeBotIds.length, 2);
  assert.equal(t.players.bot_sal.connected, false);
  assert.equal(E.onTable(t.players.bot_sal), 0);
  assert.equal(t.players.bot_sal.bankroll, 90);

  // 3rd human -> 1 bot
  E.addPlayer(t, { id: 'h3', name: 'Cara' });
  r = B.syncTableBots(t);
  assert.equal(r.activeBotIds.length, 1);

  // 4th human -> 0 bots
  E.addPlayer(t, { id: 'h4', name: 'Dan' });
  r = B.syncTableBots(t);
  assert.equal(r.activeBotIds.length, 0);

  // Disable bots explicitly
  E.setConnected(t, 'h2', false);
  E.setConnected(t, 'h3', false);
  E.setConnected(t, 'h4', false);
  t.botsEnabled = false;
  r = B.syncTableBots(t);
  assert.equal(r.activeBotIds.length, 0);
  assert.ok(Object.values(t.players).every((p) => !p.isBot || !p.connected));
});

test('advanceShooter prefers connected humans over bots', () => {
  const t = E.newTable();
  E.addPlayer(t, { id: 'h1', name: 'Alice' });
  B.syncTableBots(t);
  assert.equal(t.shooter, 'h1');
  E.advanceShooter(t);
  assert.equal(t.shooter, 'h1', 'solo human should keep the dice over bots');

  E.addPlayer(t, { id: 'h2', name: 'Bob' });
  E.advanceShooter(t);
  assert.equal(t.shooter, 'h2');
  E.advanceShooter(t);
  assert.equal(t.shooter, 'h1');
});

test('runBotBettingRound places valid bets in comeout and point phases and handles bailouts', () => {
  const t = E.newTable();
  E.addPlayer(t, { id: 'h1', name: 'Alice' });
  B.syncTableBots(t);

  // Come-out round with rng triggering bailout for Broke Sal
  const cRes = B.runBotBettingRound(t, fixedRng([0.2, 0.2, 0.2, 0.2]));
  assert.ok(cRes.placedCount >= 2);
  assert.equal(cRes.bailouts.length, 1);
  assert.equal(cRes.bailouts[0].playerId, 'bot_sal');
  assert.ok(t.players.bot_vic.bets.pass > 0);
  assert.ok(t.players.bot_tony.bets.dp > 0);

  // Transition to point phase (point = 6)
  t.phase = 'point';
  t.point = 6;
  const pRes = B.runBotBettingRound(t, fixedRng([0.2, 0.2, 0.2, 0.2]));
  assert.ok(pRes.placedCount >= 2);
  assert.ok(t.players.bot_vic.bets.passOdds > 0);
  assert.ok(t.players.bot_vic.bets.place8 > 0);
  assert.ok(t.players.bot_tony.bets.dpOdds > 0);

  for (const p of Object.values(t.players)) {
    assert.ok(Number.isInteger(p.bankroll) && p.bankroll >= 0);
  }
});

test('pickBotChatter produces valid emotes and custom lines across all contexts', () => {
  const t = E.newTable();
  assert.equal(B.pickBotChatter(t, 'idle'), null);

  E.addPlayer(t, { id: 'h1', name: 'Alice' });
  B.syncTableBots(t);

  for (const ctx of ['idle', 'big_bet', 'waitress', 'human_join']) {
    const msg = B.pickBotChatter(t, ctx, {}, fixedRng([0.1, 0.3, 0.5]));
    assert.ok(msg);
    assert.ok(isValidEmote(msg.emote));
    assert.ok(msg.customBubble.length > 0);
    assert.ok(msg.customLine.length > 0);
  }

  for (const emote of ['rage', 'pray', 'cry', 'hype', 'laugh', 'sweat']) {
    const msg = B.pickBotChatter(t, 'human_emote', { emote }, fixedRng([0.2]));
    assert.ok(msg);
    assert.ok(isValidEmote(msg.emote));
    assert.ok(msg.customBubble.length > 0);
  }

  assert.ok(B.getBotChatterDelayMs('overdose', () => 0.5) < B.getBotChatterDelayMs('mild', () => 0.5));
});

test('table bots participate in mini-games, auto-ready, update bankrolls, and stay off leaderboard', () => {
  const t = E.newTable();
  E.addPlayer(t, { id: 'h1', name: 'Alice' });
  B.syncTableBots(t);
  const vicBefore = t.players.bot_vic.bankroll;

  const mg = C.createMinigame(t, 'mitosis', { d1: 1, d2: 1, total: 2 }, 1000);
  t.minigame = mg;
  mg.phase = 'intro';
  assert.equal(mg.participants.length, 4);
  assert.equal(mg.participants.find((p) => p.id === 'bot_vic').isBot, true);
  assert.equal(mg.ready.bot_vic, true);
  assert.equal(C.allConnectedReady(t), false);
  C.markReady(t, 'h1');
  assert.equal(C.allConnectedReady(t), true);

  const settled = C.settleMinigame(
    t,
    { h1: { score: 80 }, bot_vic: { score: 120 }, bot_tony: { score: 50 }, bot_sal: { score: 30 } },
    2000,
  );
  assert.equal(settled.rankings[0].id, 'bot_vic');
  assert.ok(t.players.bot_vic.bankroll > vicBefore);
  assert.ok(settled.leaderboardUpdates.every((u) => u.id === 'h1'));
});

test('checkWinner ignores bots even if a bot hits the win target', () => {
  const t = E.newTable({ winTarget: 5000 });
  E.addPlayer(t, { id: 'h1', name: 'Alice' });
  B.syncTableBots(t);
  t.players.bot_vic.bankroll = 99999;
  assert.equal(E.checkWinner(t), null);

  t.players.h1.bankroll = 5500;
  const w = E.checkWinner(t);
  assert.ok(w);
  assert.equal(w.id, 'h1');
});
