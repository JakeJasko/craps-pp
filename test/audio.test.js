import test from 'node:test';
import assert from 'node:assert/strict';

import { AudioEngine } from '../client/audio.js';
import { ProceduralMusicEngine } from '../client/music.js';
import { CasinoAmbienceEngine } from '../client/ambience.js';

function createMockAudioParam(initialValue = 0) {
  let val = initialValue;
  const events = [];
  const check = (v, t, method) => {
    assert.ok(Number.isFinite(v), `${method} value must be finite, got ${v}`);
    assert.ok(Number.isFinite(t), `${method} time must be finite, got ${t}`);
  };
  return {
    get value() {
      return val;
    },
    set value(v) {
      assert.ok(Number.isFinite(v), `AudioParam value must be finite, got ${v}`);
      val = v;
    },
    events,
    setValueAtTime(v, t) {
      check(v, t, 'setValueAtTime');
      val = v;
      events.push(['set', v, t]);
    },
    linearRampToValueAtTime(v, t) {
      check(v, t, 'linearRampToValueAtTime');
      val = v;
      events.push(['lin', v, t]);
    },
    exponentialRampToValueAtTime(v, t) {
      check(v, t, 'exponentialRampToValueAtTime');
      assert.ok(v > 0, `exponentialRampToValueAtTime value must be > 0, got ${v}`);
      val = v;
      events.push(['exp', v, t]);
    },
    setTargetAtTime(v, t, tc) {
      check(v, t, 'setTargetAtTime');
      assert.ok(Number.isFinite(tc) && tc >= 0, `setTargetAtTime timeConstant invalid: ${tc}`);
      val = v;
      events.push(['tgt', v, t, tc]);
    },
    cancelScheduledValues(t) {
      assert.ok(Number.isFinite(t), `cancelScheduledValues time must be finite, got ${t}`);
      events.push(['cancel', t]);
    },
  };
}

function createMockNode(extra = {}) {
  return {
    connected: [],
    connect(dest) {
      this.connected.push(dest);
      return dest;
    },
    disconnect() {
      this.connected.length = 0;
    },
    ...extra,
  };
}

function createMockAudioContext() {
  const created = {
    oscillators: [],
    sources: [],
    filters: [],
    gains: [],
    panners: [],
    delays: [],
    compressors: [],
    resumed: 0,
    suspended: 0,
  };

  const ctx = {
    sampleRate: 44100,
    currentTime: 1.0,
    state: 'running',
    destination: createMockNode({ kind: 'destination' }),
    created,
    createGain() {
      const n = createMockNode({ gain: createMockAudioParam(1) });
      created.gains.push(n);
      return n;
    },
    createOscillator() {
      const n = createMockNode({
        type: 'sine',
        frequency: createMockAudioParam(440),
        startedAt: null,
        stoppedAt: null,
        onended: null,
        start(t = ctx.currentTime) {
          assert.ok(Number.isFinite(t), `osc.start time invalid: ${t}`);
          n.startedAt = t;
        },
        stop(t = ctx.currentTime) {
          assert.ok(Number.isFinite(t), `osc.stop time invalid: ${t}`);
          n.stoppedAt = t;
          if (typeof n.onended === 'function') n.onended();
        },
      });
      created.oscillators.push(n);
      return n;
    },
    createBiquadFilter() {
      const n = createMockNode({
        type: 'lowpass',
        frequency: createMockAudioParam(1000),
        Q: createMockAudioParam(1),
      });
      created.filters.push(n);
      return n;
    },
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        numberOfChannels: channels,
        length,
        sampleRate,
        getChannelData(ch) {
          return data[ch];
        },
      };
    },
    createBufferSource() {
      const n = createMockNode({
        buffer: null,
        loop: false,
        startedAt: null,
        stoppedAt: null,
        onended: null,
        start(t = ctx.currentTime) {
          assert.ok(Number.isFinite(t), `src.start time invalid: ${t}`);
          n.startedAt = t;
        },
        stop(t = ctx.currentTime) {
          assert.ok(Number.isFinite(t), `src.stop time invalid: ${t}`);
          n.stoppedAt = t;
          if (typeof n.onended === 'function') n.onended();
        },
      });
      created.sources.push(n);
      return n;
    },
    createDynamicsCompressor() {
      const n = createMockNode({
        threshold: createMockAudioParam(-24),
        knee: createMockAudioParam(30),
        ratio: createMockAudioParam(12),
        attack: createMockAudioParam(0.003),
        release: createMockAudioParam(0.25),
      });
      created.compressors.push(n);
      return n;
    },
    createStereoPanner() {
      const n = createMockNode({ pan: createMockAudioParam(0) });
      created.panners.push(n);
      return n;
    },
    createDelay() {
      const n = createMockNode({ delayTime: createMockAudioParam(0) });
      created.delays.push(n);
      return n;
    },
    resume() {
      ctx.state = 'running';
      created.resumed++;
      return Promise.resolve();
    },
    suspend() {
      ctx.state = 'suspended';
      created.suspended++;
      return Promise.resolve();
    },
  };

  return ctx;
}

function createMockLocalStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    _map: map,
  };
}

function withAudioGlobals(storage, fn) {
  const prevStorage = globalThis.localStorage;
  const prevAC = globalThis.AudioContext;
  const instances = [];

  class FakeAudioContext {
    constructor() {
      const ctx = createMockAudioContext();
      instances.push(ctx);
      return ctx;
    }
  }

  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'AudioContext', { value: FakeAudioContext, configurable: true, writable: true });

  try {
    return fn(instances);
  } finally {
    Object.defineProperty(globalThis, 'localStorage', { value: prevStorage, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'AudioContext', { value: prevAC, configurable: true, writable: true });
  }
}

test('AudioEngine persists mix settings, clamps volumes, and toggles mute', () => {
  const ls = createMockLocalStorage({
    crapsMuted: '1',
    crapsAudioMix: JSON.stringify({ music: 1.8, ambience: -0.4, sfx: 0.62 }),
  });

  withAudioGlobals(ls, (instances) => {
    const engine = new AudioEngine();
    assert.equal(engine.muted, true);
    assert.deepEqual(
      { music: engine.mix.music, ambience: engine.mix.ambience, sfx: engine.mix.sfx },
      { music: 1, ambience: 0, sfx: 0.62 },
    );

    engine.unlock();
    assert.equal(instances.length, 1);
    assert.equal(engine.master.gain.value, 0);
    assert.equal(engine.musicBus.gain.value, 1);
    assert.equal(engine.ambienceBus.gain.value, 0);
    assert.equal(engine.sfxBus.gain.value, 0.62);

    // Master mute toggle persists and updates master gain
    assert.equal(engine.toggleMute(), false);
    assert.equal(ls.getItem('crapsMuted'), '0');
    assert.ok(engine.master.gain.value > 0);

    // Channel volume clamping + persistence
    engine.setChannelVolume('music', 0.33);
    engine.setChannelVolume('ambience', 99);
    engine.setChannelVolume('sfx', -5);
    assert.equal(engine.mix.music, 0.33);
    assert.equal(engine.mix.ambience, 1);
    assert.equal(engine.mix.sfx, 0);

    const saved = JSON.parse(ls.getItem('crapsAudioMix'));
    assert.deepEqual(saved, { music: 0.33, ambience: 1, sfx: 0 });
  });
});

test('AudioEngine handles table lifecycle safely before/after unlock with clean stop', () => {
  const ls = createMockLocalStorage();

  withAudioGlobals(ls, () => {
    const engine = new AudioEngine();
    assert.equal(engine.mix.music, 0.2);
    // Calling setTableActive before unlock should be a safe no-op
    engine.setTableActive(true);
    assert.equal(engine.ctx, null);
    assert.equal(engine.tableActive, true);

    // Unlock auto-starts music and ambience because tableActive is true
    engine.unlock();
    assert.equal(engine.musicEngine.running, true);
    assert.equal(engine.ambienceEngine.running, true);
    assert.ok(engine.musicEngine.timer !== null);
    assert.ok(engine.ambienceEngine.timers.size > 0);

    // Leaving table cleanly stops engines and clears all timers
    engine.setTableActive(false);
    assert.equal(engine.musicEngine.running, false);
    assert.equal(engine.ambienceEngine.running, false);
    assert.equal(engine.musicEngine.timer, null);
    assert.equal(engine.ambienceEngine.timers.size, 0);
    assert.equal(engine.duckRestoreTimer, null);
  });
});

