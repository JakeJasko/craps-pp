import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';

const table = (...ids) => {
  const t = E.newTable();
  for (const id of ids) E.addPlayer(t, { id, name: id }, 0);
  return t;
};
const roll = (t, total, hard = false) => {
  const d1 = hard ? total / 2 : Math.max(1, total - 6);
  return E.resolveRoll(t, d1, total - d1, 1);
};
const bank = (t, id = 'a') => t.players[id].bankroll;

test('pass line: natural wins even money, craps loses', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'pass', 10);
  roll(t, 7);
  assert.equal(bank(t), 1010);
  E.placeBet(t, 'a', 'pass', 10);
  roll(t, 3);
  assert.equal(bank(t), 1000);
  assert.equal(t.phase, 'comeout');
});

test('pass line with point made pays odds at true odds', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'pass', 10);
  roll(t, 6);
  assert.equal(t.point, 6);
  E.placeBet(t, 'a', 'passOdds', 50); // 5x max on 6
  assert.throws(() => E.placeBet(t, 'a', 'passOdds', 5), /Max odds/);
  roll(t, 6);
  // +10 flat, +60 odds (6:5)
  assert.equal(bank(t), 1070);
  assert.equal(t.phase, 'comeout');
});

test('seven out loses pass + odds, pays dont pass + lay odds, passes dice', () => {
  const t = table('a', 'b');
  E.placeBet(t, 'a', 'pass', 10);
  E.placeBet(t, 'b', 'dp', 10);
  roll(t, 4);
  E.placeBet(t, 'a', 'passOdds', 30);
  E.placeBet(t, 'b', 'dpOdds', 60);
  assert.equal(t.shooter, 'a');
  const r = roll(t, 7);
  assert.equal(bank(t, 'a'), 960);
  assert.equal(bank(t, 'b'), 1040); // +10 flat, +30 lay (1:2 on 4)
  assert.equal(t.shooter, 'b');
  assert.equal(r.event, 'Seven out');
});

test("don't pass bar 12 pushes", () => {
  const t = table('a');
  E.placeBet(t, 'a', 'dp', 25);
  roll(t, 12);
  assert.equal(bank(t), 1000);
  assert.deepEqual(t.players.a.bets, {});
});

test('line bets only on come-out, come only with a point', () => {
  const t = table('a');
  assert.throws(() => E.placeBet(t, 'a', 'come', 5), /need a point/);
  roll(t, 5);
  assert.throws(() => E.placeBet(t, 'a', 'pass', 5), /come-out/);
  assert.throws(() => E.placeBet(t, 'a', 'passOdds', 5), /Need a Pass/);
});

test('come bet travels, then wins with odds', () => {
  const t = table('a');
  roll(t, 4); // point 4
  E.placeBet(t, 'a', 'come', 10);
  roll(t, 9);
  assert.equal(t.players.a.bets.come9, 10);
  assert.equal(E.canRemove(t, 'come9'), false);
  E.placeBet(t, 'a', 'comeOdds9', 40);
  assert.throws(() => E.placeBet(t, 'a', 'comeOdds9', 2), /Max odds/);
  roll(t, 9);
  // +10 flat, +60 odds (3:2 on 40)
  assert.equal(bank(t), 1070);
});

test('come odds are off on the come-out roll', () => {
  const t = table('a');
  roll(t, 4);
  E.placeBet(t, 'a', 'come', 10);
  roll(t, 8);
  E.placeBet(t, 'a', 'comeOdds8', 10);
  roll(t, 4); // point made -> come-out
  roll(t, 7); // come-out 7: come8 flat loses, odds returned
  assert.equal(bank(t), 990);
});

test("don't come: bar 12, travels, wins on 7 with lay odds", () => {
  const t = table('a');
  roll(t, 6);
  E.placeBet(t, 'a', 'dc', 10);
  roll(t, 12);
  assert.equal(bank(t), 1000);
  E.placeBet(t, 'a', 'dc', 10);
  roll(t, 10);
  assert.equal(t.players.a.bets.dc10, 10);
  E.placeBet(t, 'a', 'dcOdds10', 60);
  roll(t, 7);
  assert.equal(bank(t), 1040); // +10 flat, +30 lay
});

test('place bets: pay, stay up, off on come-out, lose on 7', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'place6', 12);
  roll(t, 6); // come-out: place off, establishes point
  assert.equal(bank(t), 988);
  roll(t, 8);
  roll(t, 6); // point made, place6 pays 14 and stays
  assert.equal(bank(t), 1002);
  assert.equal(t.players.a.bets.place6, 12);
  roll(t, 5);
  E.placeBet(t, 'a', 'place9', 5);
  roll(t, 9); // 7:5 -> floor(7) = 7
  assert.equal(bank(t), 1002 - 5 + 7);
  roll(t, 7);
  assert.deepEqual(t.players.a.bets, {});
  assert.equal(bank(t), 1004);
});

test('field: 2 pays double, 12 triple, 5 loses', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'field', 10);
  roll(t, 2);
  assert.equal(bank(t), 1020);
  E.placeBet(t, 'a', 'field', 10);
  roll(t, 12);
  assert.equal(bank(t), 1050);
  E.placeBet(t, 'a', 'field', 10);
  roll(t, 4); // establishes point too
  assert.equal(bank(t), 1060);
  E.placeBet(t, 'a', 'field', 10);
  roll(t, 5);
  assert.equal(bank(t), 1050);
});

