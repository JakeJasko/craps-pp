// Procedural Web Audio API adaptive background music engine for Craps++.
// Zero external audio files: pure synthesized Vegas lounge jazz, point tension,
// disaster warp, and frantic acid arcade tracks driven by a lookahead scheduler.

const MODE_LABELS = {
  lounge: 'Lounge Jazz',
  tension: 'Point Tension',
  disaster: 'Disaster Warp',
  arcade: 'Acid Arcade',
};

const KEY_CENTERS = [48, 53, 58, 51, 55]; // C3, F3, Bb3, Eb3, G3

// Chord intervals (semitones from chord root) for jazzy voicings.
const CHORD_QUALITIES = {
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  min7: [0, 3, 7, 10],
  min9: [0, 3, 7, 10, 14],
  dom7: [0, 4, 7, 10],
  dom13: [0, 4, 7, 10, 14, 21],
  alt7: [0, 4, 6, 10, 13],
  dim7: [0, 3, 6, 9],
};

// 4-bar jazz/bossa chord progressions relative to key center.
// Each bar: [rootOffset, quality, tensionQuality]
const JAZZ_PROGRESSIONS = [
  // ii7 - V7 - Imaj7 - VI7
  [
    [2, 'min7', 'min9'],
    [7, 'dom7', 'dom13'],
    [0, 'maj7', 'maj9'],
    [9, 'dom7', 'alt7'],
  ],
  // Imaj7 - vi7 - ii7 - V7
  [
    [0, 'maj7', 'maj9'],
    [9, 'min7', 'min9'],
    [2, 'min7', 'min9'],
    [7, 'dom7', 'dom13'],
  ],
  // IVmaj7 - iv7 - iii7 - VI7
  [
    [5, 'maj7', 'maj9'],
    [5, 'min7', 'min9'],
    [4, 'min7', 'min9'],
    [9, 'dom7', 'alt7'],
  ],
  // ii7 - V7 - iii7 - VI7
  [
    [2, 'min7', 'min9'],
    [7, 'dom7', 'dom13'],
    [4, 'min7', 'min9'],
    [9, 'dom7', 'alt7'],
  ],
];

// Scale degrees for gentle vibraphone / muted horn phrases (semitones from key).
const JAZZ_PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16];

// Per-minigame flavor for Acid Arcade mode.
const ARCADE_FLAVORS = {
  brawl: { root: 45, bpm: 146, scale: [0, 3, 5, 6, 7, 10], cutoff: 2600, q: 7.5 }, // A blues-minor
  bowling: { root: 48, bpm: 138, scale: [0, 2, 4, 7, 9, 12], cutoff: 2200, q: 5.5 }, // C major bouncy
  mitosis: { root: 43, bpm: 144, scale: [0, 1, 3, 7, 8, 10], cutoff: 3000, q: 8.5 }, // G Phrygian eerie
  launch: { root: 50, bpm: 148, scale: [0, 2, 4, 7, 9, 11], cutoff: 2500, q: 6.5 }, // D bright lydian-ish
  hotpotato: { root: 46, bpm: 152, scale: [0, 3, 5, 7, 10, 12], cutoff: 3200, q: 9.0 }, // Bb frantic minor
  default: { root: 45, bpm: 142, scale: [0, 3, 5, 7, 10, 12], cutoff: 2600, q: 7.0 },
};

const ARCADE_PROG = [0, 0, -2, -2, -4, -4, -5, -1]; // 8-bar bass root shifts

function midiToFreq(midi) {
  return Math.max(20, 440 * Math.pow(2, (midi - 69) / 12));
}

function clampFreq(f) {
  return Number.isFinite(f) ? Math.max(20, Math.min(18000, f)) : 440;
}

function clampGain(g) {
  return Number.isFinite(g) ? Math.max(0.0001, Math.min(1.5, g)) : 0.0001;
}

export class ProceduralMusicEngine {
  constructor(ctx, outputNode, noiseBuffer, { onModeChange } = {}) {
    this.ctx = ctx;
    this.outputNode = outputNode;
    this.noiseBuffer = noiseBuffer;
    this.onModeChange = onModeChange;

    this.mode = 'lounge';
    this.minigameType = null;
    this.running = false;
    this.timer = null;

    this.sectionGain = this.ctx.createGain();
    this.sectionGain.gain.value = 0.0001;
    this.sectionGain.connect(this.outputNode);

    this.nextStepTime = 0;
    this.stepIndex = 0; // 16th-note step counter in arcade, 8th-note in lounge/tension/disaster
    this.barIndex = 0;
    this.progIndex = 0;
    this.progCycles = 0;
    this.keyIndex = 0;
    this.activeVoices = new Set();

    // Deterministic-ish pleasant phrase memory
    this.lastMelStep = -10;
  }