test('AudioEngine setGameState transitions across lounge, tension, disaster, and arcade', () => {
  const ls = createMockLocalStorage();

  withAudioGlobals(ls, () => {
    const engine = new AudioEngine();
    engine.unlock();

    const labels = [];
    engine.onStateChange = (s) => labels.push(s.modeLabel);

    engine.setGameState({ phase: 'comeout', minigame: null, disaster: false, acid: false });
    assert.equal(engine.getSettings().mode, 'lounge');
    assert.equal(engine.getSettings().modeLabel, 'Lounge Jazz');

    engine.setGameState({ phase: 'point' });
    assert.equal(engine.getSettings().mode, 'tension');
    assert.equal(engine.getSettings().modeLabel, 'Point Tension');

    engine.setGameState({ disaster: true });
    assert.equal(engine.getSettings().mode, 'disaster');
    assert.equal(engine.getSettings().modeLabel, 'Disaster Warp');

    engine.setGameState({ disaster: false, minigame: { phase: 'playing', type: 'bowling' } });
    assert.equal(engine.getSettings().mode, 'arcade');
    assert.equal(engine.getSettings().modeLabel, 'Acid Arcade');
    assert.equal(engine.ambienceEngine.inMinigame, true);

    engine.setGameState({ minigame: null, phase: 'comeout' });
    assert.equal(engine.getSettings().mode, 'lounge');
    assert.equal(engine.ambienceEngine.inMinigame, false);
    assert.ok(labels.includes('Point Tension'));
    assert.ok(labels.includes('Disaster Warp'));
    assert.ok(labels.includes('Acid Arcade'));
  });
});

test('ProceduralMusicEngine schedules lounge, tension, disaster, and arcade steps cleanly', () => {
  const ctx = createMockAudioContext();
  const out = ctx.createGain();
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const music = new ProceduralMusicEngine(ctx, out, noiseBuf);

  // Lounge & tension: schedule 2 full bars (16 eighth-note steps)
  for (const mode of ['lounge', 'tension', 'disaster']) {
    music.setMode(mode);
    let t = ctx.currentTime;
    for (let s = 0; s < 16; s++) {
      const dur = music.scheduleStep(t, s);
      assert.ok(Number.isFinite(dur) && dur > 0.05 && dur < 1.0, `${mode} step dur invalid: ${dur}`);
      t += dur;
    }
  }

  // Arcade mode across every minigame flavor
  for (const mg of ['brawl', 'bowling', 'mitosis', 'launch', 'hotpotato']) {
    music.setMode('arcade', mg);
    let t = ctx.currentTime;
    for (let s = 0; s < 32; s++) {
      const dur = music.scheduleStep(t, s);
      assert.ok(Number.isFinite(dur) && dur > 0.04 && dur < 0.3, `arcade ${mg} step dur invalid: ${dur}`);
      t += dur;
    }
  }

  assert.ok(ctx.created.oscillators.length > 50);
  assert.ok(ctx.created.sources.length > 20);
  music.stop();
});

test('CasinoAmbienceEngine triggers slots, details, PA, crowd cheers and groans cleanly', () => {
  const ctx = createMockAudioContext();
  const out = ctx.createGain();
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const ducks = [];
  const amb = new CasinoAmbienceEngine(ctx, out, noiseBuf, {
    onDuck: (...args) => ducks.push(args),
  });

  amb.playSlotSpin(0.5);
  amb.playSlotWinChime(-0.4);
  amb.playSlotJackpot(0.7);
  amb.playGlassClink(-0.2);
  amb.playChipRiffle(0.3);
  amb.playPAAnnouncement();
  amb.crowdCheer(1.25);
  amb.crowdGroan(1.1);

  assert.equal(ducks.length, 1);
  assert.ok(ctx.created.oscillators.length > 15);
  assert.ok(ctx.created.sources.length > 20);
  assert.ok(ctx.created.panners.length > 10);
  assert.ok(ctx.created.delays.length >= 1);

  // Start and stop cleanly with zero lingering timers
  amb.start();
  assert.ok(amb.timers.size > 0);
  amb.stop();
  assert.equal(amb.timers.size, 0);
  assert.equal(amb.running, false);
});

test('AudioEngine ducking lowers music/ambience duck gains and clears timer on table exit', () => {
  const ls = createMockLocalStorage();

  withAudioGlobals(ls, () => {
    const engine = new AudioEngine();
    engine.unlock();
    engine.setTableActive(true);
    engine.duck(0.35, 0.8, 0.4);

    assert.ok(engine.musicDuck.gain.events.some(([kind, val]) => kind === 'lin' && val === 0.35));
    assert.ok(engine.ambienceDuck.gain.events.some(([kind, val]) => kind === 'lin' && Math.abs(val - 0.6) < 0.001));
    assert.ok(engine.duckRestoreTimer !== null);

    // Cleanly exits without open handles
    engine.setTableActive(false);
    assert.equal(engine.duckRestoreTimer, null);
  });
});
