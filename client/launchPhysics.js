// Pure physics and layout constants for the Acid Chip Launch minigame.
// Kept free of THREE/DOM imports so Node unit tests can exercise trajectories directly.

export const LAUNCH_START = { x: 0, y: 0.75, z: 2.8 };
export const LAUNCH_GRAVITY = 11.5;
export const LAUNCH_GROUND_Y = 0.35;
export const LAUNCH_PIN_CENTER_Y = 0.55;
export const LAUNCH_PIN_HIT_RADIUS = 1.35;
export const LAUNCH_HOOP_HIT_RADIUS = 1.85;
export const LAUNCH_SHREDDER_HIT_RADIUS = 1.4;

export const LAUNCH_HOOPS = [
  { z: -4, y: 3.4, x: 0, bonus: 0.5, color: 0x00f5a0 },
  { z: -9.5, y: 4.5, x: -1.6, bonus: 0.5, color: 0xffea00 },
  { z: -15, y: 3.8, x: 1.4, bonus: 1, color: 0xff2f7a },
];

// Additive hoop multiplier keeps a perfect 3-shot run (~450–500 pts) in line with other minigames.
export const LAUNCH_HOOP_POINTS = 15;
export const LAUNCH_PIN_POINTS = 5;
export const LAUNCH_DISTANCE_POINTS = 1; // per unit of |z|
export const LAUNCH_SHREDDER_PENALTY = 25;
export const LAUNCH_MAX_MULT = 1 + LAUNCH_HOOPS.reduce((s, h) => s + h.bonus, 0);

export function launchPinScore(mult) {
  return Math.round(LAUNCH_PIN_POINTS * mult);
}

export function launchDistanceScore(z, mult) {
  return Math.max(5, Math.round(Math.abs(z) * LAUNCH_DISTANCE_POINTS * mult));
}

export const LAUNCH_PIN_COORDS = (() => {
  const coords = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col <= row; col++) {
      coords.push({
        x: (col - row / 2) * 0.9,
        z: -18 - row * 0.85,
        row,
      });
    }
  }
  return coords;
})();

export function computeLaunchVelocity(meter) {
  const m = Math.max(0, Math.min(1, Number(meter) || 0));
  const sz = 7.6 + m * 6.4;
  const vy = sz * 0.7;
  return { x: 0, y: vy, z: -sz };
}

export function stepLaunchMotion(pos, vel, state, input, dt) {
  const ix = input?.x || 0;
  const iz = input?.z || 0;
  let justLanded = false;

  if (!state.grounded) {
    // Responsive damped lateral air-steer
    const targetVx = ix * 8.5;
    vel.x += (targetVx - vel.x) * Math.min(1, 9 * dt);

    // Subtle W/S mid-air pitch: S/Down (iz > 0) dives, W/Up (iz < 0) glides
    const pitchAccel = iz > 0 ? -5.5 * iz : -3.2 * iz;
    vel.y += (-LAUNCH_GRAVITY + pitchAccel) * dt;

    pos.x = Math.max(-4.5, Math.min(4.5, pos.x + vel.x * dt));
    pos.y += vel.y * dt;
    pos.z += vel.z * dt;

    if (pos.y <= LAUNCH_GROUND_Y) {
      pos.y = LAUNCH_GROUND_Y;
      vel.y = 0;
      state.grounded = true;
      justLanded = true;
    }
  } else {
    // Short bowling skid so touchdowns in front of or inside the pin rack plow through pins
    state.skidTime += dt;
    const targetVx = ix * 4.5;
    vel.x += (targetVx - vel.x) * Math.min(1, 6 * dt);
    vel.z *= Math.pow(0.035, dt);
    pos.x = Math.max(-4.5, Math.min(4.5, pos.x + vel.x * dt));
    pos.z += vel.z * dt;
  }

  const finished =
    (state.grounded && (Math.abs(vel.z) < 2.2 || state.skidTime >= 0.55)) || pos.z < -25;

  return { justLanded, finished };
}