  getModeLabel() {
    return MODE_LABELS[this.mode] || MODE_LABELS.lounge;
  }

  setMode(mode, minigameType = null) {
    const nextMode = MODE_LABELS[mode] ? mode : 'lounge';
    const nextMg = minigameType || null;
    const changed = nextMode !== this.mode || nextMg !== this.minigameType;
    if (!changed) return;

    const prevMode = this.mode;
    this.mode = nextMode;
    this.minigameType = nextMg;

    if (this.running && prevMode !== nextMode) {
      const now = this.ctx.currentTime;
      const g = this.sectionGain.gain;
      if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
      g.setValueAtTime(clampGain(g.value || 0.0001), now);
      g.linearRampToValueAtTime(0.28, now + 0.08);
      g.linearRampToValueAtTime(this._targetSectionGain(), now + 0.35);
      // Reset step alignment softly on major groove switches.
      this.stepIndex = 0;
      this.nextStepTime = now + 0.06;
    }

    this.onModeChange?.(this.mode, this.getModeLabel());
  }

  _targetSectionGain() {
    if (this.mode === 'arcade') return 0.72;
    if (this.mode === 'disaster') return 0.76;
    if (this.mode === 'tension') return 0.92;
    return 0.88;
  }

  start() {
    if (this.running) return;
    this.running = true;
    const now = this.ctx.currentTime;
    this.nextStepTime = now + 0.05;
    this.stepIndex = 0;

    const g = this.sectionGain.gain;
    if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
    g.setValueAtTime(0.0001, now);
    g.linearRampToValueAtTime(this._targetSectionGain(), now + 0.55);

    this.timer = setInterval(() => this._schedulerTick(), 25);
  }

  stop() {
    if (!this.running && !this.timer) return;
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const now = this.ctx.currentTime;
    const g = this.sectionGain.gain;
    try {
      if (typeof g.cancelScheduledValues === 'function') g.cancelScheduledValues(now);
      g.setTargetAtTime(0.0001, now, 0.08);
    } catch {
      // Ignore closed/mock errors
    }
    for (const src of this.activeVoices) {
      try {
        src.stop(now + 0.12);
      } catch {
        // Already stopped
      }
    }
    this.activeVoices.clear();
  }

  _trackVoice(src, endTime) {
    this.activeVoices.add(src);
    src.onended = () => {
      this.activeVoices.delete(src);
    };
    if (typeof endTime === 'number' && Number.isFinite(endTime)) {
      src.stop(Math.max(this.ctx.currentTime + 0.01, endTime));
    }
  }

  _schedulerTick() {
    if (!this.running) return;
    const now = this.ctx.currentTime;
    const lookahead = 0.14;
    // Clamp jump so waking from a suspended/backgrounded tab never bursts notes.
    if (this.nextStepTime < now - 0.2) {
      this.nextStepTime = now + 0.04;
    }
    let guard = 0;
    while (this.nextStepTime < now + lookahead && guard < 16) {
      const stepDur = this.scheduleStep(this.nextStepTime, this.stepIndex);
      this.nextStepTime += stepDur;
      this.stepIndex++;
      guard++;
    }
  }

  scheduleStep(time, rawStep) {
    if (this.mode === 'arcade') {
      return this._scheduleArcadeStep(time, rawStep);
    }
    if (this.mode === 'disaster') {
      return this._scheduleDisasterStep(time, rawStep);
    }
    return this._scheduleJazzStep(time, rawStep, this.mode === 'tension');
  }

  _currentJazzChord(isTension) {
    const key = KEY_CENTERS[this.keyIndex % KEY_CENTERS.length];
    const prog = JAZZ_PROGRESSIONS[this.progIndex % JAZZ_PROGRESSIONS.length];
    const barInProg = this.barIndex % prog.length;
    const nextBar = (barInProg + 1) % prog.length;
    const [offset, qLounge, qTension] = prog[barInProg];
    const [nextOffset] = prog[nextBar];
    const quality = isTension ? qTension : qLounge;
    const intervals = CHORD_QUALITIES[quality] || CHORD_QUALITIES.maj7;
    return {
      key,
      root: key + offset,
      nextRoot: key + nextOffset,
      notes: intervals.map((i) => key + 12 + offset + i),
      barInProg,
    };
  }

