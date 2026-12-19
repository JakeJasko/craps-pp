// Procedural Web Audio API casino floor ambience engine for Craps++.
// Layers distant slot machines, glass clinks & chip riffles, distant PA chimes
// with muffled loudspeaker announcements, and reactive table crowd cheers/groans.

function clampFreq(f) {
  return Number.isFinite(f) ? Math.max(20, Math.min(18000, f)) : 440;
}

function clampGain(g) {
  return Number.isFinite(g) ? Math.max(0.0001, Math.min(1.5, g)) : 0.0001;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

export class CasinoAmbienceEngine {
  constructor(ctx, outputNode, noiseBuffer, { onDuck } = {}) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.noiseBuffer = noiseBuffer;
    this.onDuck = onDuck;

    this.running = false;
    this.inMinigame = false;

    this.bedGain = this.ctx.createGain();
    this.bedGain.gain.value = 0.0001;
    this.bedGain.connect(this.outputNode);

    this.pinkBuffer = this._createPinkNoiseBuffer(3.0);
    this.timers = new Set();
    this.slotTimer = null;
    this.detailTimer = null;
    this.paTimer = null;
  }

  _createPinkNoiseBuffer(seconds) {
    const len = Math.max(1024, Math.floor(this.ctx.sampleRate * seconds));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.16;
      b6 = white * 0.115926;
    }
    return buf;
  }

  _createPanner(pan = 0) {
    if (typeof this.ctx.createStereoPanner === 'function') {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      return p;
    }
    return this.ctx.createGain();
  }

  _scheduleTimeout(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      if (this.running) fn();
    }, ms);
    this.timers.add(id);
    return id;
  }

  _clearAllTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.slotTimer = null;
    this.detailTimer = null;
    this.paTimer = null;
  }

  setInMinigame(flag) {
    const next = Boolean(flag);
    if (next === this.inMinigame) return;
    this.inMinigame = next;
    if (this.running) {
      const now = this.ctx.currentTime;
      try {
        this.bedGain.gain.setTargetAtTime(this.inMinigame ? 0.25 : 1.0, now, 0.2);
      } catch {
        // ignore
      }
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    const now = this.ctx.currentTime;

    try {
      if (typeof this.bedGain.gain.cancelScheduledValues === 'function') {
        this.bedGain.gain.cancelScheduledValues(now);
      }
      this.bedGain.gain.setValueAtTime(0.0001, now);
      this.bedGain.gain.linearRampToValueAtTime(this.inMinigame ? 0.25 : 1.0, now + 0.6);
    } catch {
      // ignore
    }

    this._scheduleNextSlot(rand(1200, 3200));
    this._scheduleNextDetail(rand(3500, 7500));
    this._scheduleNextPA(rand(18000, 38000));
  }

  stop() {
    if (!this.running && this.timers.size === 0) return;
    this.running = false;
    this._clearAllTimers();

    const now = this.ctx.currentTime;
    try {
      if (typeof this.bedGain.gain.cancelScheduledValues === 'function') {
        this.bedGain.gain.cancelScheduledValues(now);
      }
      this.bedGain.gain.setTargetAtTime(0.0001, now, 0.09);
    } catch {
      // ignore
    }
  }

  // ---------- Layer 2: Distant Slot Machines ----------
  _scheduleNextSlot(overrideMs = null) {
    const ms = overrideMs ?? rand(2500, 7000);
    this.slotTimer = this._scheduleTimeout(() => {
      if (!this.inMinigame) {
        const roll = Math.random();
        const pan = rand(-0.85, 0.85);
        if (roll < 0.18) {
          this.playSlotJackpot(pan);
        } else if (roll < 0.56) {
          this.playSlotWinChime(pan);
        } else {
          this.playSlotSpin(pan);
        }
      }
      this._scheduleNextSlot();
    }, ms);
  }

  _createDistantBus(pan, lpFreq = 4400) {
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(clampFreq(lpFreq), this.ctx.currentTime);
    const panner = this._createPanner(pan);
    lp.connect(panner);
    panner.connect(this.outputNode);
    return lp;
  }

  playSlotSpin(pan = 0.4) {
    const dest = this._createDistantBus(pan, rand(3600, 4800));
    const t0 = this.ctx.currentTime;
    // Decelerating reel ticks
    let offset = 0;
    const ticks = 9 + Math.floor(Math.random() * 5);
    for (let i = 0; i < ticks; i++) {
      const t = t0 + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(rand(700, 1050), t);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.035);
      offset += 0.045 + i * 0.007;
    }
    // 3 distinct mechanical reel stops
    for (let r = 0; r < 3; r++) {
      const t = t0 + offset + r * rand(0.18, 0.28);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(280 + r * 40, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.05);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.07);
    }
  }

  playSlotWinChime(pan = -0.5) {
    const dest = this._createDistantBus(pan, rand(4200, 5200));
    const t0 = this.ctx.currentTime;
    const bases = [1046.5, 1174.66, 1318.5, 1567.98, 1760, 2093];
    const startIdx = Math.floor(Math.random() * 2);
    const count = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const f = bases[(startIdx + i) % bases.length];
      this._playBellTone(dest, f, t0 + i * 0.085, 0.28, 0.085);
    }
  }

  playSlotJackpot(pan = 0.6) {
    const dest = this._createDistantBus(pan, 5000);
    const t0 = this.ctx.currentTime;
    // Double bright bell ring
    const bellNotes = [1318.5, 1567.98, 2093, 1567.98, 2093, 2637];
    bellNotes.forEach((f, i) => {
      this._playBellTone(dest, f, t0 + i * 0.095, 0.36, 0.09);
    });
    // Cascading metallic coin clatter
    const coins = 12 + Math.floor(Math.random() * 7);
    for (let i = 0; i < coins; i++) {
      const ct = t0 + 0.22 + i * rand(0.045, 0.095);
      const cf = rand(2800, 6500);
      this._playCoinPing(ct, cf, Math.max(-1, Math.min(1, pan + rand(-0.22, 0.22))));
    }
  }

  _playBellTone(dest, freq, t, dur, vol) {
    const f = clampFreq(freq);
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(f, t);
    osc2.frequency.setValueAtTime(clampFreq(f * 2.76), t); // Inharmonic bell overtone
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.28;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(dest);
    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.02);
    osc2.stop(t + dur + 0.02);
  }

  _playCoinPing(t, freq, pan) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(clampFreq(freq), t);
    bp.Q.value = 18;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    const panner = this._createPanner(pan);
    src.connect(bp);
    bp.connect(g);
    g.connect(panner);
    panner.connect(this.outputNode);
    src.start(t);
    src.stop(t + 0.095);
  }

  // ---------- Layer 3: Clinking Glasses & Distant Chip Riffles ----------
  _scheduleNextDetail(overrideMs = null) {
    const ms = overrideMs ?? rand(5000, 12000);
    this.detailTimer = this._scheduleTimeout(() => {
      if (!this.inMinigame) {
        const pan = rand(-0.8, 0.8);
        if (Math.random() < 0.5) {
          this.playGlassClink(pan);
        } else {
          this.playChipRiffle(pan);
        }
      }
      this._scheduleNextDetail();
    }, ms);
  }

  playGlassClink(pan = -0.35) {
    const panner = this._createPanner(pan);
    panner.connect(this.outputNode);
    const t = this.ctx.currentTime;
    const partials = [
      [rand(2520, 2780), 0.075, 0.11],
      [rand(3810, 4050), 0.052, 0.095],
    ];
    for (const [f, vol, dur] of partials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(clampFreq(f), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(panner);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  playChipRiffle(pan = 0.55) {
    if (!this.noiseBuffer) return;
    const panner = this._createPanner(pan);
    panner.connect(this.outputNode);
    const t0 = this.ctx.currentTime;
    const clicks = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < clicks; i++) {
      const t = t0 + i * rand(0.032, 0.048);
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(rand(2800, 4100), t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
      src.connect(hp);
      hp.connect(g);
      g.connect(panner);
      src.start(t);
      src.stop(t + 0.035);
    }
  }

  // ---------- Layer 4: Distant PA Chime & Muffled Floor Announcement ----------
  _scheduleNextPA(overrideMs = null) {
    const ms = overrideMs ?? rand(45000, 85000);
    this.paTimer = this._scheduleTimeout(() => {
      if (!this.inMinigame) {
        this.playPAAnnouncement();
      }
      this._scheduleNextPA();
    }, ms);
  }

  playPAAnnouncement() {
    this.onDuck?.(0.55, 2.0, 0.7);
    const t0 = this.ctx.currentTime;

    // PA bandpass + slapback echo
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t0);
    bp.Q.value = 1.2;

    const paOut = this.ctx.createGain();
    paOut.gain.value = 0.65;
    bp.connect(paOut);
    paOut.connect(this.outputNode);

    if (typeof this.ctx.createDelay === 'function') {
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.11;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      paOut.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(this.outputNode);
    }

    // 3-note warm casino PA chime
    const motif = Math.random() < 0.5 ? [659.25, 523.25, 392.0] : [783.99, 659.25, 523.25];
    motif.forEach((f, i) => {
      const t = t0 + i * 0.22;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(bp);
      osc.start(t);
      osc.stop(t + 0.45);
    });

    // Muffled pitched loudspeaker voice cadence after chime (no breathy/wind noise)
    const speechStart = t0 + 0.95;
    const syllables = 8 + Math.floor(Math.random() * 7);
    const totalDur = rand(1.6, 2.3);
    const sylDur = totalDur / syllables;

    const voice = this.ctx.createOscillator();
    voice.type = 'sawtooth';
    const basePitch = rand(130, 175);
    voice.frequency.setValueAtTime(basePitch, speechStart);

    const voiceFilter = this.ctx.createBiquadFilter();
    voiceFilter.type = 'bandpass';
    voiceFilter.Q.value = 3.2;
    voiceFilter.frequency.setValueAtTime(680, speechStart);

    const vg = this.ctx.createGain();
    vg.gain.setValueAtTime(0.0001, speechStart);
    for (let i = 0; i < syllables; i++) {
      const st = speechStart + i * sylDur;
      // Short pause mid-announcement for natural phrasing
      if (i === Math.floor(syllables / 2)) {
        vg.gain.linearRampToValueAtTime(0.0001, st + sylDur * 0.6);
        continue;
      }
      voice.frequency.linearRampToValueAtTime(clampFreq(rand(130, 185)), st + sylDur * 0.35);
      voiceFilter.frequency.linearRampToValueAtTime(clampFreq(rand(560, 1320)), st + sylDur * 0.35);
      vg.gain.linearRampToValueAtTime(rand(0.055, 0.095), st + sylDur * 0.25);
      vg.gain.exponentialRampToValueAtTime(0.008, st + sylDur * 0.92);
    }
    vg.gain.exponentialRampToValueAtTime(0.0001, speechStart + totalDur + 0.08);

    voice.connect(voiceFilter);
    voiceFilter.connect(vg);
    vg.connect(bp);
    voice.start(speechStart);
    voice.stop(speechStart + totalDur + 0.12);
  }

  // ---------- Layer 5: Reactive Table Crowd ----------
  crowdCheer(intensity = 1) {
    const k = Math.max(0.4, Math.min(1.5, Number(intensity) || 1));
    const t = this.ctx.currentTime;
    const dur = 1.05 + k * 0.35;

    // Warm rising formant roar ("wooo / yeah!")
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(clampFreq(1100 * Math.min(1.15, k)), t + dur * 0.42);
    bp.frequency.exponentialRampToValueAtTime(640, t + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(0.32 * k), t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.outputNode);
    src.start(t);
    src.stop(t + dur + 0.05);

    // Burst of soft randomized hand-clap transients
    if (this.noiseBuffer) {
      const claps = Math.round(8 + 6 * k);
      for (let i = 0; i < claps; i++) {
        const ct = t + rand(0.06, dur * 0.85);
        const csrc = this.ctx.createBufferSource();
        csrc.buffer = this.noiseBuffer;
        const cbp = this.ctx.createBiquadFilter();
        cbp.type = 'bandpass';
        cbp.frequency.setValueAtTime(rand(1100, 2400), ct);
        cbp.Q.value = 1.8;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(clampGain(rand(0.05, 0.11) * k), ct);
        cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.055);
        const panner = this._createPanner(rand(-0.7, 0.7));
        csrc.connect(cbp);
        cbp.connect(cg);
        cg.connect(panner);
        panner.connect(this.outputNode);
        csrc.start(ct);
        csrc.stop(ct + 0.07);
      }
    }
  }

  crowdGroan(intensity = 1) {
    const k = Math.max(0.4, Math.min(1.5, Number(intensity) || 1));
    const t = this.ctx.currentTime;
    const dur = 0.9 + k * 0.25;

    // Collective descending "awww" formant sweep
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkBuffer;
    src.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(850, t);
    bp.frequency.exponentialRampToValueAtTime(340, t + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(0.3 * k), t + 0.11);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.outputNode);
    src.start(t);
    src.stop(t + dur + 0.05);

    // Soft low vocal swell
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(102, t + dur * 0.85);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(clampGain(0.08 * k), t + 0.14);
    og.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.92);
    osc.connect(lp);
    lp.connect(og);
    og.connect(this.outputNode);
    osc.start(t);
    osc.stop(t + dur);
  }
}
