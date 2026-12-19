import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMOTE_LIST,
  EMOTE_MAP,
  EMOTE_COOLDOWN_MS,
  SERVER_EMOTE_COOLDOWN_MS,
  isValidEmote,
  pickEmoteLine,
  pickReactionLine,
  hashString,
  getGremlinTraits,
  computeSeatLayout,
  createMockCrowdPlayers,
} from '../src/emotes.js';

test('emote catalog defines all 6 logical emotes with unique hotkeys', () => {
  assert.equal(EMOTE_LIST.length, 6);
  const expected = ['hype', 'pray', 'rage', 'laugh', 'sweat', 'cry'];
  assert.deepEqual(EMOTE_LIST.map((e) => e.id), expected);
  assert.equal(new Set(EMOTE_LIST.map((e) => e.hotkey)).size, 6);
  assert.ok(SERVER_EMOTE_COOLDOWN_MS <= EMOTE_COOLDOWN_MS);
  for (const id of expected) {
    assert.equal(isValidEmote(id), true);
    assert.ok(EMOTE_MAP[id].lines.length >= 2);
    assert.ok(pickEmoteLine(id, 0).length > 0);
    assert.ok(pickEmoteLine(id, 99).length > 0);
  }
  assert.equal(isValidEmote('invalid'), false);
  assert.equal(isValidEmote('__proto__'), false);
  assert.equal(isValidEmote(null), false);
});

test('pickReactionLine handles every reaction event kind cleanly', () => {
  for (const kind of ['win', 'big_win', 'lose', 'seven_out', 'bailout', 'disaster']) {
    const line = pickReactionLine(kind, 3);
    assert.equal(typeof line, 'string');
    assert.ok(line.length > 0);
  }
  assert.equal(pickReactionLine('unknown', 0), '');
});

test('hashString and getGremlinTraits are deterministic and bounded', () => {
  assert.equal(hashString('player-1'), hashString('player-1'));
  assert.notEqual(hashString('player-1'), hashString('player-2'));

  const a = getGremlinTraits('p1', 'Alice');
  const b = getGremlinTraits('p1', 'Alice');
  assert.deepEqual(a, b);

  const hats = new Set(['visor', 'cowboy', 'clown_wig', 'fedora', 'crown_mini', 'propeller']);
  const eyes = new Set(['none', 'giant_shades', 'monocle', 'star_shades']);
  const mouths = new Set(['none', 'cigar', 'toothpick', 'mustache']);
  const shapes = new Set(['round', 'pear', 'bean']);

  for (let i = 0; i < 40; i++) {
    const t = getGremlinTraits(`id_${i}`, `Player ${i}`);
    assert.ok(hats.has(t.hat), `unexpected hat: ${t.hat}`);
    assert.ok(eyes.has(t.eyewear), `unexpected eyewear: ${t.eyewear}`);
    assert.ok(mouths.has(t.mouthProp), `unexpected mouthProp: ${t.mouthProp}`);
    assert.ok(shapes.has(t.headShape), `unexpected headShape: ${t.headShape}`);
    assert.equal(typeof t.bling, 'boolean');
    assert.equal(typeof t.skinTone, 'number');
    assert.ok(t.voicePitch >= 0.65 && t.voicePitch <= 1.85);
    assert.ok(t.voiceRate >= 0.98 && t.voiceRate <= 1.36);
  }
});

test('computeSeatLayout places 1..12 players outside felt with no overlapping seats', () => {
  assert.deepEqual(computeSeatLayout([]), []);

  for (const count of [1, 2, 3, 4, 5, 7, 9, 12]) {
    const ids = Array.from({ length: count }, (_, i) => `p${i}`);
    const seats = computeSeatLayout(ids);
    assert.equal(seats.length, count);

    for (const s of seats) {
      // Must stay outside the 14x7 felt area (x in [-7, 7], z in [-3.5, 3.5])
      const outside = Math.abs(s.x) > 7.5 || s.z < -4.0;
      assert.ok(outside, `seat for ${s.id} at (${s.x}, ${s.z}) overlaps table`);
      assert.equal(typeof s.rotY, 'number');
      assert.ok(Math.hypot(s.railDirX, s.railDirZ) > 0.9);
    }

    for (let i = 0; i < seats.length; i++) {
      for (let j = i + 1; j < seats.length; j++) {
        const d = Math.hypot(seats[i].x - seats[j].x, seats[i].z - seats[j].z);
        assert.ok(d >= 1.2, `seats ${i} and ${j} too close (${d}) for count=${count}`);
      }
    }
  }
});

test('createMockCrowdPlayers returns 4 distinct bots including a broke bot', () => {
  const bots = createMockCrowdPlayers();
  assert.equal(bots.length, 4);
  assert.equal(new Set(bots.map((b) => b.id)).size, 4);
  assert.ok(bots.every((b) => b.connected && b.isMockBot));
  assert.ok(bots.some((b) => b.bankroll < 100), 'expected at least one broke bot for paper-bag preview');
});
