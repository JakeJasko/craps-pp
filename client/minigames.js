import * as THREE from 'three';
import {
  createDieMesh,
  createCursedChipFighter,
  createCursedBowlingBall,
  createScreamingPin,
  createGibBurst,
  createSkeletonAsh,
} from './models.js';
import {
  LAUNCH_START,
  LAUNCH_HOOPS,
  LAUNCH_PIN_COORDS,
  LAUNCH_PIN_CENTER_Y,
  LAUNCH_PIN_HIT_RADIUS,
  LAUNCH_HOOP_HIT_RADIUS,
  LAUNCH_SHREDDER_HIT_RADIUS,
  LAUNCH_HOOP_POINTS,
  LAUNCH_SHREDDER_PENALTY,
  launchPinScore,
  launchDistanceScore,
  computeLaunchVelocity,
  stepLaunchMotion,
} from './launchPhysics.js';

// Manages all 5 seamlessly-morphed 3D mini-games inside CrapsScene3D.
export class MinigameDirector {
  constructor(scene3d, audio, { getMyId, getInput, getDrinkMod, sendSync, onFinish, onHudUpdate, onMorphErupt }) {
    this.s = scene3d;
    this.audio = audio;
    this.getMyId = getMyId;
    this.getInput = getInput;
    this.getDrinkMod = getDrinkMod || null;
    this.sendSync = sendSync;
    this.onFinish = onFinish;
    this.onHudUpdate = onHudUpdate;
    this.onMorphErupt = onMorphErupt;
    this.hiccupTimer = 3.8;

    this.group = new THREE.Group();
    this.s.scene.add(this.group);
    this.arenaGroup = new THREE.Group();
    this.group.add(this.arenaGroup);

    this.mg = null;
    this.phase = null;
    this.phaseTime = 0;
    this.morphStage = 'closeup';
    this.rumblePlayed = false;
    this.heroDice = [];
    this.heroBasePos = [];
    this.morphCenter = new THREE.Vector3();
    this.morphRing = null;
    this.morphBall = null;
    this.fighters = [];
    this.remoteState = new Map();
    this.bursts = [];
    this.syncAccum = 0;
    this.finishSent = false;
    this.hudAccum = 0;

    // Game-specific state bags
    this.mitosisDice = [];
    this.mitosisPopStage = 0;
    this.pips = [];
    this.balls = [];
    this.pins = [];
    this.coins = [];
    this.hoops = [];
    this.potato = null;
    this.potatoHolderId = null;
    this.potatoTimer = 5.5;
    this.bumpers = [];
    this.launchState = null;

    this.s.minigameUpdate = (dt, t) => this.update(dt, t);
  }

  clearScene() {
    while (this.arenaGroup.children.length) {
      this.arenaGroup.remove(this.arenaGroup.children[0]);
    }
    for (let i = this.group.children.length - 1; i >= 0; i--) {
      const ch = this.group.children[i];
      if (ch !== this.arenaGroup) this.group.remove(ch);
    }
    this.arenaGroup.visible = true;
    this.heroDice = [];
    this.heroBasePos = [];
    this.morphRing = null;
    this.morphBall = null;
    this.morphStage = 'closeup';
    this.rumblePlayed = false;
    this.fighters = [];
    this.bursts = [];
    this.mitosisDice = [];
    this.pips = [];
    this.balls = [];
    this.pins = [];
    this.coins = [];
    this.hoops = [];
    this.bumpers = [];
    this.potato = null;
    this.launchState = null;
    this.remoteState.clear();

    this.s.cameraOverride = null;
    this.s.setMoodLight(null);
    this.s.setAcidMode(false);
    this.s.setDiceVisible(true);
    this.s.setChipsVisible(true);
    this.s.setAvatarsVisible?.(true);
    this.s.setInteractive(true);
    this.s.tableGroup.rotation.set(0, 0, 0);
    this.s.tableGroup.position.set(0, 0, 0);
  }

  applyMinigameState(mg) {
    if (!mg) {
      this.mg = null;
      this.phase = null;
      this.clearScene();
      return;
    }
    const isNew = !this.mg || this.mg.id !== mg.id;
    const prevPhase = this.phase;
    this.mg = mg;
    this.phase = mg.phase;
    this.phaseTime = 0;

    if (isNew) {
      this.finishSent = false;
      this.setupMinigame(mg);
    }

    if (mg.phase !== prevPhase) {
      if (mg.phase === 'morph') {
        // Fanfare fires when Stage B ('erupt') hits after the close-up rumble.
      } else if (mg.phase === 'playing') {
        this.audio.goHorn();
      } else if (mg.phase === 'outro') {
        this.audio.victoryJingle();
        this.spawnVictoryBurst();
      }
    }
    if (mg.phase !== 'morph') {
      this.activateAcidArena(mg);
    }
  }

  activateAcidArena(mg) {
    this.arenaGroup.visible = true;
    this.s.setAcidMode(true);
    this.s.setChipsVisible(false);
    this.s.setDiceVisible(false);
    this.s.setAvatarsVisible?.(false);
    const moodMap = {
      mitosis: { ambient: 0x50183a, fog: 0x1b0518, accent: 0xff2f7a },
      brawl: { ambient: 0x4d2208, fog: 0x1f0c02, accent: 0xff7b00 },
      bowling: { ambient: 0x2a1452, fog: 0x100526, accent: 0xa84cff },
      launch: { ambient: 0x0a4035, fog: 0x031a16, accent: 0x00f5a0 },
      hotpotato: { ambient: 0x4f4304, fog: 0x1c1702, accent: 0xffea00 },
    };
    this.s.setMoodLight(moodMap[mg.type] || moodMap.mitosis);
    // Keep heroDice visible for mitosis (they become the first clones); hide otherwise after morph
    if (this.morphStage === 'erupt' && mg.type !== 'mitosis') {
      for (const hd of this.heroDice) hd.visible = false;
    }
    if (this.morphRing) this.morphRing.visible = false;
    if (this.morphBall) this.morphBall.visible = false;
  }

  receiveRemoteSync(fromId, payload) {
    if (!this.mg || !fromId || !payload) return;
    this.remoteState.set(fromId, payload);
  }

  spawnBurst(pos, color, count = 16) {
    const b = createGibBurst(color, count);
    b.group.position.copy(pos);
    this.group.add(b.group);
    this.bursts.push(b);
  }

  spawnVictoryBurst() {
    const winnerId = this.mg?.results?.winnerId;
    const w = this.fighters.find((f) => f.id === winnerId) || this.fighters[0];
    if (w) {
      for (let i = 0; i < 3; i++) {
        this.spawnBurst(w.mesh.position.clone().add(new THREE.Vector3((i - 1) * 0.8, 0.8, 0)), w.color, 18);
      }
    }
  }

