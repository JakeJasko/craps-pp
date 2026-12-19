import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LAUNCH_START,
  LAUNCH_HOOPS,
  LAUNCH_PIN_COORDS,
  LAUNCH_PIN_CENTER_Y,
  LAUNCH_PIN_HIT_RADIUS,
  LAUNCH_HOOP_HIT_RADIUS,
  LAUNCH_HOOP_POINTS,
  LAUNCH_MAX_MULT,
  launchPinScore,
  launchDistanceScore,
  computeLaunchVelocity,
  stepLaunchMotion,
} from '../client/launchPhysics.js';

function simulateShot(meter, { inputZ = 0, steerToTargets = false, pinsAlive = null } = {}) {
  const pos = { ...LAUNCH_START };
  const vel = computeLaunchVelocity(meter);
  const state = { grounded: false, skidTime: 0 };
  const dt = 1 / 60;
  const hoopHits = LAUNCH_HOOPS.map(() => false);
  const pinHits = new Set();
  const activePins = pinsAlive || LAUNCH_PIN_COORDS.map(() => true);
  let mult = 1;
  let score = 0;
  let t = 0;

  while (t < 5) {
    t += dt;
    let ix = 0;
    if (steerToTargets) {
      if (pos.z > -4) ix = Math.sign(0 - pos.x);
      else if (pos.z > -9.5) ix = Math.abs(-1.6 - pos.x) > 0.15 ? Math.sign(-1.6 - pos.x) : 0;
      else if (pos.z > -15) ix = Math.abs(1.4 - pos.x) > 0.15 ? Math.sign(1.4 - pos.x) : 0;
      else ix = Math.abs(0 - pos.x) > 0.15 ? Math.sign(0 - pos.x) : 0;
    }

    const { finished } = stepLaunchMotion(pos, vel, state, { x: ix, z: inputZ }, dt);

    LAUNCH_HOOPS.forEach((h, i) => {
      if (
        !hoopHits[i] &&
        Math.hypot(pos.x - h.x, pos.y - h.y, pos.z - h.z) < LAUNCH_HOOP_HIT_RADIUS
      ) {
        hoopHits[i] = true;
        mult = +(mult + h.bonus).toFixed(2);
        score += LAUNCH_HOOP_POINTS;
      }
    });

    LAUNCH_PIN_COORDS.forEach((p, i) => {
      if (
        activePins[i] &&
        !pinHits.has(i) &&
        Math.hypot(pos.x - p.x, pos.y - LAUNCH_PIN_CENTER_Y, pos.z - p.z) < LAUNCH_PIN_HIT_RADIUS
      ) {
        pinHits.add(i);
        activePins[i] = false;
        score += launchPinScore(mult);
      }
    });

    if (finished) {
      score += launchDistanceScore(pos.z, mult);
      break;
    }
  }

  return {
    t,
    pos,
    hoopsHit: hoopHits.filter(Boolean).length,
    hoopHits,
    pinsHit: pinHits.size,
    grounded: state.grounded,
    mult,
    score,
  };
}

test('lowest power shot lands well short of the pins', () => {
  const res = simulateShot(0);
  assert.equal(res.grounded, true);
  assert.ok(res.pos.z > -10, `expected z > -10, got ${res.pos.z}`);
  assert.equal(res.pinsHit, 0);
  assert.ok(res.t < 2.5, `expected shot duration < 2.5s, got ${res.t}`);
});

test('mid power lands short with neutral pitch, W glide reaches pins', () => {
  const neutral = simulateShot(0.5);
  const glide = simulateShot(0.5, { inputZ: -1 });
  assert.equal(neutral.pinsHit, 0);
  assert.ok(glide.pos.z < neutral.pos.z - 4, `expected W glide to extend distance (${glide.pos.z} vs ${neutral.pos.z})`);
  assert.ok(glide.pinsHit >= 1, `expected W glide from 0.5 power to reach pins, got ${glide.pinsHit}`);
});

test('sweet-spot shots smash pins straight and thread all hoops when steered', () => {
  for (const m of [0.8, 0.85]) {
    const straight = simulateShot(m);
    assert.ok(
      straight.pinsHit >= 6,
      `meter=${m} straight should hit >= 6 pins, got ${straight.pinsHit}`,
    );
    assert.ok(straight.t < 2.5, `meter=${m} straight duration ${straight.t}s >= 2.5s`);

    const steered = simulateShot(m, { steerToTargets: true });
    assert.equal(steered.hoopsHit, 3, `meter=${m} steered should hit all 3 hoops, got ${steered.hoopHits}`);
    assert.ok(
      steered.pinsHit >= 7,
      `meter=${m} steered should hit >= 7 pins, got ${steered.pinsHit}`,
    );
    assert.ok(steered.t < 2.5, `meter=${m} steered duration ${steered.t}s >= 2.5s`);
  }
});

test('full power stays playable and S dive lands much earlier', () => {
  const full = simulateShot(1.0);
  const dive = simulateShot(1.0, { inputZ: 1 });
  assert.equal(full.grounded, true);
  assert.ok(full.pos.z >= -25, `full power should end before z=-25 cutoff, got ${full.pos.z}`);
  assert.ok(full.pinsHit >= 6, `full power should still smash pins, got ${full.pinsHit}`);
  assert.ok(full.t < 2.5, `full power duration ${full.t}s >= 2.5s`);
  assert.ok(dive.pos.z > full.pos.z + 5, `S dive should land significantly earlier (${dive.pos.z} vs ${full.pos.z})`);
});

test('perfect 3-shot run scores in line with other minigames', () => {
  assert.equal(LAUNCH_MAX_MULT, 3);
  let bestSteered = 0;

  for (const m of [0.8, 0.85, 1.0]) {
    for (const steerToTargets of [false, true]) {
      let pinsAlive = LAUNCH_PIN_COORDS.map(() => true);
      let total = 0;
      for (let shot = 0; shot < 3; shot++) {
        if (pinsAlive.every((alive) => !alive)) {
          pinsAlive = LAUNCH_PIN_COORDS.map(() => true);
        }
        const res = simulateShot(m, { steerToTargets, pinsAlive });
        total += res.score;
      }
      assert.ok(
        total <= 600,
        `meter=${m} steer=${steerToTargets} total ${total} should be <= 600`,
      );
      if (steerToTargets && total > bestSteered) bestSteered = total;
    }
  }

  assert.ok(bestSteered >= 300, `best steered 3-shot total ${bestSteered} should be >= 300`);
});
