import * as THREE from 'three';
import {
  FELT_W,
  FELT_D,
  BET_ZONES,
  ZONE_MAP,
  normalizeChipZoneKey,
  createFeltTexture,
  createCarpetTexture,
  createClassyCarpetTexture,
  createDieMesh,
  createChipStackMesh,
  createLabelSprite,
  createDrinkGlassMesh,
  createWaitressMesh,
} from './models.js';
import { DisasterDirector } from './disasters3d.js';
import { AvatarDirector } from './avatars3d.js';

const CAMERA_PRESETS = {
  table: { pos: new THREE.Vector3(0, 8.6, 7.6), look: new THREE.Vector3(0, -0.35, 0.3) },
  overhead: { pos: new THREE.Vector3(0, 12.2, 1.4), look: new THREE.Vector3(0, 0, 0.15) },
  dramatic: { pos: new THREE.Vector3(-6.2, 4.4, 7.2), look: new THREE.Vector3(0.4, 0.2, -0.2) },
};

export class CrapsScene3D {
  constructor(container, { onZoneClick, onZoneHover, onDiceLand, onWaitressClick, audio } = {}) {
    this.container = container;
    this.onZoneClick = onZoneClick;
    this.onZoneHover = onZoneHover;
    this.onDiceLand = onDiceLand;
    this.onWaitressClick = onWaitressClick;
    this.audio = audio || null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x14171d);
    this.scene.fog = new THREE.FogExp2(0x14171d, 0.02);
    this.acidMode = false;

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 140);
    this.camera.position.copy(CAMERA_PRESETS.table.pos);
    this.camBasePos = CAMERA_PRESETS.table.pos.clone();
    this.camLook = CAMERA_PRESETS.table.look.clone();
    this.cameraPreset = 'table';
    this.cameraOverride = null; // { pos, look } when mini-game owns camera

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2(-10, -10);
    this.hoveredZone = null;
    this.shake = 0;
    this.lastTime = performance.now();
    this.running = true;
    this.diceAnim = null;
    this.chipMeshes = new Map();
    this.hitMeshes = [];
    this.interactive = true;
    this.showOtherBadges = false;

    this.buildLights();
    this.buildRoomAndTable();
    this.buildDiceAndPuck();
    this.disasters = new DisasterDirector(this);
    this.avatars = new AvatarDirector(this, this.audio);
    this.minigameUpdate = null;

    this.drunkState = { buzz: 0, wobble: 0, hallucinate: false, blackoutBuff: null };
    this.waitressGroup = new THREE.Group();
    this.scene.add(this.waitressGroup);
    this.waitressMesh = null;
    this.waitressName = null;
    this.waitressState = { active: false, x: -12, targetX: 0, strollTimer: 0, strollDir: 1 };

    this.bindEvents();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  buildLights() {
    this.ambient = new THREE.HemisphereLight(0xfff0dc, 0x2a1e1a, 0.98);
    this.scene.add(this.ambient);

    const key = new THREE.SpotLight(0xfff4dd, 1.9, 48, Math.PI / 3.0, 0.42, 0.75);
    key.position.set(0, 13, 4);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    this.scene.add(key);

    this.rimLeft = new THREE.PointLight(0xffd9a0, 0.95, 32);
    this.rimLeft.position.set(-10, 4.5, -4);
    this.scene.add(this.rimLeft);

    this.rimRight = new THREE.PointLight(0xffd9a0, 0.95, 32);
    this.rimRight.position.set(10, 4.5, -4);
    this.scene.add(this.rimRight);

    this.moodLight = new THREE.PointLight(0xffffff, 0, 32);
    this.moodLight.position.set(0, 6, 0);
    this.scene.add(this.moodLight);
  }

  setAcidMode(enabled) {
    this.acidMode = Boolean(enabled);
    if (this.floorMesh) {
      this.floorMesh.material = this.acidMode ? this.acidFloorMat : this.classyFloorMat;
    }
    if (this.acidMode) {
      this.rimLeft.color.setHex(0xff2f7a);
      this.rimLeft.intensity = 1.6;
      this.rimRight.color.setHex(0x00e5ff);
      this.rimRight.intensity = 1.6;
      if (this.railNeonMat) this.railNeonMat.color.setHex(0xff2f7a);
    } else {
      this.rimLeft.color.setHex(0xffd9a0);
      this.rimLeft.intensity = 0.95;
      this.rimRight.color.setHex(0xffd9a0);
      this.rimRight.intensity = 0.95;
      if (this.railNeonMat) this.railNeonMat.color.setHex(0xc9a24b);
      this.scene.fog.color.setHex(0x14171d);
      this.scene.background.setHex(0x14171d);
    }
  }

  setMoodLight(cfg) {
    if (!cfg) {
      const base = this.acidMode ? 0x0f081e : 0x14171d;
      this.scene.fog.color.setHex(base);
      this.scene.background.setHex(base);
      this.moodLight.intensity = 0;
      return;
    }
    this.scene.fog.color.setHex(cfg.fog);
    this.scene.background.setHex(cfg.fog);
    this.moodLight.color.setHex(cfg.accent);
    this.moodLight.intensity = 2.6;
  }

  buildRoomAndTable() {
    // Starts with understated luxury casino carpet; swaps to neon bowling-alley carpet during chaos!
    this.classyFloorMat = new THREE.MeshPhongMaterial({ map: createClassyCarpetTexture(), shininess: 18 });
    this.acidFloorMat = new THREE.MeshPhongMaterial({ map: createCarpetTexture(), shininess: 30 });
    this.carpetMat = this.acidFloorMat;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), this.classyFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.25;
    floor.receiveShadow = true;
    this.floorMesh = floor;
    this.scene.add(floor);

    this.tableGroup = new THREE.Group();
    this.scene.add(this.tableGroup);

    // Table pedestal base
    const woodDark = new THREE.MeshPhongMaterial({ color: 0x2b130c, shininess: 70 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(FELT_W + 0.6, 2.1, FELT_D + 0.4), woodDark);
    base.position.y = -1.15;
    this.tableGroup.add(base);

    // Glossy felt surface
    this.feltTex = createFeltTexture();
    this.feltMat = new THREE.MeshPhongMaterial({
      map: this.feltTex,
      shininess: 35,
      specular: 0x164428,
    });
    this.feltMesh = new THREE.Mesh(new THREE.PlaneGeometry(FELT_W, FELT_D), this.feltMat);
    this.feltMesh.rotation.x = -Math.PI / 2;
    this.feltMesh.receiveShadow = true;
    this.tableGroup.add(this.feltMesh);

    // Mahogany rails & padded leather armrest (lowered front rail so Pass Line & Any Craps stay unclipped)
    const railMat = new THREE.MeshPhongMaterial({ color: 0x6f2d1c, shininess: 160, specular: 0xc28056 });
    const padMat = new THREE.MeshPhongMaterial({ color: 0x221c1f, shininess: 120, specular: 0x7c6872 });
    const neonMat = new THREE.MeshBasicMaterial({ color: 0xc9a24b });
    this.railNeonMat = neonMat;

    const thick = 0.65;
    const rails = [
      { w: FELT_W + thick * 2, d: thick, x: 0, z: -(FELT_D / 2 + thick / 2), h: 0.72, padH: 0.22 },
      { w: FELT_W + thick * 2, d: thick, x: 0, z: FELT_D / 2 + thick / 2, h: 0.22, padH: 0.1 },
      { w: thick, d: FELT_D, x: -(FELT_W / 2 + thick / 2), z: 0, h: 0.72, padH: 0.22 },
      { w: thick, d: FELT_D, x: FELT_W / 2 + thick / 2, z: 0, h: 0.72, padH: 0.22 },
    ];
    for (const r of rails) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, r.h, r.d), railMat);
      m.position.set(r.x, r.h / 2 - 0.1, r.z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.tableGroup.add(m);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.12, r.padH, r.d + 0.12), padMat);
      pad.position.set(r.x, r.h - (r.padH > 0.15 ? 0.05 : 0.08), r.z);
      this.tableGroup.add(pad);
    }

    // Subtle neon trim hugging the inner rail edge
    const trim = [
      { w: FELT_W, d: 0.06, x: 0, z: -FELT_D / 2 + 0.03 },
      { w: FELT_W, d: 0.06, x: 0, z: FELT_D / 2 - 0.03 },
      { w: 0.06, d: FELT_D, x: -FELT_W / 2 + 0.03, z: 0 },
      { w: 0.06, d: FELT_D, x: FELT_W / 2 - 0.03, z: 0 },
    ];
    for (const tr of trim) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(tr.w, 0.06, tr.d), neonMat);
      strip.position.set(tr.x, 0.05, tr.z);
      this.tableGroup.add(strip);
    }

    // Invisible raycast hitboxes + hover glow
    this.hitGroup = new THREE.Group();
    this.tableGroup.add(this.hitGroup);
    const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });
    for (const z of BET_ZONES) {
      const hm = new THREE.Mesh(new THREE.PlaneGeometry(z.w, z.d), invisibleMat);
      hm.rotation.x = -Math.PI / 2;
      hm.position.set(z.x, 0.02, z.z);
      hm.userData.zoneKey = z.key;
      this.hitGroup.add(hm);
      this.hitMeshes.push(hm);
    }

    this.hoverMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      }),
    );
    this.hoverMesh.rotation.x = -Math.PI / 2;
    this.hoverMesh.position.y = 0.025;
    this.hoverMesh.visible = false;
    this.tableGroup.add(this.hoverMesh);

    this.myBetGlowGroup = new THREE.Group();
    this.tableGroup.add(this.myBetGlowGroup);
    this.myBetPadMat = new THREE.MeshBasicMaterial({
      color: 0xf0c969,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.myBetOutlineMat = new THREE.LineBasicMaterial({
      color: 0xffdf70,
      transparent: true,
      opacity: 0.92,
    });
    this.myChipRingGeo = new THREE.RingGeometry(0.35, 0.45, 24);
    this.myChipRingMat = new THREE.MeshBasicMaterial({
      color: 0xffdf70,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });

    this.chipGroup = new THREE.Group();
    this.tableGroup.add(this.chipGroup);

    this.railGlassGroup = new THREE.Group();
    this.tableGroup.add(this.railGlassGroup);
  }

  buildDiceAndPuck() {
    this.diceGroup = new THREE.Group();
    this.die1 = createDieMesh(0.56);
    this.die2 = createDieMesh(0.56);
    this.die1.position.set(-0.9, 0.28, 0.1);
    this.die2.position.set(-0.05, 0.28, 0.35);
    this.diceGroup.add(this.die1, this.die2);
    this.tableGroup.add(this.diceGroup);

    // ON/OFF Puck
    const offTex = this.makePuckTex('OFF', '#18181f', '#ffffff');
    const onTex = this.makePuckTex('ON', '#fffaf0', '#111115');
    this.puckOffMat = new THREE.MeshPhongMaterial({ map: offTex, shininess: 140 });
    this.puckOnMat = new THREE.MeshPhongMaterial({ map: onTex, shininess: 140 });
    const puckSide = new THREE.MeshPhongMaterial({ color: 0x222228, shininess: 120 });
    this.puck = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 24), [
      puckSide,
      this.puckOffMat,
      this.puckOnMat,
    ]);
    this.puck.position.set(-6.2, 0.08, -2.05);
    this.puck.castShadow = true;
    this.tableGroup.add(this.puck);
  }

  makePuckTex(txt, bg, fg) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = '900 42px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, 64, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  bindEvents() {
    this.onResize = () => {
      const w = Math.max(1, this.container.clientWidth || window.innerWidth);
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this.onResize);

    const dom = this.renderer.domElement;
    const pick = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
      return hits[0]?.object?.userData?.zoneKey || null;
    };

    dom.addEventListener('pointermove', (e) => {
      if (!this.interactive || this.cameraOverride) {
        this.hoverMesh.visible = false;
        return;
      }
      const key = pick(e.clientX, e.clientY);
      if (key !== this.hoveredZone) {
        this.hoveredZone = key;
        if (this.onZoneHover) this.onZoneHover(key);
      }
      if (key && ZONE_MAP[key]) {
        const z = ZONE_MAP[key];
        this.hoverMesh.scale.set(z.w, z.d, 1);
        this.hoverMesh.position.set(z.x, 0.028, z.z);
        this.hoverMesh.visible = true;
        dom.style.cursor = 'pointer';
      } else {
        this.hoverMesh.visible = false;
        dom.style.cursor = 'default';
      }
    });

    dom.addEventListener('pointerdown', (e) => {
      if (!this.interactive || this.cameraOverride) return;
      if (e.button !== undefined && e.button !== 0) return;
      if (this.waitressMesh && this.waitressMesh.visible && this.onWaitressClick) {
        const rect = dom.getBoundingClientRect();
        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const wHits = this.raycaster.intersectObject(this.waitressMesh.userData.hitMesh, false);
        if (wHits.length > 0) {
          this.onWaitressClick();
          return;
        }
      }
      const key = pick(e.clientX, e.clientY);
      if (key && this.onZoneClick) this.onZoneClick(key);
    });
  }

  cycleCameraPreset() {
    const order = ['table', 'overhead', 'dramatic'];
    const next = order[(order.indexOf(this.cameraPreset) + 1) % order.length];
    this.cameraPreset = next;
    return next;
  }

  setTableVisible(visible) {
    this.tableGroup.visible = visible;
  }

  setDiceVisible(visible) {
    this.diceGroup.visible = visible;
  }

  attachAudio(audio) {
    this.audio = audio;
    this.avatars?.attachAudio(audio);
  }

  setAvatarsVisible(visible) {
    this.avatars?.setVisible(visible);
  }

  setChipsVisible(visible) {
    this.chipGroup.visible = visible;
  }

  setInteractive(on) {
    this.interactive = on;
    if (!on) this.hoverMesh.visible = false;
  }

  setDrunkState(state) {
    if (!state) {
      this.drunkState = { buzz: 0, wobble: 0, hallucinate: false, blackoutBuff: null };
      return;
    }
    this.drunkState = {
      buzz: Math.max(0, Number(state.buzz) || 0),
      wobble: Math.max(0, Number(state.wobble) || 0),
      hallucinate: Boolean(state.hallucinate),
      blackoutBuff: state.blackoutBuff || null,
    };
  }

  syncWaitress(waitress) {
    const active = Boolean(waitress && waitress.active);
    if (active) {
      if (!this.waitressMesh) {
        this.waitressMesh = createWaitressMesh(waitress.name || 'Brenda');
        this.waitressName = waitress.name || 'Brenda';
        this.waitressMesh.position.set(-12, -1.65, -4.45);
        this.waitressGroup.add(this.waitressMesh);
      } else if (waitress.name && waitress.name !== this.waitressName) {
        this.waitressName = waitress.name;
        this.waitressMesh.userData.setName(waitress.name);
      }
      this.waitressMesh.visible = true;
      if (!this.waitressState.active) {
        this.waitressState.x = -12;
        this.waitressState.targetX = 0;
        this.waitressState.strollTimer = 0;
        this.waitressState.strollDir = 1;
      }
      this.waitressState.active = true;
    } else {
      this.waitressState.active = false;
      this.waitressState.targetX = 12.5;
    }
  }

  syncRailGlasses(table) {
    if (!this.railGlassGroup) return;
    while (this.railGlassGroup.children.length) {
      this.railGlassGroup.remove(this.railGlassGroup.children[0]);
    }
    const seated = (table.order || []).map((id) => table.players?.[id]).filter(Boolean);
    const slotCount = Math.max(1, seated.length);
    seated.forEach((p, idx) => {
      const glasses = Array.isArray(p.glasses) ? p.glasses : [];
      if (!glasses.length) return;
      const baseX = slotCount === 1 ? -4.8 : -5.6 + (idx / Math.max(1, slotCount - 1)) * 11.2;
      const baseZ = -(FELT_D / 2 + 0.34);
      const buzz = Math.max(0, Number(p.buzz) || 0);
      glasses.slice(-6).forEach((gl, gi) => {
        const mesh = createDrinkGlassMesh(gl.glass, gl.color);
        mesh.scale.setScalar(0.95);
        const gx = baseX + (gi % 3) * 0.36;
        const gz = baseZ + (gi >= 3 ? -0.18 : 0.14);
        mesh.position.set(gx, 0.72, gz);
        if (buzz >= 2) {
          const tilt = Math.min(0.45, (buzz - 1) * 0.12) * (gi % 2 === 0 ? 1 : -1);
          mesh.rotation.z = tilt;
        }
        this.railGlassGroup.add(mesh);
      });
    });
  }

  addScreenShake(amount) {
    this.shake = Math.max(this.shake, Math.min(0.85, amount));
  }

  getDiceWorldPos() {
    return [this.die1.position.clone(), this.die2.position.clone()];
  }

  getZoneWorldPos(key) {
    const z = ZONE_MAP[normalizeChipZoneKey(key || 'field')] || ZONE_MAP.field;
    return new THREE.Vector3(z.x, 0.1, z.z);
  }

  highlightZone(key) {
    if (!this.hoverMesh) return;
    if (key) {
      const zk = normalizeChipZoneKey(key);
      const z = ZONE_MAP[zk];
      if (z) {
        this.hoverMesh.scale.set(z.w, z.d, 1);
        this.hoverMesh.position.set(z.x, 0.028, z.z);
        this.hoverMesh.visible = true;
        return;
      }
    }
    if (!this.hoveredZone) this.hoverMesh.visible = false;
  }

  syncTable(table, myId = null) {
    if (!table) return;
    // Update ON/OFF puck position
    if (table.phase === 'point' && table.point) {
      const z = ZONE_MAP['place' + table.point];
      if (z) {
        this.puckTarget = new THREE.Vector3(z.x, 0.08, z.z - 0.62);
        this.puckRotX = 0; // ON face up is +y? Cylinder material [side, top, bottom] -> flip PI for onTex
        this.puck.material = [this.puck.material[0], this.puckOnMat, this.puckOffMat];
      }
    } else {
      this.puckTarget = new THREE.Vector3(-6.2, 0.08, -2.05);
      this.puck.material = [this.puck.material[0], this.puckOffMat, this.puckOnMat];
    }

    // Clear previous local-player zone glow meshes and dispose temporary geometries
    if (this.myBetGlowGroup) {
      while (this.myBetGlowGroup.children.length) {
        const ch = this.myBetGlowGroup.children[0];
        if (ch.geometry) ch.geometry.dispose();
        this.myBetGlowGroup.remove(ch);
      }
    }

    // Rebuild 3D chip stacks cleanly grouped per zone so multiple players sit neatly side-by-side.
    while (this.chipGroup.children.length) {
      this.chipGroup.remove(this.chipGroup.children[0]);
    }
    this.chipMeshes.clear();

    const byZone = new Map();
    const myZones = new Set();
    for (const p of Object.values(table.players || {})) {
      for (const [k, amt] of Object.entries(p.bets || {})) {
        if (!amt || amt <= 0) continue;
        const zk = normalizeChipZoneKey(k);
        if (!byZone.has(zk)) byZone.set(zk, []);
        byZone.get(zk).push({ player: p, key: k, amt });
        if (myId && p.id === myId) myZones.add(zk);
      }
    }

    if (this.myBetGlowGroup) {
      for (const zk of myZones) {
        const z = ZONE_MAP[zk];
        if (!z) continue;
        const padGeo = new THREE.PlaneGeometry(z.w, z.d);
        const pad = new THREE.Mesh(padGeo, this.myBetPadMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(z.x, 0.022, z.z);
        this.myBetGlowGroup.add(pad);

        const outlineGeo = new THREE.EdgesGeometry(padGeo);
        const outline = new THREE.LineSegments(outlineGeo, this.myBetOutlineMat);
        outline.rotation.x = -Math.PI / 2;
        outline.position.set(z.x, 0.024, z.z);
        this.myBetGlowGroup.add(outline);
      }
    }

    for (const [zk, items] of byZone.entries()) {
      const z = ZONE_MAP[zk];
      if (!z) continue;
      const count = items.length;
      items.forEach((item, idx) => {
        const isMine = Boolean(myId && item.player.id === myId);
        const stack = createChipStackMesh(item.player.color, item.amt);
        const spread = Math.min(z.w * 0.72, count * 0.72);
        const offsetX = count === 1 ? 0 : (idx / (count - 1) - 0.5) * spread;
        const offsetZ = /Odds/.test(item.key) ? 0.25 : 0;
        stack.position.set(z.x + offsetX, 0.01, z.z + offsetZ);
        if (isMine && this.myChipRingGeo && this.myChipRingMat) {
          const ring = new THREE.Mesh(this.myChipRingGeo, this.myChipRingMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(0, 0.015, 0);
          stack.add(ring);
        }
        const badge = isMine
          ? createLabelSprite(`$${item.amt}`, 'rgba(16,14,10,0.92)', '#fff7db', '#f0c969')
          : createLabelSprite(`$${item.amt}`, 'rgba(10,10,14,0.82)', item.player.color);
        if (isMine) badge.scale.set(1.12, 0.30, 1);
        else badge.scale.set(0.92, 0.24, 1);
        badge.position.set(0, stack.userData.height + 0.25, 0);
        if (!isMine) {
          badge.userData.otherBadge = true;
          badge.visible = this.showOtherBadges;
        }
        stack.add(badge);
        this.chipGroup.add(stack);
        this.chipMeshes.set(`${item.player.id}:${item.key}`, stack);
      });
    }

    this.syncRailGlasses(table);
  }

  setOtherBadgesVisible(v) {
    this.showOtherBadges = !!v;
    this.chipGroup?.traverse((o) => {
      if (o.userData?.otherBadge) o.visible = this.showOtherBadges;
    });
  }

  playDiceRoll(d1, d2, onSettled, launchPos = null, opts = {}) {
    this.die1.userData.setCursed(false);
    this.die2.userData.setCursed(false);
    this.diceGroup.visible = true;
    const shooterBuzz = Math.max(0, Number(opts?.shooterBuzz) || 0);
    const wild = shooterBuzz >= 2 ? Math.min(1.6, 0.55 + (shooterBuzz - 2) * 0.4) : 0;
    const landX1 = -1.6 + Math.random() * 1.1 + (wild ? (Math.random() - 0.5) * wild * 1.4 : 0);
    const landZ1 = -0.3 + Math.random() * 0.9 + (wild ? (Math.random() - 0.5) * wild * 1.1 : 0);
    const landX2 = landX1 + 0.85 + Math.random() * (0.45 + wild * 0.65);
    const landZ2 = landZ1 + (Math.random() - 0.5) * (0.6 + wild * 0.9);
    const clampedX1 = Math.max(-5.8, Math.min(3.5, landX1));
    const clampedX2 = Math.max(-5.4, Math.min(4.0, landX2));
    const clampedZ1 = Math.max(-2.6, Math.min(2.6, landZ1));
    const clampedZ2 = Math.max(-2.6, Math.min(2.6, landZ2));
    const start1 = launchPos
      ? new THREE.Vector3(launchPos.x - 0.14, launchPos.y + wild * 0.5, launchPos.z)
      : new THREE.Vector3(0.2, 2.25 + wild * 0.7, 4.1);
    const start2 = launchPos
      ? new THREE.Vector3(launchPos.x + 0.18, launchPos.y + 0.12 + wild * 0.65, launchPos.z + 0.1)
      : new THREE.Vector3(0.75, 2.38 + wild * 0.85, 4.25);
    this.diceAnim = {
      d1,
      d2,
      elapsed: 0,
      duration: wild ? 1.25 : 1.05,
      wild,
      start1,
      start2,
      end1: new THREE.Vector3(clampedX1, 0.28, clampedZ1),
      end2: new THREE.Vector3(clampedX2, 0.28, clampedZ2),
      settled: false,
      onSettled,
    };
  }

  loop(now) {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const t = now * 0.001;

    // Neon bowling-alley carpet scrolls only during active chaos / mini-games
    if (this.acidMode && this.acidFloorMat?.map) {
      this.acidFloorMat.map.offset.x = (t * 0.03) % 1;
      this.acidFloorMat.map.offset.y = (t * 0.02) % 1;
    }

    // Smooth puck slide
    if (this.puckTarget) {
      this.puck.position.lerp(this.puckTarget, Math.min(1, dt * 8));
    }

    // Dice roll arc + bounce
    if (this.diceAnim) {
      const a = this.diceAnim;
      a.elapsed += dt;
      const p = Math.min(1, a.elapsed / a.duration);
      const ease = 1 - Math.pow(1 - p, 3);
      const wildBoost = a.wild ? 1 + a.wild * 0.42 : 1;
      const bounce = Math.abs(Math.sin(p * Math.PI * (a.wild ? 4 : 3))) * (1 - p) * 2.1 * wildBoost;

      this.die1.position.lerpVectors(a.start1, a.end1, ease);
      this.die1.position.y = 0.28 + bounce;
      this.die2.position.lerpVectors(a.start2, a.end2, ease);
      if (a.wild) {
        this.die1.position.z += Math.sin(p * Math.PI * 2) * (1 - p) * a.wild * 0.95;
        this.die2.position.z += Math.cos(p * Math.PI * 2.5) * (1 - p) * a.wild * 1.1;
      }
      this.die2.position.y = 0.28 + Math.abs(Math.sin((p + 0.08) * Math.PI * (a.wild ? 4 : 3))) * (1 - p) * 2.2 * wildBoost;

      if (p < 0.92) {
        this.die1.userData.body.rotation.x += dt * 15;
        this.die1.userData.body.rotation.z += dt * 12;
        this.die2.userData.body.rotation.x += dt * 13;
        this.die2.userData.body.rotation.y += dt * 17;
      } else {
        this.die1.userData.setValue(a.d1);
        this.die2.userData.setValue(a.d2);
      }
      if (p >= 1 && !a.settled) {
        a.settled = true;
        this.addScreenShake(0.14);
        const cb = a.onSettled;
        this.diceAnim = null;
        if (this.onDiceLand) this.onDiceLand(a.d1, a.d2);
        if (cb) cb();
      }
    }

    // Waitress walk-in / stroll / walk-out animation
    if (this.waitressMesh) {
      const ws = this.waitressState;
      if (ws.active) {
        ws.strollTimer += dt;
        if (Math.abs(ws.x - ws.targetX) < 0.25) {
          ws.targetX = ws.strollDir * 3.4;
          ws.strollDir *= -1;
        }
        ws.x += Math.sign(ws.targetX - ws.x) * Math.min(Math.abs(ws.targetX - ws.x), dt * (Math.abs(ws.x) > 5.5 ? 6.2 : 1.55));
        this.waitressMesh.position.x = ws.x;
        this.waitressMesh.position.z = -4.45 + Math.sin(t * 1.1) * 0.12;
        this.waitressMesh.rotation.y = Math.sin(t * 0.8) * 0.22;
        this.waitressMesh.userData.animate(dt, t, true);
      } else if (this.waitressMesh.visible) {
        ws.x += dt * 6.8;
        this.waitressMesh.position.x = ws.x;
        this.waitressMesh.rotation.y = Math.PI * 0.45;
        this.waitressMesh.userData.animate(dt, t, true);
        if (ws.x > 12.2) this.waitressMesh.visible = false;
      }
    }

    // Psychedelic Absinthe mood light when not in a mini-game
    if (!this.cameraOverride && this.drunkState.hallucinate) {
      this.moodLight.color.setHSL((t * 0.22) % 1, 0.95, 0.56);
      this.moodLight.intensity = 2.0;
    } else if (!this.cameraOverride && !this.acidMode && this.moodLight.intensity > 0) {
      this.moodLight.intensity = Math.max(0, this.moodLight.intensity - dt * 2.5);
    }

    // Disasters, Avatars & Mini-Games
    this.disasters.update(dt);
    this.avatars?.update(dt, t);
    if (this.minigameUpdate) this.minigameUpdate(dt, t);

    // Camera lerp (either mini-game override or horizontal-FOV-aware table framing)
    let targetPos;
    let targetLook;
    if (this.cameraOverride) {
      targetPos = this.cameraOverride.pos;
      targetLook = this.cameraOverride.look;
    } else {
      const preset = CAMERA_PRESETS[this.cameraPreset] || CAMERA_PRESETS.table;
      const vFov = THREE.MathUtils.degToRad(44);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.45, this.camera.aspect));
      const baseOffset = preset.pos.clone().sub(preset.look);
      const needDist = 15.6 / 2 / Math.tan(hFov / 2);
      const scale =
        this.cameraPreset === 'table' ? Math.min(2.35, Math.max(1, needDist / baseOffset.length())) : 1;
      targetPos = preset.look.clone().addScaledVector(baseOffset, scale);
      targetLook = preset.look;
    }
    this.camBasePos.lerp(targetPos, Math.min(1, dt * (this.cameraOverride ? 5.5 : 3.2)));
    this.camLook.lerp(targetLook, Math.min(1, dt * 5.5));
    this.camera.position.copy(this.camBasePos);

    if (this.shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.pow(0.06, dt);
    }

    // Progressive drunk camera sway & Dutch-angle tilt (non-accumulating; softened for reduced-motion)
    const wobble = this.drunkState?.wobble || 0;
    if (wobble > 0.01) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const amt = reduced ? wobble * 0.2 : wobble;
      this.camera.position.x += Math.sin(t * 0.9) * amt * 0.42;
      this.camera.position.y += Math.cos(t * 0.7) * amt * 0.16;
      const tilt = Math.sin(t * 0.75) * amt * 0.048;
      this.camera.up.set(Math.sin(tilt), Math.cos(tilt), 0);
      const targetFov = 44 + Math.sin(t * 1.05) * amt * 1.1;
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
    } else if (this.camera.up.x !== 0 || this.camera.fov !== 44) {
      this.camera.up.set(0, 1, 0);
      if (Math.abs(this.camera.fov - 44) > 0.05) {
        this.camera.fov = 44;
        this.camera.updateProjectionMatrix();
      }
    }

    this.camera.lookAt(this.camLook);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.running = false;
    window.removeEventListener('resize', this.onResize);
    this.avatars?.dispose();
    this.renderer.dispose();
  }
}