  setupMinigame(mg) {
    this.clearScene();
    this.s.setInteractive(false);
    this.s.setDiceVisible(false);

    const startsInMorph = mg.phase === 'morph';
    if (startsInMorph) {
      // Keep the table classy & real chips visible for the dramatic dice close-up!
      this.morphStage = 'closeup';
      this.rumblePlayed = false;
      this.arenaGroup.visible = false;
      this.s.setChipsVisible(true);
      this.s.setAcidMode(false);
    } else {
      this.morphStage = 'erupt';
      this.activateAcidArena(mg);
    }

    // Create hero morph dice at exact settled positions showing the exact trigger roll
    const [dp1, dp2] = this.s.getDiceWorldPos();
    this.morphCenter = dp1.clone().add(dp2).multiplyScalar(0.5);
    this.morphCenter.y = 0.28;
    const tr = mg.triggerRoll || { d1: 1, d2: 1 };
    if (startsInMorph) {
      const h1 = createDieMesh(0.58);
      const h2 = createDieMesh(0.58);
      h1.position.copy(dp1);
      h2.position.copy(dp2);
      h1.userData.setValue(tr.d1 || 1);
      h2.userData.setValue(tr.d2 || 1);
      this.group.add(h1, h2);
      this.heroDice = [h1, h2];
      this.heroBasePos = [dp1.clone(), dp2.clone()];

      // Subtle glowing spotlight ring under the settled dice
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.18, 32),
        new THREE.MeshBasicMaterial({ color: 0xe0b24c, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(this.morphCenter.x, 0.035, this.morphCenter.z);
      this.group.add(ring);
      this.morphRing = ring;

      if (mg.type === 'bowling') {
        const mb = createCursedBowlingBall(0.95);
        mb.position.set(this.morphCenter.x, 0.95, this.morphCenter.z);
        mb.scale.setScalar(0.01);
        mb.visible = false;
        this.group.add(mb);
        this.morphBall = mb;
      }
    }

    // Create standing cursed chip fighters for every participant
    const count = mg.participants.length;
    mg.participants.forEach((p, idx) => {
      const mesh = createCursedChipFighter({
        color: p.color,
        name: p.name,
        amount: p.betAmount,
        tier: p.tier,
        scale: mg.type === 'brawl' ? p.scale : 0.92,
      });

      const angle = (idx / Math.max(1, count)) * Math.PI * 2;
      const startPos =
        mg.type === 'bowling'
          ? new THREE.Vector3((idx / Math.max(1, count - 1) - 0.5) * 4.5, 0, 2.3)
          : mg.type === 'launch'
          ? new THREE.Vector3(0, 0, 2.8)
          : mg.type === 'brawl'
          ? new THREE.Vector3(Math.cos(angle) * 2.8, 0, Math.sin(angle) * 1.4)
          : new THREE.Vector3(Math.cos(angle) * 3.4, 0, Math.sin(angle) * 1.9);

      mesh.position.copy(startPos);
      mesh.userData.setStandProgress(0);
      this.arenaGroup.add(mesh);

      const fighterHp = mg.type === 'brawl' ? Math.round(p.hp * 1.45) : p.hp;
      this.fighters.push({
        id: p.id,
        name: p.name,
        color: p.color,
        isBot: p.isBot,
        betAmount: p.betAmount,
        weapon: p.weapon,
        tier: p.tier,
        power: p.power,
        maxHp: fighterHp,
        hp: fighterHp,
        mesh,
        pos: startPos.clone(),
        vel: new THREE.Vector3(),
        facing: 0,
        score: 0,
        kos: 0,
        eliminated: false,
        exploded: false,
        cooldown: 0,
        dashCooldown: 0,
        dashTimer: 0,
        invuln: 0,
        aiTimer: 0,
        aiTarget: new THREE.Vector3(),
        lastHitBy: null,
      });
    });

    // Game-specific world morph setup directly starting from live dice positions
    if (mg.type === 'mitosis') {
      this.mitosisPopStage = 0;
      const d1 = createDieMesh(0.75);
      const d2 = createDieMesh(0.75);
      d1.position.copy(dp1);
      d2.position.copy(dp2);
      d1.userData.setValue(1);
      d2.userData.setValue(1);
      this.arenaGroup.add(d1, d2);
      this.mitosisDice.push(
        { mesh: d1, vel: new THREE.Vector3(1.6, 0, 1.2), phase: 0 },
        { mesh: d2, vel: new THREE.Vector3(-1.5, 0, -1.1), phase: 1.4 },
      );
      this.spawnGoldenPips(6);
    } else if (mg.type === 'brawl') {
      // Electrified arena border ring floating above felt
      const ring = new THREE.Mesh(
        new THREE.BoxGeometry(11.6, 0.14, 5.8),
        new THREE.MeshBasicMaterial({ color: 0xff5500, wireframe: true, transparent: true, opacity: 0.45 }),
      );
      ring.position.y = 0.08;
      this.arenaGroup.add(ring);
      // Giant floating cursed referee die watching from the back
      const refDie = createDieMesh(1.4);
      refDie.position.set(0, 2.5, -3.5);
      refDie.userData.setCursed(true);
      this.arenaGroup.add(refDie);
      this.mitosisDice.push({ mesh: refDie, vel: new THREE.Vector3(), ref: true });
    } else if (mg.type === 'bowling') {
      // Elongated neon bowling lane overlay!
      const lane = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.06, 28),
        new THREE.MeshPhongMaterial({ color: 0x200a3c, shininess: 180, specular: 0xaa66ff }),
      );
      lane.position.set(0, 0.02, -9.5);
      this.arenaGroup.add(lane);
      for (const sx of [-3.75, 3.75]) {
        const gutter = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.18, 28),
          new THREE.MeshBasicMaterial({ color: 0xff2f7a }),
        );
        gutter.position.set(sx, 0.08, -9.5);
        this.arenaGroup.add(gutter);
      }
      // Giant staring bowling ball revving up down-lane
      const bossBall = createCursedBowlingBall(1.25);
      bossBall.position.set(0, 1.25, -18);
      this.arenaGroup.add(bossBall);
      this.balls.push({ mesh: bossBall, z: -18, x: 0, speed: 0, boss: true, curve: 0 });
      // Spawn screaming decorative pins flanking the lane
      for (let i = 0; i < 8; i++) {
        const pin = createScreamingPin();
        pin.position.set((i % 2 === 0 ? -1 : 1) * 3.1, 0, -2 - Math.floor(i / 2) * 3.5);
        this.arenaGroup.add(pin);
        this.pins.push({ mesh: pin, alive: true, decor: true });
      }
    } else if (mg.type === 'launch') {
      // Hide other fighters except local player during cannon launch showcase
      const meId = this.getMyId();
      this.fighters.forEach((f) => {
        f.mesh.visible = f.id === meId || (!this.fighters.some((x) => x.id === meId) && f === this.fighters[0]);
      });
      // Glowing neon catapult ramp
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.25, 4.5),
        new THREE.MeshPhongMaterial({ color: 0x00f5a0, emissive: 0x005c3c, shininess: 180 }),
      );
      ramp.position.set(0, 0.55, 2.6);
      ramp.rotation.x = 0.36;
      this.arenaGroup.add(ramp);

      // Multiplier hoops floating down-course
      for (const h of LAUNCH_HOOPS) {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.45, 0.14, 10, 28),
          new THREE.MeshBasicMaterial({ color: h.color }),
        );
        torus.position.set(h.x, h.y, h.z);
        this.arenaGroup.add(torus);
        this.hoops.push({ mesh: torus, ...h, hit: false });
      }
      // Screaming pin pyramid target
      this.spawnLaunchPins();
      // Spinning red TAX SHREDDER hazard
      const shred = new THREE.Mesh(
        new THREE.TorusGeometry(1.1, 0.22, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff1744 }),
      );
      shred.position.set(2.2, 2.2, -11);
      this.arenaGroup.add(shred);
      this.launchState = {
        shot: 1,
        maxShots: 3,
        subphase: 'aim', // 'aim' | 'flying' | 'reset'
        meter: 0,
        meterDir: 1,
        power: 0.75,
        mult: 1,
        vel: new THREE.Vector3(),
        shredder: shred,
        grounded: false,
        skidTime: 0,
        shredderHit: false,
        wait: 0,
        totalScore: 0,
        spaceWasDown: false,
      };
    } else if (mg.type === 'hotpotato') {
      // Glowing 3-eyed ticking bomb-die!
      this.potato = createDieMesh(0.7);
      this.potato.userData.setCursed(true);
      this.potato.position.set(0, 1.8, 0);
      this.arenaGroup.add(this.potato);
      this.potatoHolderId = this.fighters[0]?.id || null;
      this.potatoTimer = 5.5;

      // Pinball bumpers across the felt
      const bCoords = [
        [-2.8, -1.2],
        [2.8, -1.2],
        [0, 1.1],
      ];
      for (const [bx, bz] of bCoords) {
        const b = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.72, 0.55, 16),
          new THREE.MeshPhongMaterial({ color: 0xff2f7a, emissive: 0x550022, shininess: 180 }),
        );
        b.position.set(bx, 0.28, bz);
        this.arenaGroup.add(b);
        this.bumpers.push({ x: bx, z: bz, r: 0.78, mesh: b });
      }
    }
  }

  spawnLaunchPins() {
    for (const c of LAUNCH_PIN_COORDS) {
      const pin = createScreamingPin();
      pin.position.set(c.x, 0, c.z);
      this.arenaGroup.add(pin);
      this.pins.push({ mesh: pin, alive: true, decor: false });
    }
  }

  spawnGoldenPips(n) {
    for (let i = 0; i < n; i++) {
      const pip = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshPhongMaterial({ color: 0xffea00, emissive: 0x886600, shininess: 220 }),
      );
      pip.position.set((Math.random() - 0.5) * 9.5, 0.42, (Math.random() - 0.5) * 4.8);
      this.group.add(pip);
      this.pips.push({ mesh: pip, alive: true });
    }
  }

  mitosisCloneStep() {
    if (this.mitosisDice.length >= 24) return;
    this.mitosisPopStage++;
    this.audio.mitosisPop(this.mitosisPopStage);
    this.s.addScreenShake(0.18 + this.mitosisPopStage * 0.03);
    const cur = this.mitosisDice.slice();
    const limit = Math.min(cur.length, 24 - cur.length);
    for (let i = 0; i < limit; i++) {
      const parent = cur[i];
      const clone = createDieMesh(Math.max(0.42, 0.75 - this.mitosisPopStage * 0.06));
      clone.position.copy(parent.mesh.position);
      clone.userData.setCursed(true);
      clone.userData.setValue(1);
      this.group.add(clone);
      this.spawnBurst(parent.mesh.position, '#ff2f7a', 6);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 2.2;
      this.mitosisDice.push({
        mesh: clone,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 0, Math.sin(ang) * spd),
        phase: Math.random() * 6,
      });
    }
  }

  getLocalFighter() {
    const meId = this.getMyId();
    return this.fighters.find((f) => f.id === meId) || this.fighters[0];
  }

  finishGame() {
    if (this.finishSent) return;
    this.finishSent = true;
    const scores = {};
    for (const f of this.fighters) {
      scores[f.id] = {
        score: Math.max(0, Math.round(f.score)),
        kos: f.kos,
        eliminated: f.eliminated,
        exploded: f.exploded,
      };
    }
    if (this.onFinish) this.onFinish(scores);
  }

  update(dt, t) {
    // Update particle bursts always
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      for (const p of b.parts) {
        p.vy -= 14 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.z += p.rz * dt;
      }
      if (b.age >= b.maxAge) {
        this.group.remove(b.group);
        this.bursts.splice(i, 1);
      }
    }

    if (!this.mg) return;
    this.phaseTime += dt;

    // 1. MORPH PHASE: Stage A (Close-Up & Rumble on exact rolled dice) -> Stage B (Erupt & Morph!)
    if (this.phase === 'morph') {
      const closeupDur = 1.85;
      const totalDur = Math.max(3.5, this.mg.meta.morphMs / 1000);
      if (this.phaseTime < closeupDur) {
        // Stage A: Macro zoom right onto the settled dice!
        const c = this.morphCenter;
        const rumble = Math.max(0, (this.phaseTime - 0.65) / (closeupDur - 0.65));
        if (rumble > 0 && !this.rumblePlayed) {
          this.rumblePlayed = true;
          this.audio.diceRumble();
        }
        this.heroDice.forEach((hd, i) => {
          const base = this.heroBasePos[i];
          const j = rumble * 0.095;
          hd.position.set(
            base.x + (Math.random() - 0.5) * j,
            base.y + rumble * 0.22 + Math.abs(Math.sin(t * 28 + i)) * rumble * 0.06,
            base.z + (Math.random() - 0.5) * j,
          );
          hd.scale.setScalar(1 + Math.sin(t * 24) * 0.09 * rumble + rumble * 0.14);
          if (rumble > 0.68) hd.userData.setMorphProgress((rumble - 0.68) / 0.32 * 0.45);
        });
        if (this.morphRing) {
          const pulse = 1 + Math.sin(t * (8 + rumble * 24)) * 0.1;
          this.morphRing.scale.setScalar(pulse);
          this.morphRing.material.color.setHex(rumble > 0.35 ? 0xff2f7a : 0xe0b24c);
        }
        if (rumble > 0.2) this.s.addScreenShake(rumble * 0.14);
        this.s.cameraOverride = {
          pos: new THREE.Vector3(c.x + Math.sin(t * 1.1) * 0.22, 2.35 - rumble * 0.25, c.z + 2.65 - rumble * 0.35),
          look: new THREE.Vector3(c.x, 0.26 + rumble * 0.14, c.z),
        };
        return;
      }

      // Crossed into Stage B: ERUPT into acid bowling-alley chaos!
      if (this.morphStage !== 'erupt') {
        this.morphStage = 'erupt';
        this.arenaGroup.visible = true;
        this.s.setChipsVisible(false);
        this.s.setAcidMode(true);
        const moodMap = {
          mitosis: { ambient: 0x50183a, fog: 0x1b0518, accent: 0xff2f7a },
          brawl: { ambient: 0x4d2208, fog: 0x1f0c02, accent: 0xff7b00 },
          bowling: { ambient: 0x2a1452, fog: 0x100526, accent: 0xa84cff },
          launch: { ambient: 0x0a4035, fog: 0x031a16, accent: 0x00f5a0 },
          hotpotato: { ambient: 0x4f4304, fog: 0x1c1702, accent: 0xffea00 },
        };
        this.s.setMoodLight(moodMap[this.mg.type] || moodMap.mitosis);
        if (this.morphRing) this.morphRing.visible = false;
        this.audio.bowlingFanfare();
        this.s.addScreenShake(0.35);
        this.spawnBurst(this.morphCenter, this.mg.meta.accent || '#ff2f7a', 20);
        if (this.mg.type === 'mitosis') {
          // Seamless handoff: heroDice hide while identical mitosisDice take over at exact positions
          for (const hd of this.heroDice) hd.visible = false;
        }
        if (this.mg.type === 'bowling' && this.morphBall) {
          this.morphBall.visible = true;
        }
        if (this.onMorphErupt) this.onMorphErupt(this.mg);
      }

      const p = Math.min(1, (this.phaseTime - closeupDur) / (totalDur - closeupDur));
      for (const f of this.fighters) {
        f.mesh.userData.setStandProgress(Math.min(1, p * 1.4));
        f.mesh.userData.animate(dt, t, 0);
      }

      if (this.mg.type === 'mitosis') {
        for (const d of this.mitosisDice) {
          d.mesh.userData.setMorphProgress(Math.min(1, 0.35 + p));
          d.mesh.position.x += (Math.random() - 0.5) * 0.08 * (1 - p);
          d.mesh.scale.setScalar(1 + Math.sin(t * 26) * 0.14);
        }
        if (p > 0.22 && this.mitosisPopStage === 0) this.mitosisCloneStep();
        if (p > 0.62 && this.mitosisPopStage === 1) this.mitosisCloneStep();
      } else if (this.mg.type === 'bowling' && this.morphBall) {
        this.heroDice.forEach((hd) => {
          hd.position.lerp(this.morphCenter, Math.min(1, dt * 8));
          hd.scale.setScalar(Math.max(0.01, 1 - p * 2.2));
        });
        this.morphBall.scale.setScalar(Math.min(1.25, 0.15 + p * 1.35));
        this.morphBall.position.z = this.morphCenter.z - Math.max(0, p - 0.45) * 18;
        this.morphBall.rotation.x -= dt * 8;
      } else if (this.mg.type === 'brawl' || this.mg.type === 'launch' || this.mg.type === 'hotpotato') {
        this.heroDice.forEach((hd, i) => {
          hd.position.y = 0.5 + p * 2.2;
          hd.rotation.y += dt * 9;
          hd.rotation.x += dt * 7;
          if (this.mg.type === 'hotpotato') {
            hd.position.lerp(this.morphCenter.clone().add(new THREE.Vector3(0, 1.8, 0)), Math.min(1, dt * 5));
          } else {
            hd.position.x += (i === 0 ? -1 : 1) * dt * 0.6;
          }
          hd.scale.setScalar(Math.max(0.01, 1 - Math.max(0, p - 0.5) * 2.1));
        });
      }

      this.s.cameraOverride = {
        pos: new THREE.Vector3(Math.sin(p * 1.2) * 3.5, 2.5 + p * 2.3, 3.0 + p * 4.4),
        look: new THREE.Vector3(0, 0.6, 0),
      };
      return;
    }

    // 2. INTRO / COUNTDOWN: Live cursed diorama idling behind Mario Party card
    if (this.phase === 'intro' || this.phase === 'countdown') {
      for (const f of this.fighters) {
        f.mesh.userData.setStandProgress(1);
        f.mesh.userData.animate(dt, t, 1.5);
        f.mesh.rotation.y = Math.sin(t * 1.2 + f.pos.x) * 0.4;
      }
      for (const d of this.mitosisDice) {
        d.mesh.userData.setCursed(true);
        d.mesh.rotation.y += dt * 1.6;
      }
      if (this.potato) {
        this.potato.rotation.y += dt * 4;
        this.potato.position.y = 2.0 + Math.sin(t * 6) * 0.25;
      }
      this.s.cameraOverride = {
        pos: new THREE.Vector3(Math.sin(t * 0.4) * 5.2, 4.2, 7.2),
        look: new THREE.Vector3(0, 0.8, 0),
      };
      return;
    }

    // 3. OUTRO: Winner slow-mo orbit celebration!
    if (this.phase === 'outro') {
      const winnerId = this.mg?.results?.winnerId;
      const w = this.fighters.find((f) => f.id === winnerId) || this.fighters[0];
      if (w) {
        w.mesh.position.y = Math.abs(Math.sin(t * 9)) * 0.75;
        w.mesh.rotation.y += dt * 4.5;
        this.s.cameraOverride = {
          pos: new THREE.Vector3(w.mesh.position.x + Math.sin(t * 1.8) * 3.8, 2.4, w.mesh.position.z + Math.cos(t * 1.8) * 3.8),
          look: new THREE.Vector3(w.mesh.position.x, 0.9, w.mesh.position.z),
        };
      }
      return;
    }

    // 4. PLAYING PHASE!
    const input = this.getInput() || { x: 0, z: 0, action: false, dash: false };
    const myId = this.getMyId();

    if (this.mg.type === 'mitosis') this.stepMitosis(dt, t, input, myId);
    else if (this.mg.type === 'brawl') this.stepBrawl(dt, t, input, myId);
    else if (this.mg.type === 'bowling') this.stepBowling(dt, t, input, myId);
    else if (this.mg.type === 'launch') this.stepLaunch(dt, t, input, myId);
    else if (this.mg.type === 'hotpotato') this.stepHotPotato(dt, t, input, myId);

    // Sync local player state over WebSocket (~15Hz)
    this.syncAccum += dt;
    const me = this.getLocalFighter();
    if (me && this.syncAccum >= 0.065) {
      this.syncAccum = 0;
      this.sendSync({
        id: me.id,
        x: +me.pos.x.toFixed(2),
        z: +me.pos.z.toFixed(2),
        y: +me.mesh.position.y.toFixed(2),
        ry: +me.mesh.rotation.y.toFixed(2),
        hp: Math.round(me.hp),
        score: Math.round(me.score),
        eliminated: me.eliminated,
      });
    }

    // Update HUD scoreboard (~10Hz)
    this.hudAccum += dt;
    if (this.hudAccum >= 0.1 && this.onHudUpdate) {
      this.hudAccum = 0;
      const timeLeft = Math.max(0, (this.mg.meta.durationMs / 1000) - this.phaseTime);
      this.onHudUpdate({
        type: this.mg.type,
        timeLeft,
        fighters: this.fighters.map((f) => ({
          id: f.id,
          name: f.name,
          color: f.color,
          score: Math.round(f.score),
          hp: Math.round(f.hp),
          maxHp: f.maxHp,
          eliminated: f.eliminated,
          exploded: f.exploded,
          weapon: f.weapon,
          isPotato: this.potatoHolderId === f.id,
        })),
        launch: this.launchState
          ? {
              shot: Math.min(this.launchState.maxShots, this.launchState.shot),
              maxShots: this.launchState.maxShots,
              subphase: this.launchState.subphase,
              meter: this.launchState.meter,
              mult: this.launchState.mult,
            }
          : null,
        potatoTimer: this.mg.type === 'hotpotato' ? this.potatoTimer : null,
        drunkMod: this.getDrinkMod ? this.getDrinkMod() : null,
      });
    }

    if (this.phaseTime >= this.mg.meta.durationMs / 1000) {
      this.finishGame();
    }
  }

  driveFighterMovement(f, input, dt, speed = 5.4, boundsX = 5.8, boundsZ = 2.8, canFallOff = false) {
    if (f.eliminated) return;
    f.cooldown = Math.max(0, f.cooldown - dt);
    f.dashCooldown = Math.max(0, (f.dashCooldown || 0) - dt);
    f.invuln = Math.max(0, f.invuln - dt);
    f.dashTimer = Math.max(0, f.dashTimer - dt);

    let mx = input.x || 0;
    let mz = input.z || 0;
    const isMe = f.id === this.getMyId();
    const dm = isMe && this.getDrinkMod ? this.getDrinkMod() : null;
    if (dm) {
      if (dm.minigameSpeedMult && dm.minigameSpeedMult > 1) {
        speed *= dm.minigameSpeedMult;
      }
      if (dm.buzz >= 2 && !dm.drunkMaster) {
        const swayAngle = Math.sin(performance.now() * 0.0022) * (dm.wobble || 0.4) * 0.34;
        const cs = Math.cos(swayAngle);
        const sn = Math.sin(swayAngle);
        const rx = mx * cs - mz * sn;
        const rz = mx * sn + mz * cs;
        mx = rx;
        mz = rz;
        // Slight drunken drift
        f.vel.x += Math.sin(performance.now() * 0.0017) * (dm.wobble || 0.4) * 1.4 * dt;
        f.vel.z += Math.cos(performance.now() * 0.0014) * (dm.wobble || 0.4) * 1.2 * dt;
      }
      if (dm.buzz >= 2) {
        f.score += dt * (dm.drunkMaster ? 12 : 4 + dm.buzz);
        this.hiccupTimer -= dt;
        if (this.hiccupTimer <= 0) {
          this.hiccupTimer = 3.6 + Math.random() * 2.0;
          const hx = Math.sin(f.facing);
          const hz = Math.cos(f.facing);
          f.vel.x += hx * 7.5;
          f.vel.z += hz * 7.5;
          this.audio.hiccup?.();
          this.spawnBurst(f.pos, '#39ff14', 8);
          for (const other of this.fighters) {
            if (other === f || other.eliminated) continue;
            if (other.pos.distanceTo(f.pos) < 1.9) {
              const dir = other.pos.clone().sub(f.pos).setY(0).normalize();
              other.vel.add(dir.multiplyScalar(9.5));
              f.score += 12;
            }
          }
        }
      } else if (dm.drunkMaster) {
        f.score += dt * 10;
      }
    }
    const mag = Math.hypot(mx, mz);
    if (mag > 1) {
      mx /= mag;
      mz /= mag;
    }

    if (input.dash && f.dashTimer <= 0 && (f.dashCooldown || 0) <= 0) {
      f.dashTimer = 0.2;
      f.dashCooldown = 0.85;
      const dx = mag > 0.1 ? mx : Math.sin(f.facing);
      const dz = mag > 0.1 ? mz : Math.cos(f.facing);
      f.vel.x += dx * 12;
      f.vel.z += dz * 12;
    }

    const mult = f.dashTimer > 0 ? 1.55 : 1;
    f.pos.x += (mx * speed * mult + f.vel.x) * dt;
    f.pos.z += (mz * speed * mult + f.vel.z) * dt;
    f.vel.multiplyScalar(Math.pow(0.015, dt));

    if (mag > 0.15) {
      f.facing = Math.atan2(mx, mz);
      f.mesh.rotation.y = f.facing;
    }

    if (canFallOff === 'electric') {
      const hitX = Math.abs(f.pos.x) > boundsX;
      const hitZ = Math.abs(f.pos.z) > boundsZ;
      if (hitX || hitZ) {
        if (hitX) {
          f.pos.x = Math.sign(f.pos.x) * boundsX;
          f.vel.x *= -0.75;
        }
        if (hitZ) {
          f.pos.z = Math.sign(f.pos.z) * boundsZ;
          f.vel.z *= -0.75;
        }
        if (f.invuln <= 0) {
          f.invuln = 0.35;
          f.hp = Math.max(0, f.hp - 6);
          f.mesh.userData.triggerHit();
          this.spawnBurst(f.pos, '#00e5ff', 10);
          this.audio.hit(2);
          if (f.id === this.getMyId()) this.s.addScreenShake(0.18);
          if (f.hp <= 0) {
            f.eliminated = true;
            this.audio.scream(0.9 + Math.random() * 0.4);
            this.spawnBurst(f.pos, f.color, 22);
            const ash = createSkeletonAsh();
            ash.position.copy(f.pos);
            this.group.add(ash);
            if (f.lastHitBy) {
              const killer = this.fighters.find((x) => x.id === f.lastHitBy);
              if (killer) {
                killer.kos++;
                killer.score += 120;
              }
            }
            f.mesh.visible = false;
          }
        }
      }
    } else if (canFallOff) {
      if (Math.abs(f.pos.x) > boundsX || Math.abs(f.pos.z) > boundsZ) {
        f.eliminated = true;
        f.hp = 0;
        this.audio.scream(0.9 + Math.random() * 0.4);
        this.spawnBurst(f.pos, f.color, 20);
        if (f.lastHitBy) {
          const killer = this.fighters.find((x) => x.id === f.lastHitBy);
          if (killer) {
            killer.kos++;
            killer.score += 120;
          }
        }
        f.mesh.visible = false;
      }
    } else {
      f.pos.x = Math.max(-boundsX, Math.min(boundsX, f.pos.x));
      f.pos.z = Math.max(-boundsZ, Math.min(boundsZ, f.pos.z));
    }

    f.mesh.position.set(f.pos.x, f.mesh.position.y, f.pos.z);
    f.mesh.userData.animate(dt, performance.now() * 0.001, Math.hypot(mx * speed, mz * speed) + f.vel.length());
  }

  applyRemoteOrAI(f, dt, aiFn) {
    const rem = this.remoteState.get(f.id);
    if (!f.isBot && rem) {
      f.pos.x += (rem.x - f.pos.x) * Math.min(1, dt * 12);
      f.pos.z += (rem.z - f.pos.z) * Math.min(1, dt * 12);
      f.mesh.position.set(f.pos.x, rem.y || 0, f.pos.z);
      f.mesh.rotation.y = rem.ry || 0;
      f.hp = rem.hp ?? f.hp;
      f.score = Math.max(f.score, rem.score ?? 0);
      f.eliminated = Boolean(rem.eliminated);
      f.mesh.visible = !f.eliminated;
      f.mesh.userData.animate(dt, performance.now() * 0.001, 2.5);
      return true;
    }
    if (f.isBot && aiFn) {
      aiFn();
      return true;
    }
    return false;
  }

  // ---- GAME 1: SNAKE EYES MITOSIS ----
  stepMitosis(dt, t, input, myId) {
    // Trigger mitosis waves every 3.5s up to 24 bouncing eyeball dice!
    const wantedStage = Math.min(4, Math.floor(this.phaseTime / 3.2) + 2);
    if (wantedStage > this.mitosisPopStage) this.mitosisCloneStep();

    // Gently tilt table for psychedelic acid feeling
    this.s.tableGroup.rotation.z = Math.sin(t * 1.4) * 0.04;
    this.s.tableGroup.rotation.x = Math.cos(t * 1.1) * 0.03;

    // Move bouncing eyeball dice
    for (const d of this.mitosisDice) {
      d.mesh.position.x += d.vel.x * dt;
      d.mesh.position.z += d.vel.z * dt;
      if (Math.abs(d.mesh.position.x) > 6.2) {
        d.vel.x *= -1;
        d.mesh.position.x = Math.sign(d.mesh.position.x) * 6.2;
      }
      if (Math.abs(d.mesh.position.z) > 2.95) {
        d.vel.z *= -1;
        d.mesh.position.z = Math.sign(d.mesh.position.z) * 2.95;
      }
      d.mesh.position.y = 0.38 + Math.abs(Math.sin(t * 7 + d.phase)) * 0.9;
      d.mesh.rotation.y += dt * 4.2;
      d.mesh.rotation.x += dt * 2.5;
    }

    // Golden pips bobbing
    let alivePips = 0;
    for (const p of this.pips) {
      if (!p.alive) continue;
      alivePips++;
      p.mesh.rotation.y += dt * 3;
      p.mesh.position.y = 0.45 + Math.sin(t * 5 + p.mesh.position.x) * 0.14;
    }
    if (alivePips < 3) this.spawnGoldenPips(4);

    for (const f of this.fighters) {
      if (f.eliminated) continue;
      if (f.id === myId || (!this.fighters.some((x) => x.id === myId) && f === this.fighters[0])) {
        this.driveFighterMovement(f, input, dt, 5.6, 6.2, 3.0);
        if (input.action && f.cooldown <= 0) {
          f.cooldown = 0.45;
          f.mesh.userData.triggerSwing();
          this.audio.hit(1);
          for (const other of this.fighters) {
            if (other === f || other.eliminated) continue;
            if (other.pos.distanceTo(f.pos) < 1.7) {
              const dir = other.pos.clone().sub(f.pos).normalize();
              other.vel.add(dir.multiplyScalar(11));
              f.score += 15;
            }
          }
        }
      } else {
        this.applyRemoteOrAI(f, dt, () => {
          // AI chases nearest golden pip while dodging closest die
          let target = new THREE.Vector3(Math.sin(t + f.name.length) * 3, 0, Math.cos(t) * 1.5);
          const pip = this.pips.find((x) => x.alive);
          if (pip) target.copy(pip.mesh.position);
          const dir = target.sub(f.pos).setY(0).normalize();
          this.driveFighterMovement(f, { x: dir.x, z: dir.z, dash: Math.random() < 0.01 }, dt, 4.4, 6.2, 3.0);
        });
      }

      // Collect pips
      for (const p of this.pips) {
        if (!p.alive) continue;
        if (f.pos.distanceTo(p.mesh.position) < 0.9) {
          p.alive = false;
          this.group.remove(p.mesh);
          f.score += 35;
          this.audio.collect();
          this.spawnBurst(p.mesh.position, '#ffea00', 8);
        }
      }

      // Collide with cursed eyeball dice!
      if (f.invuln <= 0) {
        for (const d of this.mitosisDice) {
          if (d.mesh.position.y < 1.0 && f.pos.distanceTo(new THREE.Vector3(d.mesh.position.x, 0, d.mesh.position.z)) < 0.72) {
            f.invuln = 1.0;
            f.hp = Math.max(0, f.hp - 22);
            f.score = Math.max(0, f.score - 10);
            const push = f.pos.clone().sub(d.mesh.position).setY(0).normalize();
            f.vel.add(push.multiplyScalar(10));
            f.mesh.userData.triggerHit();
            this.audio.splat();
            this.spawnBurst(f.pos, '#ff2244', 10);
            if (f.id === myId) this.s.addScreenShake(0.28);
            break;
          }
        }
      }
      f.score += dt * 6; // survival points
    }

    this.s.cameraOverride = {
      pos: new THREE.Vector3(0, 8.2, 7.5),
      look: new THREE.Vector3(0, 0.2, 0.2),
    };
  }

  // ---- GAME 2: CHIP DEATHMATCH BRAWL ----
  stepBrawl(dt, t, input, myId) {
    const refDie = this.mitosisDice[0]?.mesh;
    if (refDie) {
      refDie.rotation.y = Math.sin(t * 1.4) * 0.6;
      refDie.position.y = 2.5 + Math.sin(t * 3.5) * 0.25;
    }

    const performAttack = (f) => {
      f.cooldown = Math.max(0.28, 0.56 - f.tier * 0.04);
      f.mesh.userData.triggerSwing();
      if (f.tier >= 4) this.audio.chainsawRev();
      else this.audio.hit(f.tier);

      for (const other of this.fighters) {
        if (other === f || other.eliminated || other.invuln > 0) continue;
        const reach = 1.65 + f.tier * 0.22;
        if (other.pos.distanceTo(f.pos) < reach) {
          const missing = 1 - other.hp / other.maxHp;
          const kb = (4.2 + f.power * 2.2) * (0.7 + missing * 1.15);
          const dir = other.pos.clone().sub(f.pos).setY(0).normalize();
          other.vel.add(dir.multiplyScalar(kb));
          other.hp = Math.max(0, other.hp - Math.round(9 * f.power));
          other.invuln = 0.34;
          other.lastHitBy = f.id;
          other.mesh.userData.triggerHit();
          f.score += Math.round(25 * f.power);
          this.spawnBurst(other.pos, other.color, 12);
          this.audio.splat();
          if (f.id === myId || other.id === myId) this.s.addScreenShake(0.24);
          if (other.hp <= 0) {
            other.eliminated = true;
            other.mesh.visible = false;
            f.kos++;
            f.score += 120;
            this.audio.scream(1.2);
            const ash = createSkeletonAsh();
            ash.position.copy(other.pos);
            this.group.add(ash);
          }
        }
      }
    };

    for (const f of this.fighters) {
      if (f.eliminated) continue;
      if (f.id === myId || (!this.fighters.some((x) => x.id === myId) && f === this.fighters[0])) {
        this.driveFighterMovement(f, input, dt, 5.2, 5.8, 2.9, 'electric');
        if (input.action && f.cooldown <= 0) performAttack(f);
      } else {
        this.applyRemoteOrAI(f, dt, () => {
          const foes = this.fighters.filter((x) => x !== f && !x.eliminated);
          if (!foes.length) return;
          foes.sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos));
          const target = foes[0];
          const dir = target.pos.clone().sub(f.pos).setY(0).normalize();
          const dist = target.pos.distanceTo(f.pos);
          this.driveFighterMovement(f, { x: dir.x, z: dir.z, dash: dist > 2.2 && Math.random() < 0.03 }, dt, 4.1, 5.8, 2.9, 'electric');
          if (dist < 1.9 && f.cooldown <= 0 && Math.random() < 0.14) performAttack(f);
        });
      }
    }

    const alive = this.fighters.filter((f) => !f.eliminated);
    if (alive.length <= 1) {
      if (alive[0]) alive[0].score += 100;
      this.finishGame();
    }

    this.s.cameraOverride = {
      pos: new THREE.Vector3(0, 6.2, 7.6),
      look: new THREE.Vector3(0, 0.5, 0),
    };
  }

  // ---- GAME 3: CURSED BOWLING BALL MASSACRE ----
  stepBowling(dt, t, input, myId) {
    // Spawn bowling ball waves every ~1.7s
    if (this.balls.filter((b) => !b.boss).length < 4 && Math.random() < dt * 1.45) {
      const ball = createCursedBowlingBall(0.95);
      const laneX = (Math.random() - 0.5) * 5.6;
      ball.position.set(laneX, 0.95, -20);
      this.group.add(ball);
      this.balls.push({
        mesh: ball,
        x: laneX,
        z: -20,
        speed: 10.5 + Math.min(8, this.phaseTime * 0.45),
        curve: (Math.random() - 0.5) * 1.2,
      });
    }

    // Spawn spilled gold chips to snatch
    if (this.coins.length < 4 && Math.random() < dt * 1.2) {
      const c = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14),
        new THREE.MeshPhongMaterial({ color: 0xffd700, emissive: 0x664400, shininess: 220 }),
      );
      c.rotation.x = Math.PI / 2;
      c.position.set((Math.random() - 0.5) * 5.2, 0.5, -18);
      this.group.add(c);
      this.coins.push({ mesh: c, alive: true });
    }

    // Advance bowling balls toward camera!
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.boss) {
        b.mesh.position.y = 1.25 + Math.abs(Math.sin(t * 4)) * 0.3;
        b.mesh.rotation.x += dt * 4;
        continue;
      }
      b.z += b.speed * dt;
      b.x += Math.sin(t * 2 + b.z * 0.25) * b.curve * dt;
      b.mesh.position.set(b.x, 0.95, b.z);
      b.mesh.rotation.x += b.speed * dt * 0.85;
      if (b.z > 6) {
        this.group.remove(b.mesh);
        this.balls.splice(i, 1);
      }
    }

    // Advance spilled coins
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.mesh.position.z += 7.5 * dt;
      c.mesh.rotation.z += dt * 5;
      if (!c.alive || c.mesh.position.z > 6) {
        this.group.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }

    for (const f of this.fighters) {
      if (f.eliminated) continue;
      if (f.id === myId || (!this.fighters.some((x) => x.id === myId) && f === this.fighters[0])) {
        this.driveFighterMovement(f, { ...input, dash: input.action || input.dash }, dt, 5.8, 3.2, 2.9);
      } else {
        this.applyRemoteOrAI(f, dt, () => {
          const danger = this.balls.find((b) => !b.boss && b.z > -10 && Math.abs(b.x - f.pos.x) < 1.35);
          const dodgeX = danger ? (f.pos.x > danger.x ? 1 : -1) : Math.sin(t * 1.3 + f.name.length) * 0.5;
          this.driveFighterMovement(f, { x: dodgeX, z: 0 }, dt, 4.5, 3.2, 2.9);
        });
      }
      f.score += dt * 10;

      // Coin snatch
      for (const c of this.coins) {
        if (c.alive && f.pos.distanceTo(new THREE.Vector3(c.mesh.position.x, 0, c.mesh.position.z)) < 0.95) {
          c.alive = false;
          f.score += 45;
          this.audio.collect();
          this.spawnBurst(c.mesh.position, '#ffd700', 8);
        }
      }

      // Bowling ball strike!
      if (f.invuln <= 0) {
        for (const b of this.balls) {
          if (b.boss) continue;
          if (f.pos.distanceTo(new THREE.Vector3(b.x, 0, b.z)) < 1.15) {
            f.invuln = 1.2;
            f.hp = Math.max(0, f.hp - 34);
            f.score = Math.max(0, f.score - 20);
            f.vel.z += 9;
            f.mesh.userData.triggerHit();
            this.audio.bowlingStrike();
            this.spawnBurst(f.pos, '#a84cff', 18);
            this.s.addScreenShake(0.42);
            if (f.hp <= 0) {
              f.eliminated = true;
              f.mesh.visible = false;
            }
            break;
          }
        }
      }
    }

    this.s.cameraOverride = {
      pos: new THREE.Vector3(0, 4.6, 8.2),
      look: new THREE.Vector3(0, 0.9, -4.5),
    };
  }

  // ---- GAME 4: ACID CHIP LAUNCH ----
  stepLaunch(dt, t, input, myId) {
    const ls = this.launchState;
    if (!ls) return;
    const me = this.getLocalFighter();
    if (!me) return;

    ls.shredder.rotation.z += dt * 5;
    ls.shredder.position.x = Math.sin(t * 2.1) * 3.1;

    const actionEdge = input.action && !ls.spaceWasDown;
    ls.spaceWasDown = Boolean(input.action);

    if (ls.subphase === 'aim') {
      ls.meter += ls.meterDir * dt * 1.65;
      if (ls.meter >= 1) {
        ls.meter = 1;
        ls.meterDir = -1;
      } else if (ls.meter <= 0) {
        ls.meter = 0;
        ls.meterDir = 1;
      }
      me.pos.set(LAUNCH_START.x, LAUNCH_START.y, LAUNCH_START.z);
      me.mesh.position.copy(me.pos);
      me.mesh.rotation.y = Math.PI;
      this.s.cameraOverride = {
        pos: new THREE.Vector3(2.8, 3.6, 7.6),
        look: new THREE.Vector3(0, 2.0, -6),
      };
      if (actionEdge) {
        ls.power = ls.meter;
        ls.mult = 1;
        ls.grounded = false;
        ls.skidTime = 0;
        ls.shredderHit = false;
        const lv = computeLaunchVelocity(ls.meter);
        ls.vel.set(lv.x, lv.y, lv.z);
        ls.subphase = 'flying';
        this.audio.goHorn();
        this.spawnBurst(me.pos, '#00f5a0', 12);
      }
    } else if (ls.subphase === 'flying') {
      // Mid-air steering, W/S pitch, and ground bowling skid
      const { justLanded, finished } = stepLaunchMotion(me.pos, ls.vel, ls, input, dt);
      me.mesh.position.copy(me.pos);
      me.mesh.rotation.x -= dt * (ls.grounded ? 12 : 8);
      if (justLanded) {
        this.spawnBurst(me.pos, '#00f5a0', 8);
      }

      // Check multiplier hoops
      for (const h of this.hoops) {
        if (
          !h.hit &&
          Math.hypot(me.pos.x - h.x, me.pos.y - h.y, me.pos.z - h.z) < LAUNCH_HOOP_HIT_RADIUS
        ) {
          h.hit = true;
          ls.mult = +(ls.mult + h.bonus).toFixed(2);
          me.score += LAUNCH_HOOP_POINTS;
          this.audio.collect();
          this.spawnBurst(h.mesh.position, '#00f5a0', 14);
        }
      }
      // Check screaming pins (measured from pin center height)
      for (const p of this.pins) {
        if (!p.alive) continue;
        const pp = p.mesh.position;
        const dist = Math.hypot(
          me.pos.x - pp.x,
          me.pos.y - (pp.y + LAUNCH_PIN_CENTER_Y),
          me.pos.z - pp.z,
        );
        if (dist < LAUNCH_PIN_HIT_RADIUS) {
          p.alive = false;
          me.score += launchPinScore(ls.mult);
          this.audio.bowlingStrike();
          this.spawnBurst(pp, '#ffffff', 10);
          p.mesh.parent?.remove(p.mesh);
        }
      }
      // Check TAX SHREDDER (at most once per shot)
      if (!ls.shredderHit) {
        const sp = ls.shredder.position;
        if (Math.hypot(me.pos.x - sp.x, me.pos.y - sp.y, me.pos.z - sp.z) < LAUNCH_SHREDDER_HIT_RADIUS) {
          ls.shredderHit = true;
          me.score = Math.max(0, me.score - LAUNCH_SHREDDER_PENALTY);
          this.audio.splat();
          this.s.addScreenShake(0.35);
          this.spawnBurst(sp, '#ff1744', 12);
        }
      }

      this.s.cameraOverride = {
        pos: new THREE.Vector3(me.pos.x * 0.4, Math.max(2.5, me.pos.y + 2.2), me.pos.z + 6.5),
        look: new THREE.Vector3(me.pos.x, me.pos.y, me.pos.z - 5),
      };

      if (finished) {
        ls.subphase = 'reset';
        ls.wait = 0.65;
        me.score += launchDistanceScore(me.pos.z, ls.mult);
        this.audio.explosion();
        this.spawnBurst(me.pos, me.color, 16);
      }
    } else if (ls.subphase === 'reset') {
      ls.wait -= dt;
      if (ls.wait <= 0) {
        ls.shot++;
        if (ls.shot > ls.maxShots) {
          // Give bots competitive scores before finishing
          for (const f of this.fighters) {
            if (f !== me && f.isBot) f.score = 90 + Math.floor(Math.random() * 190);
          }
          this.finishGame();
        } else {
          ls.subphase = 'aim';
          ls.mult = 1;
          ls.grounded = false;
          ls.skidTime = 0;
          ls.shredderHit = false;
          ls.vel.set(0, 0, 0);
          me.mesh.rotation.set(0, Math.PI, 0);
          for (const h of this.hoops) h.hit = false;
          if (this.pins.length > 0 && this.pins.every((p) => !p.alive)) {
            this.pins = [];
            this.spawnLaunchPins();
          }
        }
      }
    }
  }

  // ---- GAME 5: HOT POTATO CURSED DIE ----
  stepHotPotato(dt, t, input, myId) {
    this.potatoTimer -= dt;
    const holder = this.fighters.find((f) => f.id === this.potatoHolderId && !f.eliminated);
    if (!holder) {
      const next = this.fighters.find((f) => !f.eliminated);
      this.potatoHolderId = next?.id || null;
    }

    for (const b of this.bumpers) {
      b.mesh.scale.setScalar(1 + Math.sin(t * 8 + b.x) * 0.06);
    }

    for (const f of this.fighters) {
      if (f.eliminated) continue;
      const isHolder = f.id === this.potatoHolderId;
      const spd = isHolder ? 6.2 : 5.0; // Holder gets adrenaline boost!

      if (f.id === myId || (!this.fighters.some((x) => x.id === myId) && f === this.fighters[0])) {
        this.driveFighterMovement(f, { ...input, dash: input.action || input.dash }, dt, spd, 5.8, 2.9);
      } else {
        this.applyRemoteOrAI(f, dt, () => {
          const others = this.fighters.filter((x) => x !== f && !x.eliminated);
          if (!others.length) return;
          let dir;
          if (isHolder) {
            others.sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos));
            dir = others[0].pos.clone().sub(f.pos).setY(0).normalize();
          } else {
            const hPos = holder ? holder.pos : new THREE.Vector3();
            dir = f.pos.clone().sub(hPos).setY(0).normalize();
          }
          this.driveFighterMovement(f, { x: dir.x, z: dir.z, dash: isHolder && Math.random() < 0.03 }, dt, spd * 0.85, 5.8, 2.9);
        });
      }

      // Pinball bumper bounces
      for (const b of this.bumpers) {
        const d = Math.hypot(f.pos.x - b.x, f.pos.z - b.z);
        if (d < b.r + 0.4) {
          const nx = (f.pos.x - b.x) / (d || 1);
          const nz = (f.pos.z - b.z) / (d || 1);
          f.vel.x += nx * 12;
          f.vel.z += nz * 12;
          this.audio.hit(2);
        }
      }

      if (!isHolder) f.score += dt * 10;
    }

    // Tag-pass the ticking cursed die!
    if (holder && this.potato) {
      this.potato.position.set(holder.pos.x, 1.85 + Math.sin(t * 16) * 0.14, holder.pos.z);
      this.potato.rotation.y += dt * (4 + (5.5 - this.potatoTimer) * 3);
      const pulse = 1 + Math.sin(t * (12 + (5.5 - this.potatoTimer) * 6)) * 0.18;
      this.potato.scale.setScalar(pulse);

      if (holder.invuln <= 0) {
        for (const other of this.fighters) {
          if (other === holder || other.eliminated || other.invuln > 0) continue;
          if (other.pos.distanceTo(holder.pos) < 1.15) {
            this.potatoHolderId = other.id;
            other.invuln = 0.75;
            holder.invuln = 0.75;
            holder.score += 30;
            this.audio.mitosisPop(3);
            this.spawnBurst(other.pos, '#ffea00', 10);
            break;
          }
        }
      }
    }

    // BOOM!
    if (this.potatoTimer <= 0) {
      if (holder) {
        holder.exploded = true;
        holder.eliminated = true;
        holder.hp = 0;
        holder.mesh.visible = false;
        this.audio.explosion();
        this.audio.scream(1.1);
        this.s.addScreenShake(0.65);
        this.spawnBurst(holder.pos, '#ff3300', 26);
        const ash = createSkeletonAsh();
        ash.position.copy(holder.pos);
        this.group.add(ash);
      }
      const alive = this.fighters.filter((f) => !f.eliminated);
      if (alive.length <= 1) {
        if (alive[0]) alive[0].score += 100;
        this.finishGame();
      } else {
        this.potatoHolderId = alive[Math.floor(Math.random() * alive.length)].id;
        this.potatoTimer = 5.0;
      }
    }

    this.s.cameraOverride = {
      pos: new THREE.Vector3(0, 7.6, 7.2),
      look: new THREE.Vector3(0, 0.4, 0),
    };
  }
}
