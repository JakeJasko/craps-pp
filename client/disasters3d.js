import * as THREE from 'three';
import { ZONE_MAP, normalizeChipZoneKey, createGibBurst, createSkeletonAsh } from './models.js';

// Drives real-time 3D natural disaster animations directly on the live craps table.
export class DisasterDirector {
  constructor(scene3d) {
    this.s = scene3d;
    this.fxGroup = new THREE.Group();
    this.s.scene.add(this.fxGroup);
    this.active = null;
    this.bursts = [];
    this.tempObjects = [];
  }

  zonePos(key) {
    const z = ZONE_MAP[normalizeChipZoneKey(key || 'field')] || ZONE_MAP.field;
    return new THREE.Vector3(z.x, 0.1, z.z);
  }

  clearFX() {
    while (this.fxGroup.children.length) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    this.bursts = [];
    this.tempObjects = [];
    this.s.tableGroup.position.set(0, 0, 0);
    this.s.tableGroup.rotation.set(0, 0, 0);
    this.s.setMoodLight(null);
    this.s.setAcidMode(false);
  }

  play(disaster) {
    if (!disaster) return;
    this.clearFX();
    this.s.setAcidMode(true);
    const kind = disaster.kind;
    this.active = {
      disaster,
      kind,
      elapsed: 0,
      duration: kind === 'earthquake' ? 3.8 : kind === 'tornado' ? 4.0 : 3.6,
      hitDone: false,
      movers: [],
    };

    // Spawn flying/surfing ghost chips for every move/swap/blast effect!
    for (const eff of disaster.effects || []) {
      if (eff.type === 'move' || eff.type === 'swap' || eff.type === 'blast') {
        const from = this.zonePos(eff.fromKey);
        const to = this.zonePos(eff.toKey);
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.14, 18),
          new THREE.MeshPhongMaterial({ color: eff.color || '#ffd166', shininess: 160 }),
        );
        disc.position.copy(from);
        this.fxGroup.add(disc);
        this.active.movers.push({ mesh: disc, from, to, delay: Math.random() * 0.45, type: eff.type });
      }
      if (eff.type === 'mutate') {
        const pos = this.zonePos(eff.fromKey);
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 16, 16),
          new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.45 }),
        );
        glow.position.copy(pos);
        glow.position.y = 0.4;
        this.fxGroup.add(glow);
        this.tempObjects.push({ mesh: glow, kind: 'pulse' });
      }
      if (eff.type === 'bonus') {
        const pos = new THREE.Vector3((Math.random() - 0.5) * 6, 0.2, (Math.random() - 0.5) * 3);
        const burst = createGibBurst('#ffd700', 10);
        burst.group.position.copy(pos);
        this.fxGroup.add(burst.group);
        this.bursts.push(burst);
      }
    }

    if (kind === 'flood') {
      this.s.setMoodLight({ ambient: 0x2c6e91, fog: 0x0b2a3c, accent: 0x00d9ff });
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(15.5, 0.85, 8.2, 24, 1, 12),
        new THREE.MeshPhongMaterial({
          color: 0x00b4d8,
          transparent: true,
          opacity: 0.58,
          shininess: 220,
          specular: 0xffffff,
        }),
      );
      water.position.set((disaster.direction || 1) * -10, 0.28, 0);
      this.fxGroup.add(water);
      this.active.water = water;
    } else if (kind === 'lightning') {
      this.s.setMoodLight({ ambient: 0x26293d, fog: 0x0b0c18, accent: 0xfff59d });
      const target = this.zonePos(disaster.craterKey || 'field');
      const boltGroup = new THREE.Group();
      const boltMat = new THREE.MeshBasicMaterial({ color: 0xfff8b0 });
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.8, 6), boltMat);
        seg.position.set(
          target.x + (i % 2 === 0 ? 0.35 : -0.35) * (1 - i * 0.1),
          1 + i * 1.45,
          target.z + (Math.random() - 0.5) * 0.3,
        );
        seg.rotation.z = i % 2 === 0 ? 0.38 : -0.38;
        boltGroup.add(seg);
      }
      this.fxGroup.add(boltGroup);
      this.active.bolt = boltGroup;
      this.active.target = target;
      const flash = new THREE.PointLight(0xffffff, 18, 18);
      flash.position.set(target.x, 2.5, target.z);
      this.fxGroup.add(flash);
      this.active.flash = flash;
    } else if (kind === 'tornado') {
      this.s.setMoodLight({ ambient: 0x454f57, fog: 0x1a2024, accent: 0xa6ffcb });
      const funnel = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const r = 0.35 + i * 0.24;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.08 + i * 0.015, 8, 22),
          new THREE.MeshPhongMaterial({
            color: i % 2 === 0 ? 0x9aa5b1 : 0x52606d,
            transparent: true,
            opacity: 0.65,
          }),
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.25 + i * 0.52;
        funnel.add(ring);
      }
      funnel.position.set(-7.5, 0, 0);
      this.fxGroup.add(funnel);
      this.active.funnel = funnel;
    } else if (kind === 'earthquake') {
      this.s.setMoodLight({ ambient: 0x6b4f3a, fog: 0x24160e, accent: 0xffaa44 });
    } else if (kind === 'acid_rain') {
      this.s.setMoodLight({ ambient: 0x245e20, fog: 0x0a2109, accent: 0x39ff14 });
      const drops = [];
      const dropGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.65, 4);
      const dropMat = new THREE.MeshBasicMaterial({ color: 0x66ff33 });
      for (let i = 0; i < 85; i++) {
        const m = new THREE.Mesh(dropGeo, dropMat);
        m.position.set((Math.random() - 0.5) * 16, Math.random() * 9, (Math.random() - 0.5) * 9);
        this.fxGroup.add(m);
        drops.push(m);
      }
      this.active.drops = drops;
    } else if (kind === 'meteor') {
      this.s.setMoodLight({ ambient: 0x6e2b1d, fog: 0x240905, accent: 0xff4d00 });
      const target = this.zonePos(disaster.craterKey || 'field');
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.95, 1),
        new THREE.MeshPhongMaterial({
          color: 0x42211b,
          emissive: 0xff3c00,
          emissiveIntensity: 0.85,
          flatShading: true,
        }),
      );
      rock.position.set(target.x + 8, 12, target.z - 5);
      this.fxGroup.add(rock);
      this.active.meteor = rock;
      this.active.target = target;
    }
  }

  update(dt) {
    // Update active gib bursts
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
        this.fxGroup.remove(b.group);
        this.bursts.splice(i, 1);
      }
    }

    for (const obj of this.tempObjects) {
      if (obj.kind === 'pulse') {
        const s = 1 + Math.sin(performance.now() * 0.015) * 0.25;
        obj.mesh.scale.setScalar(s);
      }
    }

    if (!this.active) return;
    const a = this.active;
    a.elapsed += dt;
    const p = Math.min(1, a.elapsed / a.duration);

    // Move surfing/flying chips
    for (const m of a.movers) {
      const local = Math.max(0, Math.min(1, (a.elapsed - m.delay) / 1.35));
      m.mesh.position.lerpVectors(m.from, m.to, local);
      if (a.kind === 'tornado') {
        const swirl = (1 - local) * Math.sin(local * Math.PI) * 2.2;
        m.mesh.position.y = 0.2 + Math.sin(local * Math.PI) * 3.1;
        m.mesh.position.x += Math.cos(local * 18) * swirl * 0.45;
        m.mesh.position.z += Math.sin(local * 18) * swirl * 0.45;
        m.mesh.rotation.x += dt * 10;
      } else {
        m.mesh.position.y = 0.14 + Math.sin(local * Math.PI) * (a.kind === 'flood' ? 0.65 : 1.5);
        m.mesh.rotation.z += dt * 4;
      }
      m.mesh.visible = local < 1;
    }

    if (a.kind === 'flood' && a.water) {
      const dir = a.disaster.direction || 1;
      a.water.position.x = dir * (-13 + p * 26);
      a.water.position.y = 0.3 + Math.sin(a.elapsed * 9) * 0.08;
      a.water.material.opacity = Math.sin(p * Math.PI) * 0.62;
    } else if (a.kind === 'lightning' && a.bolt) {
      a.bolt.visible = a.elapsed < 0.75 && Math.floor(a.elapsed * 24) % 2 === 0;
      if (a.flash) a.flash.intensity = Math.max(0, (1 - a.elapsed / 0.55) * 22);
      if (!a.hitDone && a.elapsed > 0.12) {
        a.hitDone = true;
        this.s.addScreenShake(0.42);
        const ash = createSkeletonAsh();
        ash.position.copy(a.target);
        this.fxGroup.add(ash);
        const burst = createGibBurst('#fff176', 16);
        burst.group.position.copy(a.target);
        this.fxGroup.add(burst.group);
        this.bursts.push(burst);
      }
    } else if (a.kind === 'tornado' && a.funnel) {
      a.funnel.position.x = -7.5 + p * 15;
      a.funnel.position.z = Math.sin(p * Math.PI * 3) * 1.9;
      a.funnel.rotation.y += dt * 12;
      a.funnel.children.forEach((r, idx) => {
        r.position.x = Math.sin(a.elapsed * 10 + idx) * 0.18;
      });
      this.s.addScreenShake(0.12);
    } else if (a.kind === 'earthquake') {
      const intensity = Math.sin(p * Math.PI) * 0.32;
      this.s.tableGroup.position.x = (Math.random() - 0.5) * intensity * 1.8;
      this.s.tableGroup.position.z = (Math.random() - 0.5) * intensity * 1.2;
      this.s.tableGroup.rotation.z = (Math.random() - 0.5) * intensity * 0.08;
      this.s.addScreenShake(intensity * 0.65);
    } else if (a.kind === 'acid_rain' && a.drops) {
      for (const d of a.drops) {
        d.position.y -= 13 * dt;
        if (d.position.y < 0) d.position.y = 8.5 + Math.random() * 2;
      }
    } else if (a.kind === 'meteor' && a.meteor) {
      const fall = Math.min(1, a.elapsed / 0.65);
      if (fall < 1) {
        a.meteor.position.set(
          a.target.x + (1 - fall) * 8,
          12 * (1 - fall) + 0.5,
          a.target.z - (1 - fall) * 5,
        );
        a.meteor.rotation.x += dt * 6;
        a.meteor.rotation.y += dt * 8;
      } else if (!a.hitDone) {
        a.hitDone = true;
        a.meteor.visible = false;
        this.s.addScreenShake(0.65);
        // Smoking crater + glowing shockwave ring
        const crater = new THREE.Mesh(
          new THREE.CircleGeometry(1.15, 24),
          new THREE.MeshBasicMaterial({ color: 0x160906, transparent: true, opacity: 0.9 }),
        );
        crater.rotation.x = -Math.PI / 2;
        crater.position.set(a.target.x, 0.03, a.target.z);
        this.fxGroup.add(crater);
        const shock = new THREE.Mesh(
          new THREE.TorusGeometry(0.4, 0.12, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0.9 }),
        );
        shock.rotation.x = -Math.PI / 2;
        shock.position.set(a.target.x, 0.16, a.target.z);
        this.fxGroup.add(shock);
        this.active.shock = shock;
        const burst = createGibBurst('#ff5500', 22);
        burst.group.position.copy(a.target);
        this.fxGroup.add(burst.group);
        this.bursts.push(burst);
      } else if (a.shock) {
        const sp = (a.elapsed - 0.65) / 0.9;
        a.shock.scale.setScalar(1 + sp * 11);
        a.shock.material.opacity = Math.max(0, 1 - sp);
      }
    }

    if (p >= 1) {
      this.clearFX();
      this.active = null;
    }
  }
}
