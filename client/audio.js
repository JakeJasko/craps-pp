// Procedural Web Audio API cursed soundboard for Craps++.
// Zero external MP3s: pure synthesized early-2000s bowling-alley madness.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = localStorage.getItem('crapsMuted') === '1';
    this.noiseBuffer = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.42;
    this.master.connect(this.ctx.destination);
    // Pre-generate white noise buffer for explosions, splats, wind, rain, chainsaw.
    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    localStorage.setItem('crapsMuted', this.muted ? '1' : '0');
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  ready() {
    if (this.muted) return false;
    this.unlock();
    return Boolean(this.ctx && this.master);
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
    g.connect(this.master);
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
    g.connect(this.master);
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
    g.connect(this.master);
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
    const pitch = n === 1 ? 880 : n === 2 ? 660 : 520;
    this.tone(pitch, 0.14, 'square', 0.18, pitch * 0.96);
    this.tone(pitch * 0.5, 0.14, 'triangle', 0.16);
  }

  goHorn() {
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
    g.connect(this.master);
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
    g.connect(this.master);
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
}