  _advanceJazzBar() {
    this.barIndex++;
    if (this.barIndex % 4 === 0) {
      this.progCycles++;
      this.progIndex = (this.progIndex + 1) % JAZZ_PROGRESSIONS.length;
      if (this.progCycles % 3 === 0) {
        this.keyIndex = (this.keyIndex + 1) % KEY_CENTERS.length;
      }
    }
  }

  _scheduleJazzStep(time, rawStep, isTension) {
    const bpm = isTension ? 104 : 96;
    const beatDur = 60 / bpm;
    const stepInBar = rawStep % 8; // 8 eighth-notes per bar
    const swing = isTension ? 0.56 : 0.58;
    const isEven = stepInBar % 2 === 0;
    const stepDur = isEven ? beatDur * swing : beatDur * (1 - swing);

    const chord = this._currentJazzChord(isTension);
    const beat = Math.floor(stepInBar / 2);

    // 1. Walking upright bass (beats 1-4, plus occasional chromatic pickup on tension)
    if (isEven) {
      const rootMidi = chord.root - 12;
      const walkOffsets = [0, 4, 7, 5];
      let bassMidi = rootMidi + (walkOffsets[beat] ?? 0);
      if (beat === 3) {
        // Chromatic approach to next bar's root
        const target = chord.nextRoot - 12;
        bassMidi = target + (target > rootMidi ? -1 : 1);
      } else if (isTension && beat === 2 && this.barIndex % 2 === 1) {
        bassMidi = rootMidi + 3;
      }
      this._playUprightBass(time, bassMidi, beatDur * (isTension ? 0.88 : 0.82), isTension ? 0.28 : 0.25);
    } else if (isTension && stepInBar === 7 && Math.random() < 0.45) {
      // Subtle ghosted pickup note
      this._playUprightBass(time, chord.nextRoot - 12 - 1, beatDur * 0.32, 0.1);
    }

    // 2. Warm Rhodes / electric piano comping
    const compPattern = isTension
      ? this.barIndex % 2 === 0
        ? [0, 3, 6]
        : [0, 2, 5, 7]
      : this.barIndex % 2 === 0
        ? [0, 3]
        : [0, 5];
    if (compPattern.includes(stepInBar)) {
      const vel = stepInBar === 0 ? 0.12 : 0.095;
      const dur = stepInBar === 0 ? beatDur * 1.45 : beatDur * 0.85;
      const cutoff = isTension ? 2100 : 1450;
      // Pick up to 4 chord voices so Rhodes stays warm and uncluttered.
      const voicing = chord.notes.slice(0, isTension ? 4 : 3);
      if (chord.notes.length > 4) voicing.push(chord.notes[4]);
      this._playRhodesChord(time, voicing, dur, vel, cutoff);
    }

    // 3. Brushed drums
    if (isEven) {
      // Soft ride cymbal on quarter beats
      this._playBrushRide(time, beatDur * 0.45, beat === 1 || beat === 3 ? 0.08 : 0.06);
      // Warm muffled kick on 1 & 3 (plus light push on 4 in tension)
      if (beat === 0 || beat === 2) {
        this._playSoftKick(time, isTension ? 0.22 : 0.18);
      }
    } else {
      // Swung skip note on ride (beats 2-and and 4-and)
      if (stepInBar === 3 || stepInBar === 7) {
        this._playBrushRide(time, beatDur * 0.28, isTension ? 0.065 : 0.05);
      }
      // Subtle rim-click / cross-stick on bossa/jazz offbeats
      if (stepInBar === 3 || (isTension && stepInBar === 6)) {
        this._playRimClick(time, isTension ? 0.085 : 0.065);
      }
      if (isTension && stepInBar === 5) {
        this._playBrushSnare(time, beatDur * 0.35, 0.042);
      }
    }

    // 4. Sparse vibraphone / muted horn phrases
    const phraseChance = isTension ? 0.52 : 0.36;
    if (rawStep - this.lastMelStep >= 2 && (stepInBar === 1 || stepInBar === 4 || stepInBar === 6)) {
      if (Math.random() < phraseChance) {
        const deg = JAZZ_PENTATONIC[(this.barIndex * 3 + stepInBar) % JAZZ_PENTATONIC.length];
        const melMidi = chord.key + 24 + deg;
        if (isTension && this.barIndex % 2 === 1) {
          this._playMutedHorn(time, melMidi, beatDur * 0.9, 0.085);
        } else {
          this._playVibe(time, melMidi, beatDur * 1.15, 0.105);
        }
        this.lastMelStep = rawStep;
      }
    }

    if (stepInBar === 7) {
      this._advanceJazzBar();
    }
    return stepDur;
  }