test('removing bets: contract bets stay, dont pass takes odds with it', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'pass', 10);
  E.removeBet(t, 'a', 'pass');
  assert.equal(bank(t), 1000);
  E.placeBet(t, 'a', 'pass', 10);
  E.placeBet(t, 'a', 'dp', 10);
  roll(t, 8);
  assert.throws(() => E.removeBet(t, 'a', 'pass'), /can't come down/);
  E.placeBet(t, 'a', 'dpOdds', 12);
  E.removeBet(t, 'a', 'dp');
  assert.deepEqual(t.players.a.bets, { pass: 10 });
  E.placeBet(t, 'a', 'place5', 5);
  E.clearBets(t, 'a');
  assert.deepEqual(t.players.a.bets, { pass: 10 });
  assert.equal(bank(t), 990);
});

test('cannot bet more than bankroll; refill only when low', () => {
  const t = table('a');
  assert.throws(() => E.placeBet(t, 'a', 'field', 1001), /Not enough/);
  assert.throws(() => E.refill(t, 'a'), /Refill/);
  E.placeBet(t, 'a', 'field', 950);
  roll(t, 5);
  E.refill(t, 'a');
  assert.equal(bank(t), 1000);
});

test('shooter skips disconnected players', () => {
  const t = table('a', 'b', 'c');
  E.setConnected(t, 'b', false);
  roll(t, 4);
  roll(t, 7);
  assert.equal(t.shooter, 'c');
  E.setConnected(t, 'c', false);
  assert.equal(t.shooter, 'a');
});

test('results report net per player', () => {
  const t = table('a', 'b');
  E.placeBet(t, 'a', 'pass', 10);
  E.placeBet(t, 'a', 'field', 5);
  E.placeBet(t, 'b', 'dp', 10);
  const r = roll(t, 11);
  assert.equal(r.results.a.net, 15);
  assert.equal(r.results.b.net, -10);
});

test('hardways: win hard, lose easy or on 7, off on come-out', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'hard6', 10);
  E.placeBet(t, 'a', 'hard8', 10);
  E.resolveRoll(t, 3, 4, 1); // come-out 7: hardways off
  assert.equal(bank(t), 980);
  E.resolveRoll(t, 2, 2, 1); // point 4
  E.resolveRoll(t, 3, 3, 1); // hard 6 pays 9:1, stays up
  assert.equal(bank(t), 1070);
  assert.equal(t.players.a.bets.hard6, 10);
  E.resolveRoll(t, 5, 3, 1); // easy 8 loses hard8
  assert.equal(t.players.a.bets.hard8, undefined);
  E.placeBet(t, 'a', 'hard10', 10);
  E.resolveRoll(t, 5, 5, 1); // hard 10 pays 7:1
  assert.equal(bank(t), 1060 + 70);
  E.resolveRoll(t, 1, 6, 1); // seven out: hard6 + hard10 lose
  assert.deepEqual(t.players.a.bets, {});
  assert.throws(() => E.placeBet(t, 'a', 'hard5', 5), /Bad hardway/);
});

test('center bets pay their odds and come down after one roll', () => {
  const cases = [
    ['any7', 3, 4, 40], ['any7', 3, 3, -10], ['anyCraps', 1, 2, 70], ['anyCraps', 3, 4, -10],
    ['prop2', 1, 1, 300], ['prop3', 1, 2, 150], ['prop11', 5, 6, 150], ['prop12', 6, 6, 300], ['prop12', 5, 6, -10],
    ['horn', 1, 1, 67], ['horn', 5, 6, 30], ['horn', 3, 4, -10],
    ['ce', 1, 2, 30], ['ce', 5, 6, 70], ['ce', 2, 3, -10],
  ];
  for (const [key, d1, d2, net] of cases) {
    const t = table('a');
    E.placeBet(t, 'a', key, 10);
    const r = E.resolveRoll(t, d1, d2, 1);
    assert.equal(r.results.a.net, net, `${key} on ${d1}+${d2}`);
    assert.equal(bank(t), 1000 + net, `${key} bankroll`);
    assert.deepEqual(t.players.a.bets, {});
  }
});

test('winning lines report stay: true only for bets that stay up', () => {
  const t = table('a');
  E.placeBet(t, 'a', 'pass', 10);
  E.placeBet(t, 'a', 'field', 10);
  const comeOut = E.resolveRoll(t, 4, 5, 1); // 9: field wins & comes down, point 9
  const fieldLine = comeOut.results.a.lines.find((l) => l.key === 'field');
  assert.equal(fieldLine.outcome, 'win');
  assert.equal(fieldLine.stay, undefined);

  E.placeBet(t, 'a', 'place6', 12);
  E.placeBet(t, 'a', 'hard8', 10);
  const r6 = E.resolveRoll(t, 2, 4, 2); // place 6 wins & stays up
  const p6Line = r6.results.a.lines.find((l) => l.key === 'place6');
  assert.equal(p6Line.stay, true);

  const r8 = E.resolveRoll(t, 4, 4, 3); // hard 8 wins & stays up
  const h8Line = r8.results.a.lines.find((l) => l.key === 'hard8');
  assert.equal(h8Line.stay, true);

  const r9 = E.resolveRoll(t, 4, 5, 4); // pass wins & comes down
  const passLine = r9.results.a.lines.find((l) => l.key === 'pass');
  assert.equal(passLine.stay, undefined);
});
