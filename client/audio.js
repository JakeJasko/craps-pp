// Procedural Web Audio API cursed soundboard, adaptive background music,
// and casino floor ambience orchestrator for Craps++.
// Zero external MP3s: pure synthesized audio.

import { ProceduralMusicEngine } from './music.js';
import { CasinoAmbienceEngine } from './ambience.js';

const DEFAULT_MIX = { music: 0.2, ambience: 0.55, sfx: 0.85 };
const MASTER_GAIN = 0.78;
const MIX_STORAGE_KEY = 'crapsAudioMix';
const MUTED_STORAGE_KEY = 'crapsMuted';

function clamp01(v, fallback = 0.5) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function getStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function loadMix() {
  const ls = getStorage();
  if (!ls) return { ...DEFAULT_MIX };
  try {
    const raw = JSON.parse(ls.getItem(MIX_STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return {
        music: clamp01(raw.music, DEFAULT_MIX.music),
        ambience: clamp01(raw.ambience, DEFAULT_MIX.ambience),
        sfx: clamp01(raw.sfx, DEFAULT_MIX.sfx),
      };
    }
  } catch {
    // Ignore malformed persisted mix
  }
  return { ...DEFAULT_MIX };
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.limiter = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.ambienceBus = null;
    this.musicDuck = null;
    this.ambienceDuck = null;
    this.noiseBuffer = null;

    this.musicEngine = null;
    this.ambienceEngine = null;

    const ls = getStorage();
    this.muted = ls ? ls.getItem(MUTED_STORAGE_KEY) === '1' : false;
    this.mix = loadMix();

    this.tableActive = false;
    this.tabHidden = false;
    this.gameState = { phase: 'comeout', minigame: null, acid: false, disaster: false };
    this.musicMode = 'lounge';
    this.duckUntil = 0;
    this.duckRestoreTimer = null;
    this.onStateChange = null;
    this.lastSpeechAt = 0;
    this.cachedVoices = [];
    this.initVoices();
  }

  initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const load = () => {
      try {
        this.cachedVoices = synth.getVoices() || [];
      } catch {
        this.cachedVoices = [];
      }
    };
    load();
    try {
      synth.addEventListener?.('voiceschanged', load);
    } catch {}
  }

  stopSpeech() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }

  speakLine(text, { pitch = 1, rate = 1.12, priority = false } = {}) {
    if (this.muted || !text) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const minGap = priority ? 550 : 1350;
    if (now - this.lastSpeechAt < minGap) return;
    this.lastSpeechAt = now;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      if (!this.cachedVoices.length) {
        this.cachedVoices = synth.getVoices() || [];
      }
      const enVoice =
        this.cachedVoices.find((v) => /^en(-US|-GB)?/i.test(v.lang) && !/compact/i.test(v.name || '')) ||
        this.cachedVoices.find((v) => /^en/i.test(v.lang));
      if (enVoice) utter.voice = enVoice;
      utter.pitch = Math.max(0.5, Math.min(2.0, Number(pitch) || 1));
      utter.rate = Math.max(0.7, Math.min(1.8, Number(rate) || 1.12));
      utter.volume = 0.85;
      synth.speak(utter);
    } catch {}
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && !this.tabHidden) {
        this.ctx.resume?.().catch?.(() => {});
      }
      if (this.tableActive) {
        this._syncEnginesRunning();
      }
      return;
    }
    const win = typeof window !== 'undefined' ? window : globalThis;
    const AC = win.AudioContext || win.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    if (this.ctx.state === 'suspended' && !this.tabHidden) {
      this.ctx.resume?.().catch?.(() => {});
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : MASTER_GAIN;
    this.master.connect(this.ctx.destination);

    // Master limiter / gentle glue compressor to prevent clipping under chaos.
    if (typeof this.ctx.createDynamicsCompressor === 'function') {
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -10;
      this.limiter.knee.value = 12;
      this.limiter.ratio.value = 6;
      this.limiter.attack.value = 0.005;
      this.limiter.release.value = 0.15;
      this.limiter.connect(this.master);
    } else {
      this.limiter = this.master;
    }

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.mix.sfx;
    this.sfxBus.connect(this.limiter);

    this.musicDuck = this.ctx.createGain();
    this.musicDuck.gain.value = 1.0;
    this.musicDuck.connect(this.limiter);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = this.mix.music;
    this.musicBus.connect(this.musicDuck);

    this.ambienceDuck = this.ctx.createGain();
    this.ambienceDuck.gain.value = 1.0;
    this.ambienceDuck.connect(this.limiter);

    this.ambienceBus = this.ctx.createGain();
    this.ambienceBus.gain.value = this.mix.ambience;
    this.ambienceBus.connect(this.ambienceDuck);

    // Pre-generate white noise buffer for explosions, splats, wind, rain, slots, drums.
    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.musicEngine = new ProceduralMusicEngine(this.ctx, this.musicBus, this.noiseBuffer, {
      onModeChange: (mode) => {
        this.musicMode = mode;
        this._emitStateChange();
      },
    });
    this.ambienceEngine = new CasinoAmbienceEngine(this.ctx, this.ambienceBus, this.noiseBuffer, {
      onDuck: (targetGain, holdSec, releaseSec) => this.duck(targetGain, holdSec, releaseSec),
    });

    this._applyGameStateToEngines();
    if (this.tableActive) {
      this._syncEnginesRunning();
    }
    this._emitStateChange();
  }

  _emitStateChange() {
    this.onStateChange?.(this.getSettings());
  }

  _persistMix() {
    const ls = getStorage();
    if (!ls) return;
    try {
      ls.setItem(MIX_STORAGE_KEY, JSON.stringify(this.mix));
    } catch {
      // Ignore quota errors
    }
  }

  getSettings() {
    return {
      muted: this.muted,
      music: this.mix.music,
      ambience: this.mix.ambience,
      sfx: this.mix.sfx,
      mode: this.musicEngine ? this.musicEngine.mode : this.musicMode,
      modeLabel: this.musicEngine ? this.musicEngine.getModeLabel() : this._labelForMode(this.musicMode),
      tableActive: this.tableActive,
    };
  }

  _labelForMode(mode) {
    if (mode === 'arcade') return 'Acid Arcade';
    if (mode === 'disaster') return 'Disaster Warp';
    if (mode === 'tension') return 'Point Tension';
    return 'Lounge Jazz';
  }

  setChannelVolume(channel, value) {
    if (!(channel in this.mix)) return;
    const clamped = clamp01(value, this.mix[channel]);
    this.mix[channel] = clamped;
    this._persistMix();
    if (this.ctx) {
      const bus =
        channel === 'music' ? this.musicBus : channel === 'ambience' ? this.ambienceBus : this.sfxBus;
      if (bus) {
        bus.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.025);
      }
    }
    this._emitStateChange();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    const ls = getStorage();
    if (ls) ls.setItem(MUTED_STORAGE_KEY, this.muted ? '1' : '0');
    if (this.muted) this.stopSpeech();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : MASTER_GAIN, this.ctx.currentTime, 0.02);
    }
    this._emitStateChange();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setTableActive(active) {
    const next = Boolean(active);
    if (next === this.tableActive) return;
    this.tableActive = next;
    this._syncEnginesRunning();
    this._emitStateChange();
  }

  _syncEnginesRunning() {
    if (!this.ctx || !this.musicEngine || !this.ambienceEngine) return;
    if (this.tableActive) {
      this.musicEngine.start();
      this.ambienceEngine.start();
    } else {
      if (this.duckRestoreTimer) {
        clearTimeout(this.duckRestoreTimer);
        this.duckRestoreTimer = null;
      }
      this.duckUntil = 0;
      this.musicEngine.stop();
      this.ambienceEngine.stop();
    }
  }

  setTabHidden(hidden) {
    this.tabHidden = Boolean(hidden);
    if (!this.ctx) return;
    if (this.tabHidden) {
      this.ctx.suspend?.().catch?.(() => {});
    } else if (!this.muted) {
      this.ctx.resume?.().catch?.(() => {});
    }
  }

  setGameState({ phase, minigame, acid, disaster } = {}) {
    if (phase !== undefined) this.gameState.phase = phase;
    if (minigame !== undefined) this.gameState.minigame = minigame;
    if (acid !== undefined) this.gameState.acid = Boolean(acid);
    if (disaster !== undefined) this.gameState.disaster = Boolean(disaster);
    this._applyGameStateToEngines();
    this._emitStateChange();
  }

  _computeMode() {
    const mg = this.gameState.minigame;
    const mgPhase = mg && typeof mg === 'object' ? mg.phase : null;
    const mgActive = Boolean(
      mg && (mg === true || mgPhase === 'intro' || mgPhase === 'countdown' || mgPhase === 'playing' || mgPhase === 'morph'),
    );
    if (mgActive || this.gameState.acid) {
      return { mode: 'arcade', mgType: mg && typeof mg === 'object' ? mg.type || null : null, inMg: Boolean(mg) };
    }
    if (this.gameState.disaster) {
      return { mode: 'disaster', mgType: null, inMg: Boolean(mg) };
    }
    if (this.gameState.phase === 'point') {
      return { mode: 'tension', mgType: null, inMg: Boolean(mg) };
    }
    return { mode: 'lounge', mgType: null, inMg: Boolean(mg) };
  }

  _applyGameStateToEngines() {
    const { mode, mgType, inMg } = this._computeMode();
    this.musicMode = mode;
    if (this.musicEngine) {
      this.musicEngine.setMode(mode, mgType);
    }
    if (this.ambienceEngine) {
      this.ambienceEngine.setInMinigame(inMg);
    }
  }

  duck(targetGain = 0.35, holdSec = 0.6, releaseSec = 0.45) {
    if (!this.ctx || !this.musicDuck || !this.ambienceDuck) return;
    const now = this.ctx.currentTime;
    const tgt = Math.max(0.05, Math.min(1, Number(targetGain) || 0.35));
    const ambTgt = Math.min(1, tgt + 0.25);
    const hold = Math.max(0.05, Number(holdSec) || 0.6);
    const rel = Math.max(0.1, Number(releaseSec) || 0.45);
    const until = now + hold;
    this.duckUntil = Math.max(this.duckUntil, until);

    const mg = this.musicDuck.gain;
    const ag = this.ambienceDuck.gain;
    try {
      if (typeof mg.cancelScheduledValues === 'function') mg.cancelScheduledValues(now);
      if (typeof ag.cancelScheduledValues === 'function') ag.cancelScheduledValues(now);
      mg.setValueAtTime(Math.max(0.05, mg.value || 1), now);
      mg.linearRampToValueAtTime(tgt, now + 0.04);
      ag.setValueAtTime(Math.max(0.05, ag.value || 1), now);
      ag.linearRampToValueAtTime(ambTgt, now + 0.04);
    } catch {
      // ignore
    }

    if (this.duckRestoreTimer) clearTimeout(this.duckRestoreTimer);
    const waitMs = Math.max(40, Math.round((this.duckUntil - now) * 1000));
    this.duckRestoreTimer = setTimeout(() => {
      this.duckRestoreTimer = null;
      if (!this.ctx || !this.musicDuck || !this.ambienceDuck) return;
      const t = this.ctx.currentTime;
      try {
        this.musicDuck.gain.setTargetAtTime(1.0, t, rel * 0.35);
        this.ambienceDuck.gain.setTargetAtTime(1.0, t, rel * 0.35);
      } catch {
        // ignore
      }
    }, waitMs);
  }

  crowdCheer(intensity = 1) {
    if (!this.ready() || !this.ambienceEngine) return;
    this.ambienceEngine.crowdCheer(intensity);
  }

  crowdGroan(intensity = 1) {
    if (!this.ready() || !this.ambienceEngine) return;
    this.ambienceEngine.crowdGroan(intensity);
  }

  ready() {
    if (this.muted) return false;
    this.unlock();
    return Boolean(this.ctx && this.sfxBus);
  }

  tone(freq, dur, type = 'triangle', vol = 0.25, slideTo = null, delay = 0) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, filterFreq = 1200, filterType = 'bandpass', vol = 0.25, q = 1, delay = 0) {
    if (!this.ready() || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  chipPlace(denom = 5) {
    const base = 700 + Math.min(700, Math.log2(Math.max(5, denom)) * 90);
    this.tone(base, 0.06, 'sine', 0.2, base * 1.35);
    this.noise(0.04, 3200, 'highpass', 0.12, 2);
  }

  chipRemove() {
    this.tone(520, 0.08, 'triangle', 0.18, 280);
  }

  diceRoll() {
    if (!this.ready()) return;
    this.duck(0.6, 0.7, 0.4);
    for (let i = 0; i < 6; i++) {
      const d = i * 0.075 + Math.random() * 0.02;
      this.tone(240 + Math.random() * 340, 0.04, 'square', 0.08, 120, d);
      this.noise(0.035, 1800 + Math.random() * 1400, 'bandpass', 0.12, 2, d);
    }
  }

  diceLand() {
    this.tone(180, 0.09, 'triangle', 0.22, 65);
    this.noise(0.06, 1200, 'lowpass', 0.18, 1);
  }

  diceRumble() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    // Rising sub-bass tremble
    const sub = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoG = this.ctx.createGain();
    const g = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(52, t);
    sub.frequency.exponentialRampToValueAtTime(118, t + 1.2);
    lfo.frequency.setValueAtTime(16, t);
    lfo.frequency.linearRampToValueAtTime(34, t + 1.2);
    lfoG.gain.value = 14;
    lfo.connect(lfoG);
    lfoG.connect(sub.frequency);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, t);
    lp.frequency.exponentialRampToValueAtTime(680, t + 1.2);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.28);
    sub.connect(lp);
    lp.connect(g);
    g.connect(this.sfxBus);
    sub.start(t);
    lfo.start(t);
    sub.stop(t + 1.32);
    lfo.stop(t + 1.32);
    // Eerie rising detuned whine
    this.tone(180, 1.15, 'sine', 0.07, 660, 0.08);
    this.noise(1.1, 340, 'lowpass', 0.16, 1.4, 0.05);
  }

  mitosisPop(step = 0) {
    const base = 220 * Math.pow(1.18, Math.min(10, step));
    this.tone(base, 0.11, 'sine', 0.32, base * 2.8);
    this.tone(base * 0.5, 0.08, 'triangle', 0.2, base * 1.2, 0.01);
    this.noise(0.05, 1400 + step * 250, 'bandpass', 0.16, 4);
  }

  bowlingFanfare() {
    this.duck(0.3, 1.1, 0.5);
    // Glossy early-2000s cheesy bowling-alley CRT brass fanfare
    const notes = [
      [261.6, 0.12, 0],
      [329.6, 0.12, 0.11],
      [392.0, 0.12, 0.22],
      [523.3, 0.28, 0.33],
      [392.0, 0.1, 0.56],
      [523.3, 0.48, 0.67],
    ];
    for (const [f, d, delay] of notes) {
      this.tone(f, d, 'sawtooth', 0.13, f * 1.01, delay);
      this.tone(f * 1.005, d, 'square', 0.07, null, delay);
    }
    this.noise(0.25, 2800, 'highpass', 0.08, 1, 0.67);
  }

  countdownBeep(n) {
    this.duck(0.45, 0.3, 0.25);
    const pitch = n === 1 ? 880 : n === 2 ? 660 : 520;
    this.tone(pitch, 0.14, 'square', 0.18, pitch * 0.96);
    this.tone(pitch * 0.5, 0.14, 'triangle', 0.16);
  }

  goHorn() {
    this.duck(0.35, 0.6, 0.4);
    this.tone(523, 0.35, 'sawtooth', 0.22, 1046);
    this.tone(659, 0.35, 'sawtooth', 0.18, 1318, 0.03);
    this.tone(784, 0.42, 'square', 0.15, 1568, 0.06);
    this.noise(0.2, 2200, 'bandpass', 0.14, 1);
  }

  scream(pitch = 1) {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520 * pitch, t);
    osc.frequency.exponentialRampToValueAtTime(980 * pitch, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(280 * pitch, t + 0.46);
    lfo.frequency.value = 34;
    lfoGain.gain.value = 48;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    lfo.start(t);
    osc.stop(t + 0.5);
    lfo.stop(t + 0.5);
  }

  splat() {
    this.noise(0.18, 520, 'bandpass', 0.34, 3);
    this.tone(240, 0.14, 'sawtooth', 0.2, 65);
    this.tone(95, 0.18, 'sine', 0.28, 38, 0.02);
  }

  hit(tier = 1) {
    const p = 180 + tier * 55;
    this.tone(p, 0.1, 'square', 0.22, 60);
    this.noise(0.09, 1400 + tier * 200, 'bandpass', 0.26, 2);
  }

  chainsawRev() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const mg = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(75, t);
    osc.frequency.linearRampToValueAtTime(160, t + 0.12);
    osc.frequency.linearRampToValueAtTime(95, t + 0.26);
    mod.frequency.value = 28;
    mg.gain.value = 35;
    mod.connect(mg);
    mg.connect(osc.frequency);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    mod.start(t);
    osc.stop(t + 0.3);
    mod.stop(t + 0.3);
  }

  explosion() {
    this.noise(0.65, 380, 'lowpass', 0.48, 0.7);
    this.tone(110, 0.55, 'sine', 0.42, 24);
    this.tone(60, 0.65, 'sawtooth', 0.2, 18);
  }

  bowlingStrike() {
    this.explosion();
    for (let i = 0; i < 7; i++) {
      this.tone(420 + Math.random() * 580, 0.14, 'triangle', 0.14, 180 + Math.random() * 140, i * 0.035);
      this.noise(0.1, 2200, 'bandpass', 0.14, 3, i * 0.04);
    }
    this.scream(1.25);
  }

  collect() {
    this.tone(660, 0.08, 'sine', 0.2, 990);
    this.tone(990, 0.12, 'triangle', 0.18, 1320, 0.05);
  }

  disasterSfx(kind) {
    this.duck(0.35, 1.4, 0.6);
    if (kind === 'flood') {
      this.noise(1.1, 600, 'lowpass', 0.34, 1);
      this.tone(180, 0.7, 'sine', 0.18, 70);
      this.tone(360, 0.4, 'triangle', 0.1, 120, 0.25);
    } else if (kind === 'lightning') {
      this.noise(0.35, 3200, 'highpass', 0.45, 0.8);
      this.noise(0.9, 280, 'lowpass', 0.4, 0.7, 0.08);
      this.tone(1400, 0.12, 'sawtooth', 0.25, 90);
      this.scream(1.4);
    } else if (kind === 'tornado') {
      this.noise(1.2, 420, 'bandpass', 0.36, 4);
      this.tone(120, 0.9, 'sawtooth', 0.16, 480);
      this.scream(0.95);
    } else if (kind === 'earthquake') {
      this.noise(1.1, 140, 'lowpass', 0.48, 0.5);
      this.tone(55, 1.0, 'sawtooth', 0.28, 32);
    } else if (kind === 'acid_rain') {
      for (let i = 0; i < 8; i++) {
        this.noise(0.14, 3400 + i * 220, 'bandpass', 0.16, 5, i * 0.11);
        this.tone(720 - i * 40, 0.09, 'sine', 0.12, 240, i * 0.11);
      }
    } else if (kind === 'meteor') {
      this.tone(900, 0.45, 'sawtooth', 0.2, 85);
      setTimeout(() => this.explosion(), 420);
      setTimeout(() => this.scream(1.15), 480);
    } else {
      this.explosion();
    }
  }

  bailoutTrombone() {
    this.duck(0.35, 1.4, 0.5);
    // Classic sad wah-wah-wah-waaaah
    const seq = [
      [293.66, 0.22, 0, 285],
      [277.18, 0.22, 0.26, 268],
      [261.63, 0.22, 0.52, 252],
      [246.94, 0.72, 0.78, 224],
    ];
    for (const [f, d, delay, slide] of seq) {
      this.tone(f, d, 'sawtooth', 0.16, slide, delay);
    }
  }

  victoryJingle() {
    this.duck(0.3, 1.4, 0.6);
    const seq = [
      [523.25, 0.12, 0],
      [659.25, 0.12, 0.12],
      [783.99, 0.12, 0.24],
      [1046.5, 0.35, 0.36],
      [783.99, 0.12, 0.68],
      [1046.5, 0.5, 0.82],
    ];
    for (const [f, d, delay] of seq) {
      this.tone(f, d, 'triangle', 0.22, null, delay);
      this.tone(f, d, 'sawtooth', 0.08, null, delay);
    }
  }

  playEmoteSfx(emoteId) {
    switch (emoteId) {
      case 'hype':
        return this.emoteHype();
      case 'pray':
        return this.emotePray();
      case 'rage':
        return this.emoteRage();
      case 'laugh':
        return this.emoteLaugh();
      case 'sweat':
        return this.emoteSweat();
      case 'cry':
        return this.emoteCry();
      default:
        return;
    }
  }

  emoteHype() {
    this.duck(0.5, 0.7, 0.35);
    const hits = [0, 0.13, 0.26];
    hits.forEach((d, idx) => {
      const dur = idx === 2 ? 0.32 : 0.095;
      this.tone(440, dur, 'sawtooth', 0.16, 444, d);
      this.tone(554.37, dur, 'sawtooth', 0.13, 558, d);
      this.tone(659.25, dur, 'square', 0.09, 663, d);
    });
  }

  emotePray() {
    this.duck(0.65, 0.7, 0.35);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.tone(f, 0.38, 'sine', 0.15, null, i * 0.075);
      this.tone(f * 2, 0.28, 'triangle', 0.06, null, i * 0.075 + 0.02);
    });
  }

  emoteRage() {
    this.duck(0.45, 0.7, 0.35);
    this.noise(0.18, 220, 'lowpass', 0.44, 0.9);
    this.tone(110, 0.2, 'sine', 0.38, 34);
    this.tone(135, 0.32, 'sawtooth', 0.22, 118, 0.08);
    this.tone(143, 0.32, 'square', 0.14, 122, 0.08);
  }

  emoteLaugh() {
    this.duck(0.6, 0.65, 0.35);
    const freqs = [560, 490, 540, 440, 390];
    freqs.forEach((f, i) => {
      const d = i * 0.088;
      this.tone(f, 0.068, 'sawtooth', 0.16, f * 0.68, d);
      this.noise(0.055, f * 2.1, 'bandpass', 0.1, 3.5, d);
    });
  }

  emoteSweat() {
    this.duck(0.7, 0.6, 0.3);
    for (const base of [0, 0.28]) {
      this.tone(78, 0.09, 'sine', 0.32, 42, base);
      this.tone(66, 0.1, 'sine', 0.26, 38, base + 0.11);
    }
    this.tone(860, 0.16, 'sine', 0.11, 1420, 0.14);
  }

  emoteCry() {
    this.duck(0.55, 1.0, 0.4);
    this.tone(680, 0.26, 'triangle', 0.18, 410, 0);
    this.tone(420, 0.28, 'triangle', 0.17, 290, 0.24);
    this.tone(310, 0.52, 'sawtooth', 0.14, 155, 0.48);
  }

  winCheer(big = false) {
    this.duck(0.45, big ? 1.0 : 0.65, 0.45);
    const notes = big ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      this.tone(f, big ? 0.26 : 0.18, 'triangle', 0.18, null, i * 0.07);
      if (big) this.tone(f * 1.5, 0.18, 'sine', 0.08, null, i * 0.07 + 0.02);
    });
    if (big) {
      this.tone(784, 0.32, 'sawtooth', 0.1, 1046, 0.34);
      this.noise(0.22, 3000, 'highpass', 0.08, 1.2, 0.34);
    }
  }

  loseGroan(sevenOut = false) {
    this.duck(0.5, sevenOut ? 1.0 : 0.65, 0.45);
    if (sevenOut) {
      this.tone(240, 0.32, 'sawtooth', 0.2, 165, 0);
      this.tone(175, 0.58, 'sawtooth', 0.22, 82, 0.24);
      this.noise(0.28, 360, 'lowpass', 0.2, 1.2, 0.24);
    } else {
      this.tone(320, 0.22, 'triangle', 0.16, 175, 0);
      this.tone(190, 0.28, 'sawtooth', 0.1, 120, 0.14);
    }
  }

  diceThrow() {
    this.noise(0.14, 1600, 'bandpass', 0.16, 1.6);
    this.tone(360, 0.09, 'sine', 0.1, 690);
  }

  gremlinPoof() {
    this.noise(0.12, 950, 'bandpass', 0.18, 2.2);
    this.tone(340, 0.09, 'sine', 0.16, 110);
  }

  waitressBell() {
    // Sparkling cocktail tray chime + playful lounge chord
    this.tone(1318.5, 0.28, 'sine', 0.22, null, 0);
    this.tone(1975.5, 0.22, 'triangle', 0.12, null, 0.02);
    this.tone(1567.98, 0.34, 'sine', 0.2, null, 0.14);
    this.tone(2093.0, 0.4, 'sine', 0.14, null, 0.26);
    this.noise(0.08, 4200, 'highpass', 0.09, 2.0, 0);
  }

  drinkPour(isWater = false) {
    if (isWater) {
      for (let i = 0; i < 4; i++) {
        this.tone(380 + i * 70, 0.08, 'sine', 0.16, 520 + i * 80, i * 0.07);
      }
      this.noise(0.28, 1800, 'bandpass', 0.14, 1.8);
    } else {
      for (let i = 0; i < 5; i++) {
        const f = 220 + i * 55 + Math.random() * 40;
        this.tone(f, 0.09, 'sine', 0.18, f * 1.45, i * 0.065);
      }
      this.noise(0.32, 3200, 'highpass', 0.12, 2.4, 0.04);
    }
  }

  cheersClink() {
    this.tone(2240, 0.22, 'sine', 0.22, 2180, 0);
    this.tone(3360, 0.18, 'triangle', 0.1, null, 0.01);
    this.tone(2510, 0.26, 'sine', 0.18, 2460, 0.12);
  }

  hiccup() {
    this.tone(260, 0.065, 'square', 0.16, 590, 0);
    this.tone(680, 0.07, 'sine', 0.18, 210, 0.055);
  }

  blackoutThud() {
    this.tone(280, 0.65, 'sawtooth', 0.2, 52, 0);
    this.tone(180, 0.72, 'sine', 0.26, 36, 0.06);
    this.noise(0.45, 320, 'lowpass', 0.3, 1.0, 0.08);
  }

  splashSpill() {
    this.noise(0.28, 1100, 'bandpass', 0.32, 1.4, 0);
    this.noise(0.22, 2600, 'highpass', 0.2, 1.8, 0.06);
    this.tone(280, 0.14, 'triangle', 0.14, 90, 0.02);
  }
}