  _scheduleDisasterStep(time, rawStep) {
    const bpm = 118;
    const stepDur = 60 / bpm / 2; // 8th notes
    const stepInBar = rawStep % 8;
    const key = KEY_CENTERS[this.keyIndex % KEY_CENTERS.length];

    // Pitch-wobbled detuned bass pulse
    const bassPattern = [0, 0, 1, 0, 6, 5, 3, 1];
    const bassMidi = key - 12 + bassPattern[stepInBar];
    this._playWobbleBass(time, bassMidi, stepDur * 0.92, 0.24);

    // Dissonant minor-2nd / tritone stabs
    if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) {
      const stab = [key + 12, key + 13, key + 18, key + 22];
      this._playRhodesChord(time, stab, stepDur * 1.3, 0.06, 2400);
    }

    // Driving alarm-like kick + noise sweep
    if (stepInBar % 2 === 0) {
      this._playSoftKick(time, 0.22);
    }
    if (stepInBar === 0 || stepInBar === 4) {
      this._playDisasterSweep(time, stepDur * 3.5, 0.075);
    }
    if (stepInBar === 2 || stepInBar === 6) {
      this._playBrushSnare(time, stepDur * 0.7, 0.09);
    }

    if (stepInBar === 7) this.barIndex++;
    return stepDur;
  }

  _scheduleArcadeStep(time, rawStep) {
    const flavor = ARCADE_FLAVORS[this.minigameType] || ARCADE_FLAVORS.default;
    const stepDur = 60 / flavor.bpm / 4; // straight 16th notes
    const stepInBar = rawStep % 16;
    const barInLoop = this.barIndex % ARCADE_PROG.length;
    const barRoot = flavor.root + ARCADE_PROG[barInLoop];
    const scale = flavor.scale;

    // 1. Acid 303 resonant saw bass
    const bassActive = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1];
    if (bassActive[stepInBar]) {
      const deg = scale[(stepInBar + barInLoop) % scale.length];
      const octave = stepInBar % 4 === 2 ? 12 : 0;
      const accent = stepInBar === 0 || stepInBar === 6 || stepInBar === 12;
      this._playAcidBass(
        time,
        barRoot + deg + octave - 12,
        stepDur * (accent ? 1.05 : 0.78),
        accent ? 0.2 : 0.14,
        flavor.cutoff * (accent ? 1.3 : 0.9),
        flavor.q,
      );
    }

    // 2. Crisp arcade arpeggiator
    if (stepInBar % 2 === 0) {
      const arpDeg = scale[(stepInBar / 2 + barInLoop * 2) % scale.length];
      this._playArcadeArp(time, barRoot + 12 + arpDeg, stepDur * 1.4, 0.048);
    }

    // 3. Energetic 8-bar retro chiptune lead
    const leadPattern = [0, -1, 2, -1, 4, 3, 2, -1, 5, -1, 4, 2, 0, -1, 3, -1];
    const leadIdx = leadPattern[stepInBar];
    if (leadIdx >= 0 && barInLoop % 2 === 0) {
      const melMidi = barRoot + 24 + scale[leadIdx % scale.length];
      this._playArcadeLead(time, melMidi, stepDur * 1.6, 0.06);
    } else if (barInLoop % 2 === 1 && (stepInBar === 0 || stepInBar === 3 || stepInBar === 8 || stepInBar === 11)) {
      const melMidi = barRoot + 24 + scale[(stepInBar + barInLoop) % scale.length];
      this._playArcadeLead(time, melMidi, stepDur * 2.1, 0.056);
    }

    // 4. Punchy arcade percussion
    if (stepInBar % 4 === 0) {
      this._playArcadeKick(time, 0.26);
    }
    if (stepInBar === 4 || stepInBar === 12) {
      this._playArcadeSnare(time, 0.15);
    }
    if (stepInBar % 2 === 0) {
      this._playArcadeHat(time, stepInBar % 4 === 2 ? 0.055 : 0.032, stepInBar % 4 === 2 ? 0.07 : 0.035);
    }

    if (stepInBar === 15) this.barIndex++;
    return stepDur;
  }

  // ---------- Instrument Synthesizers ----------

  _playUprightBass(t, midi, dur, vol) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(clampFreq(midiToFreq(midi)), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.03);
  }

  _playWobbleBass(t, midi, dur, vol) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    const f = clampFreq(midiToFreq(midi));
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(clampFreq(f * 0.91), t + dur * 0.5);
    osc.frequency.exponentialRampToValueAtTime(clampFreq(f * 1.05), t + dur);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, t);
    lp.Q.value = 5.5;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.03);
  }

  _playRhodesChord(t, midis, dur, vol, cutoff = 1450) {
    const lp = this.ctx.createBiquadFilter();
    const chordGain = this.ctx.createGain();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(clampFreq(cutoff), t);
    lp.frequency.exponentialRampToValueAtTime(clampFreq(cutoff * 0.55), t + dur);
    chordGain.gain.setValueAtTime(0.0001, t);
    chordGain.gain.linearRampToValueAtTime(clampGain(vol), t + 0.02);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(chordGain);
    chordGain.connect(this.sectionGain);

    for (const midi of midis) {
      const f = clampFreq(midiToFreq(midi));
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.connect(lp);
      osc.start(t);
      this._trackVoice(osc, t + dur + 0.03);

      // Soft bell-like 2nd harmonic ping
      const ping = this.ctx.createOscillator();
      const pingG = this.ctx.createGain();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(clampFreq(f * 2), t);
      pingG.gain.setValueAtTime(0.16, t);
      pingG.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.22, dur * 0.5));
      ping.connect(pingG);
      pingG.connect(lp);
      ping.start(t);
      this._trackVoice(ping, t + Math.min(0.25, dur + 0.03));
    }
  }

  _playVibe(t, midi, dur, vol) {
    const f = clampFreq(midiToFreq(midi));
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.03);
  }

  _playMutedHorn(t, midi, dur, vol) {
    const f = clampFreq(midiToFreq(midi));
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, t);
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, t);
    bp.Q.value = 2.6;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.055);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.03);
  }

  _playBrushRide(t, dur, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(6200, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.sectionGain);
    src.start(t);
    this._trackVoice(src, t + dur + 0.02);
  }

  _playBrushSnare(t, dur, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sectionGain);
    src.start(t);
    this._trackVoice(src, t + dur + 0.02);
  }

  _playRimClick(t, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.032);
    g.gain.setValueAtTime(clampGain(vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    osc.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + 0.05);
  }

  _playSoftKick(t, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.14);
    g.gain.setValueAtTime(clampGain(vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    osc.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + 0.21);
  }

  _playDisasterSweep(t, dur, vol) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.5);
    bp.frequency.exponentialRampToValueAtTime(420, t + dur);
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sectionGain);
    src.start(t);
    this._trackVoice(src, t + dur + 0.03);
  }

  _playAcidBass(t, midi, dur, vol, cutoff, q) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(clampFreq(midiToFreq(midi)), t);
    lp.type = 'lowpass';
    lp.Q.value = q;
    lp.frequency.setValueAtTime(clampFreq(cutoff), t);
    lp.frequency.exponentialRampToValueAtTime(clampFreq(Math.max(180, cutoff * 0.16)), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.02);
  }

  _playArcadeArp(t, midi, dur, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(clampFreq(midiToFreq(midi)), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.02);
  }

  _playArcadeLead(t, midi, dur, vol) {
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(clampFreq(midiToFreq(midi)), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(clampGain(vol), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + dur + 0.02);
  }

  _playArcadeKick(t, vol) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(clampGain(vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    g.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + 0.18);
  }

  _playArcadeSnare(t, vol) {
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, t);
      bp.Q.value = 1.1;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(clampGain(vol), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sectionGain);
      src.start(t);
      this._trackVoice(src, t + 0.13);
    }
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.07);
    og.gain.setValueAtTime(clampGain(vol * 0.7), t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(og);
    og.connect(this.sectionGain);
    osc.start(t);
    this._trackVoice(osc, t + 0.1);
  }

  _playArcadeHat(t, vol, dur) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7500, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(clampGain(vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.sectionGain);
    src.start(t);
    this._trackVoice(src, t + dur + 0.02);
  }
}
