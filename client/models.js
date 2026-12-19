import * as THREE from 'three';

export const FELT_W = 14;
export const FELT_D = 7;

export const CHIP_COLORS = {
  5: '#c8323a',
  10: '#2b67c4',
  25: '#2d9357',
  50: '#e06d24',
  100: '#232329',
  500: '#8a3ec2',
  1000: '#d8a124',
};

// Exact shared layout: used for CanvasTexture painting, 3D raycast hitboxes, chip stacks, and disaster FX.
export const BET_ZONES = [
  // Top number boxes (Place / Come / Don't Come)
  { key: 'place4', label: '4', sub: '9:5', x: -5.3, z: -2.05, w: 1.5, d: 1.55, kind: 'place' },
  { key: 'place5', label: '5', sub: '7:5', x: -3.7, z: -2.05, w: 1.5, d: 1.55, kind: 'place' },
  { key: 'place6', label: 'SIX', sub: '7:6', x: -2.1, z: -2.05, w: 1.5, d: 1.55, kind: 'place' },
  { key: 'place8', label: '8', sub: '7:6', x: -0.5, z: -2.05, w: 1.5, d: 1.55, kind: 'place' },
  { key: 'place9', label: 'NINE', sub: '7:5', x: 1.1, z: -2.05, w: 1.5, d: 1.55, kind: 'place' },
  { key: 'place10', label: '10', sub: '9:5', x: 2.7, z: -2.05, w: 1.5, d: 1.55, kind: 'place' },

  // Middle left: Come / Don't Come
  { key: 'come', label: 'COME', sub: 'WIN 7/11', x: -2.85, z: -0.55, w: 5.5, d: 1.15, kind: 'come' },
  { key: 'dc', label: "DON'T COME", sub: 'BAR 12', x: 1.75, z: -0.55, w: 3.35, d: 1.15, kind: 'dc' },

  // Lower left: Field, Don't Pass, Pass Line
  { key: 'field', label: 'FIELD', sub: '2(2x) 3 4 9 10 11 12(3x)', x: -1.3, z: 0.72, w: 9.45, d: 1.08, kind: 'field' },
  { key: 'dp', label: "DON'T PASS BAR 12", sub: '1:1', x: -1.3, z: 1.75, w: 9.45, d: 0.72, kind: 'dp' },
  { key: 'pass', label: 'PASS LINE', sub: 'WIN 7 / 11 · ODDS', x: -1.3, z: 2.65, w: 9.45, d: 0.85, kind: 'pass' },

  // Right side: Center bets & Hardways
  { key: 'any7', label: 'ANY 7', sub: '4:1', x: 5.15, z: -2.55, w: 2.9, d: 0.62, kind: 'prop' },
  { key: 'hard4', label: 'HARD 4', sub: '7:1', x: 4.42, z: -1.78, w: 1.4, d: 0.72, kind: 'hard' },
  { key: 'hard6', label: 'HARD 6', sub: '9:1', x: 5.88, z: -1.78, w: 1.4, d: 0.72, kind: 'hard' },
  { key: 'hard8', label: 'HARD 8', sub: '9:1', x: 4.42, z: -0.96, w: 1.4, d: 0.72, kind: 'hard' },
  { key: 'hard10', label: 'HARD 10', sub: '7:1', x: 5.88, z: -0.96, w: 1.4, d: 0.72, kind: 'hard' },
  { key: 'prop2', label: '2 ACES', sub: '30:1', x: 4.42, z: -0.05, w: 1.4, d: 0.82, kind: 'prop' },
  { key: 'prop3', label: '3', sub: '15:1', x: 5.88, z: -0.05, w: 1.4, d: 0.82, kind: 'prop' },
  { key: 'prop11', label: '11 YO', sub: '15:1', x: 4.42, z: 0.85, w: 1.4, d: 0.82, kind: 'prop' },
  { key: 'prop12', label: '12 BOX', sub: '30:1', x: 5.88, z: 0.85, w: 1.4, d: 0.82, kind: 'prop' },
  { key: 'horn', label: 'HORN', sub: '2·3·11·12', x: 5.15, z: 1.65, w: 2.9, d: 0.62, kind: 'prop' },
  { key: 'ce', label: 'C & E', sub: 'CRAPS / 11', x: 5.15, z: 2.32, w: 2.9, d: 0.56, kind: 'prop' },
  { key: 'anyCraps', label: 'ANY CRAPS', sub: '7:1', x: 5.15, z: 2.94, w: 2.9, d: 0.56, kind: 'prop' },
];

export const ZONE_MAP = Object.fromEntries(BET_ZONES.map((z) => [z.key, z]));

export function formatBetKey(key) {
  const fixed = {
    pass: 'Pass Line',
    passOdds: 'Pass Odds',
    dp: "Don't Pass",
    dpOdds: 'DP Odds',
    come: 'Come',
    dc: "Don't Come",
    field: 'Field',
    any7: 'Any 7',
    anyCraps: 'Any Craps',
    prop2: '2 Aces',
    prop3: '3 Ace-Deuce',
    prop11: '11 Yo',
    prop12: '12 Box',
    horn: 'Horn',
    ce: 'C&E',
  };
  if (fixed[key]) return fixed[key];
  let m;
  if ((m = String(key).match(/^place(\d+)$/))) return `Place ${m[1]}`;
  if ((m = String(key).match(/^come(\d+)$/))) return `Come ${m[1]}`;
  if ((m = String(key).match(/^comeOdds(\d+)$/))) return `Come ${m[1]} Odds`;
  if ((m = String(key).match(/^dc(\d+)$/))) return `Don't Come ${m[1]}`;
  if ((m = String(key).match(/^dcOdds(\d+)$/))) return `Don't Come ${m[1]} Odds`;
  if ((m = String(key).match(/^hard(\d+)$/))) return `Hard ${m[1]}`;
  return ZONE_MAP[key]?.label || String(key);
}

export function normalizeChipZoneKey(key) {
  if (ZONE_MAP[key]) return key;
  if (key === 'passOdds') return 'pass';
  if (key === 'dpOdds') return 'dp';
  const m = key.match(/^(?:come|comeOdds|dc|dcOdds)(\d+)$/);
  if (m) return 'place' + m[1];
  return 'field';
}

export function createFeltTexture() {
  const cw = 2048;
  const ch = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');

  // Deep glossy emerald felt gradient
  const grad = ctx.createRadialGradient(cw * 0.45, ch * 0.45, 80, cw * 0.5, ch * 0.5, cw * 0.65);
  grad.addColorStop(0, '#14884b');
  grad.addColorStop(0.65, '#0c6638');
  grad.addColorStop(1, '#074023');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle felt grain noise
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let i = 0; i < 6500; i++) {
    ctx.fillRect(Math.random() * cw, Math.random() * ch, 2, 2);
  }

  // Outer double pin-stripe border
  ctx.strokeStyle = 'rgba(255, 224, 140, 0.72)';
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 22, cw - 44, ch - 44);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, cw - 72, ch - 72);

  // Center watermark
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.font = '900 104px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRAPS', cw * 0.36, ch * 0.5);
  ctx.restore();

  const toPxX = (x) => ((x + FELT_W / 2) / FELT_W) * cw;
  const toPxY = (z) => ((z + FELT_D / 2) / FELT_D) * ch;
  const toPxW = (w) => (w / FELT_W) * cw;
  const toPxH = (d) => (d / FELT_D) * ch;

  for (const z of BET_ZONES) {
    const px = toPxX(z.x - z.w / 2);
    const py = toPxY(z.z - z.d / 2);
    const pw = toPxW(z.w);
    const ph = toPxH(z.d);

    ctx.save();
    let fill = 'rgba(0,0,0,0.16)';
    let stroke = 'rgba(255, 232, 165, 0.85)';
    let textCol = '#fff6dc';
    if (z.kind === 'pass') {
      fill = 'rgba(216, 161, 36, 0.22)';
      stroke = '#ffd966';
    } else if (z.kind === 'dp') {
      fill = 'rgba(180, 42, 42, 0.22)';
      stroke = '#ff8b8b';
    } else if (z.kind === 'come') {
      fill = 'rgba(255, 255, 255, 0.1)';
      textCol = '#ff8585';
    } else if (z.kind === 'field') {
      fill = 'rgba(10, 45, 70, 0.26)';
      stroke = '#8fe8ff';
    } else if (z.kind === 'hard') {
      fill = 'rgba(140, 42, 175, 0.22)';
      stroke = '#e5a3ff';
    } else if (z.kind === 'prop') {
      fill = 'rgba(180, 45, 90, 0.24)';
      stroke = '#ffb3c7';
    } else if (z.kind === 'place') {
      fill = 'rgba(0, 0, 0, 0.28)';
      stroke = '#ffe082';
    }

    // Rounded zone box
    const r = 14;
    ctx.beginPath();
    ctx.moveTo(px + r, py);
    ctx.lineTo(px + pw - r, py);
    ctx.quadraticCurveTo(px + pw, py, px + pw, py + r);
    ctx.lineTo(px + pw, py + ph - r);
    ctx.quadraticCurveTo(px + pw, py + ph, px + pw - r, py + ph);
    ctx.lineTo(px + r, py + ph);
    ctx.quadraticCurveTo(px, py + ph, px, py + ph - r);
    ctx.lineTo(px, py + r);
    ctx.quadraticCurveTo(px, py, px + r, py);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    // Label
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = z.kind === 'place' ? 76 : z.kind === 'pass' || z.kind === 'come' ? 54 : z.kind === 'field' ? 52 : 34;
    ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;
    ctx.shadowColor = z.kind === 'come' ? 'rgba(0,0,0,0.88)' : 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = z.kind === 'come' ? 10 : 8;
    ctx.fillText(z.label, px + pw / 2, py + ph * (z.sub ? 0.42 : 0.5));

    if (z.sub) {
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#ffe599';
      const subSize = z.kind === 'place' ? 28 : 22;
      ctx.font = `700 ${subSize}px system-ui, sans-serif`;
      ctx.fillText(z.sub, px + pw / 2, py + ph * 0.77);
    }
    ctx.restore();
  }

  // Right-side "PROPOSITION BETS" header
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PROPOSITION BETS', toPxX(5.15), toPxY(-3.1));

  // Decorative casino odds strip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MINIMUM $5  •  3-4-5x ODDS  •  PAYS TRUE ODDS', toPxX(-6.05), toPxY(-3.1));

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createClassyCarpetTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Understated dark luxury casino carpet with warm brass diamond weave
  ctx.fillStyle = '#1a1d24';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(212, 162, 58, 0.16)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 6);
      ctx.lineTo(x + 58, y + 32);
      ctx.lineTo(x + 32, y + 58);
      ctx.lineTo(x + 6, y + 32);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  for (let i = -512; i < 1024; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 512, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarpetTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Iconic dark neon bowling-alley carpet pattern
  ctx.fillStyle = '#120826';
  ctx.fillRect(0, 0, 512, 512);
  const colors = ['#ff2f7a', '#00f5a0', '#ffea00', '#00d9ff', '#b04cff'];
  for (let i = 0; i < 42; i++) {
    ctx.save();
    ctx.translate(Math.random() * 512, Math.random() * 512);
    ctx.rotate(Math.random() * Math.PI * 2);
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 4 + Math.random() * 6;
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-8, -12);
      ctx.lineTo(8, 12);
      ctx.lineTo(24, 0);
      ctx.stroke();
    } else if (i % 3 === 1) {
      ctx.beginPath();
      ctx.arc(0, 0, 10 + Math.random() * 14, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(-16, -5, 32, 10);
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDieFaceTexture(val, cursed = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Glossy casino translucent red or sickly cursed ivory
  const g = ctx.createRadialGradient(100, 90, 20, 128, 128, 180);
  if (cursed) {
    g.addColorStop(0, '#fff2e6');
    g.addColorStop(0.7, '#ff7aa8');
    g.addColorStop(1, '#7a0a2d');
  } else {
    g.addColorStop(0, '#ff3545');
    g.addColorStop(0.75, '#c40f24');
    g.addColorStop(1, '#6e0512');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 240);

  const spots = {
    1: [[128, 128]],
    2: [[68, 68], [188, 188]],
    3: [[68, 68], [128, 128], [188, 188]],
    4: [[68, 68], [188, 68], [68, 188], [188, 188]],
    5: [[68, 68], [188, 68], [128, 128], [68, 188], [188, 188]],
    6: [[68, 60], [188, 60], [68, 128], [188, 128], [68, 196], [188, 196]],
  };

  for (const [x, y] of spots[val] || []) {
    ctx.beginPath();
    ctx.arc(x, y, cursed ? 30 : 25, 0, Math.PI * 2);
    ctx.fillStyle = '#fffef9';
    ctx.fill();
    if (cursed) {
      // Bloodshot eyeball pip!
      ctx.strokeStyle = '#d41226';
      ctx.lineWidth = 2;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14);
        ctx.lineTo(x + Math.cos(ang) * 28, y + Math.sin(ang) * 28);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#ffea00';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 2, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#09090b';
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const normalDieMats = [1, 2, 3, 4, 5, 6].map((v) =>
  new THREE.MeshPhongMaterial({
    map: createDieFaceTexture(v, false),
    shininess: 140,
    specular: new THREE.Color('#ffffff'),
  }),
);
const cursedDieMats = [1, 2, 3, 4, 5, 6].map((v) =>
  new THREE.MeshPhongMaterial({
    map: createDieFaceTexture(v, true),
    shininess: 160,
    specular: new THREE.Color('#ffe066'),
    emissive: new THREE.Color('#3b0014'),
  }),
);

// BoxGeometry face order: +x, -x, +y, -y, +z, -z
// Map faces to opposite-sum-7 standard casino dice:
// +x: 3, -x: 4, +y: 1, -y: 6, +z: 2, -z: 5
export const DIE_FACE_ORDER = [3, 4, 1, 6, 2, 5];

export function getRotationForDieValue(val) {
  switch (val) {
    case 1: return new THREE.Euler(0, 0, 0); // +y up
    case 6: return new THREE.Euler(Math.PI, 0, 0); // -y up
    case 2: return new THREE.Euler(-Math.PI / 2, 0, 0); // +z up
    case 5: return new THREE.Euler(Math.PI / 2, 0, 0); // -z up
    case 3: return new THREE.Euler(0, 0, Math.PI / 2); // +x up
    case 4: return new THREE.Euler(0, 0, -Math.PI / 2); // -x up
    default: return new THREE.Euler(0, 0, 0);
  }
}

export function createDieMesh(size = 0.52) {
  const group = new THREE.Group();
  const bodyGeo = new THREE.BoxGeometry(size, size, size);
  const body = new THREE.Mesh(bodyGeo, DIE_FACE_ORDER.map((v) => normalDieMats[v - 1]));
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Bulging eyeball accessories (hidden until morphed)
  const eyeGroup = new THREE.Group();
  eyeGroup.visible = false;
  const eyeMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 150, emissive: 0x220000 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0xffd000 });
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(size * 0.28, 12, 12), eyeMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(size * 0.14, 10, 10), irisMat);
    iris.position.z = size * 0.21;
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(size * 0.08, 8, 8), pupilMat);
    pupil.position.z = size * 0.28;
    eg.add(ball, iris, pupil);
    eg.position.set(sx * size * 0.25, size * 0.34, size * 0.42);
    eyeGroup.add(eg);
    eyes.push(eg);
  }
  group.add(eyeGroup);

  group.userData = {
    body,
    eyeGroup,
    eyes,
    setCursed(on) {
      body.material = DIE_FACE_ORDER.map((v) => (on ? cursedDieMats[v - 1] : normalDieMats[v - 1]));
      eyeGroup.visible = on;
    },
    setValue(v) {
      const e = getRotationForDieValue(v);
      body.rotation.copy(e);
    },
    setMorphProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      if (clamped > 0.2) {
        this.setCursed(true);
        const s = Math.min(1.4, clamped * 1.45);
        eyeGroup.scale.setScalar(s);
      } else {
        this.setCursed(false);
        eyeGroup.scale.setScalar(0.01);
      }
    },
  };
  return group;
}

export function createChipTexture(colorHex, labelText = '$') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 256, 256);

  // Outer edge stripes
  ctx.save();
  ctx.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, -128, 32, 34);
  }
  ctx.restore();

  // Inner ring
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.fillStyle = '#18181c';
  ctx.fill();

  ctx.fillStyle = '#ffe58f';
  ctx.font = '900 54px "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 128, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const chipTexCache = new Map();
function getChipTex(colorHex, label) {
  const k = `${colorHex}|${label}`;
  if (!chipTexCache.has(k)) chipTexCache.set(k, createChipTexture(colorHex, label));
  return chipTexCache.get(k);
}

export function createChipStackMesh(colorHex = '#e2b04a', amount = 25) {
  const group = new THREE.Group();
  const count = Math.min(10, Math.max(1, Math.ceil(Math.log2(Math.max(1, amount) / 2.5)) + 1));
  const label = amount >= 1000 ? `${Math.round(amount / 100) / 10}k` : `${Math.round(amount)}`;
  const topTex = getChipTex(colorHex, label);
  const sideMat = new THREE.MeshPhongMaterial({ color: colorHex, shininess: 90 });
  const topMat = new THREE.MeshPhongMaterial({ map: topTex, shininess: 120, specular: 0xffffff });
  const geo = new THREE.CylinderGeometry(0.32, 0.32, 0.085, 20);
  for (let i = 0; i < count; i++) {
    const disc = new THREE.Mesh(geo, [sideMat, topMat, sideMat]);
    disc.position.y = 0.045 + i * 0.088;
    disc.position.x = (i % 2 === 0 ? 1 : -1) * 0.008;
    disc.rotation.y = i * 0.35;
    disc.castShadow = true;
    disc.receiveShadow = true;
    group.add(disc);
  }
  group.userData = { colorHex, amount, height: count * 0.088 };
  return group;
}

export function createLabelSprite(text, bg = 'rgba(0,0,0,0.75)', fg = '#ffffff', borderColor = 'rgba(255,255,255,0.5)') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 48, 20);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderColor !== 'rgba(255,255,255,0.5)' ? 4 : 3;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 14), 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(1.45, 0.36, 1);
  return spr;
}

function buildWeaponMesh(tier) {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhongMaterial({ color: 0xd9dde6, shininess: 180, specular: 0xffffff });
  const dark = new THREE.MeshPhongMaterial({ color: 0x202028, shininess: 80 });
  if (tier <= 0) {
    // Pocket lint puff!
    const lint = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.14, 0),
      new THREE.MeshPhongMaterial({ color: 0x8b909a, flatShading: true }),
    );
    lint.position.set(0.18, 0, 0.1);
    g.add(lint);
  } else if (tier === 1) {
    // Plastic Spork
    const white = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 110 });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.04), white);
    handle.position.y = 0.2;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.04), white);
    head.position.y = 0.52;
    g.add(handle, head);
  } else if (tier === 2) {
    // Brass Knuckles
    const gold = new THREE.MeshPhongMaterial({ color: 0xf5b942, shininess: 200, specular: 0xffffaa });
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.025, 8, 14), gold);
      ring.position.set((i - 1.5) * 0.1, 0.12, 0);
      g.add(ring);
    }
  } else if (tier === 3) {
    // Spiked Baseball Bat
    const wood = new THREE.MeshPhongMaterial({ color: 0x9c5a27, shininess: 65 });
    const bat = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.95, 10), wood);
    bat.position.y = 0.42;
    g.add(bat);
    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), metal);
      const ang = (i / 6) * Math.PI * 2;
      spike.position.set(Math.cos(ang) * 0.09, 0.58 + (i % 2) * 0.16, Math.sin(ang) * 0.09);
      spike.rotation.z = -Math.cos(ang) * 1.4;
      spike.rotation.x = Math.sin(ang) * 1.4;
      g.add(spike);
    }
  } else if (tier === 4) {
    // Revving Chainsaw!
    const orange = new THREE.MeshPhongMaterial({ color: 0xff5500, shininess: 140 });
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.26), orange);
    engine.position.set(0, 0.18, 0.1);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.88), metal);
    bar.position.set(0, 0.2, 0.62);
    const teeth = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.06), dark);
      t.position.set(0, 0.28, 0.25 + i * 0.1);
      teeth.add(t);
    }
    g.add(engine, bar, teeth);
    g.userData.blade = teeth;
  } else {
    // Tier 5: Neon Plasma Halberd!
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.38, 10), dark);
    shaft.position.y = 0.58;
    const glowMat = new THREE.MeshPhongMaterial({
      color: 0x00ffff,
      emissive: 0x00ccff,
      emissiveIntensity: 0.9,
      shininess: 220,
    });
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 4), glowMat);
    blade.scale.set(0.25, 1, 1);
    blade.position.set(0.14, 1.02, 0);
    blade.rotation.z = -Math.PI / 5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 16), glowMat);
    ring.position.set(0, 1.15, 0);
    g.add(shaft, blade, ring);
    g.userData.glow = glowMat;
  }
  return g;
}

// Standing cursed poker-chip fighter with bulging eyes, toothy grin, noodle limbs, and bet-scaled weapon!
export function createCursedChipFighter({ color = '#ff3b8d', name = 'Chip', amount = 10, tier = 1, scale = 1 }) {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const label = amount > 0 ? `$${Math.round(amount)}` : '$0';
  const chipTex = getChipTex(color, label);
  const sideMat = new THREE.MeshPhongMaterial({ color, shininess: 130, specular: 0xffffff });
  const faceMat = new THREE.MeshPhongMaterial({ map: chipTex, shininess: 150, specular: 0xffffff });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.17, 24), [sideMat, faceMat, faceMat]);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.72;
  body.castShadow = true;
  inner.add(body);

  // Bulging cursed eyes
  const eyeWhite = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 180 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  const eyes = [];
  for (const sx of [-0.17, 0.17]) {
    const eg = new THREE.Group();
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), eyeWhite);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), pupilMat);
    p.position.z = 0.11;
    eg.add(w, p);
    eg.position.set(sx, 0.85, 0.12);
    inner.add(eg);
    eyes.push(eg);
  }

  // Unhinged screaming grin
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.032, 8, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x180005 }),
  );
  mouth.position.set(0, 0.62, 0.11);
  mouth.rotation.z = Math.PI;
  inner.add(mouth);

  // Noodle limbs
  const limbMat = new THREE.MeshPhongMaterial({ color: 0xffe0c4, shininess: 90 });
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.44, 8), limbMat);
  leftLeg.position.set(-0.18, 0.24, 0);
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.44, 8), limbMat);
  rightLeg.position.set(0.18, 0.24, 0);
  const shoeMat = new THREE.MeshPhongMaterial({ color: 0x111118, shininess: 120 });
  for (const leg of [leftLeg, rightLeg]) {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), shoeMat);
    shoe.position.set(0, -0.21, 0.06);
    leg.add(shoe);
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.48, 0.76, 0);
  const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.44, 8), limbMat);
  lMesh.position.y = -0.18;
  leftArm.add(lMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.48, 0.76, 0);
  const rMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.44, 8), limbMat);
  rMesh.position.y = -0.18;
  rightArm.add(rMesh);

  const weapon = buildWeaponMesh(tier);
  weapon.position.set(0, -0.34, 0.06);
  rightArm.add(weapon);

  inner.add(leftLeg, rightLeg, leftArm, rightArm);

  // Floating nameplate sprite
  const tag = createLabelSprite(name, 'rgba(10,10,18,0.78)', color);
  tag.position.set(0, 1.55, 0);
  inner.add(tag);

  // Cursed shadow blob beneath chip
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  root.scale.setScalar(scale);
  let swingTimer = 0;
  let hitTimer = 0;

  root.userData = {
    inner,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    weapon,
    eyes,
    mouth,
    tag,
    setStandProgress(p) {
      // 0 = flat poker chip on felt, 1 = standing upright screaming fighter!
      const c = Math.max(0, Math.min(1, p));
      body.rotation.x = (Math.PI / 2) * c;
      body.position.y = 0.1 + 0.62 * c;
      const limbS = Math.max(0.01, c);
      leftLeg.scale.setScalar(limbS);
      rightLeg.scale.setScalar(limbS);
      leftArm.scale.setScalar(limbS);
      rightArm.scale.setScalar(limbS);
      for (const e of eyes) e.scale.setScalar(limbS);
      mouth.scale.setScalar(limbS);
      tag.visible = c > 0.35;
    },
    triggerSwing() {
      swingTimer = 0.28;
    },
    triggerHit() {
      hitTimer = 0.22;
    },
    animate(dt, t, speed = 0) {
      const moving = Math.min(1, speed / 4);
      const stride = Math.sin(t * 14) * moving;
      leftLeg.rotation.x = stride * 0.65;
      rightLeg.rotation.x = -stride * 0.65;
      leftArm.rotation.x = -stride * 0.55;
      inner.position.y = Math.abs(Math.sin(t * 14)) * 0.12 * moving;

      // Twitchy cursed eyes
      eyes[0].position.y = 0.85 + Math.sin(t * 11) * 0.018;
      eyes[1].position.y = 0.85 + Math.cos(t * 13) * 0.018;

      if (swingTimer > 0) {
        swingTimer = Math.max(0, swingTimer - dt);
        const k = Math.sin((1 - swingTimer / 0.28) * Math.PI);
        rightArm.rotation.x = -1.75 * k;
        rightArm.rotation.z = -0.5 * k;
      } else {
        rightArm.rotation.x = stride * 0.4 - 0.35;
        rightArm.rotation.z = -0.18;
      }

      if (weapon.userData.blade) {
        weapon.userData.blade.position.y = Math.sin(t * 60) * 0.015;
      }

      if (hitTimer > 0) {
        hitTimer = Math.max(0, hitTimer - dt);
        body.material = [
          new THREE.MeshBasicMaterial({ color: 0xffffff }),
          faceMat,
          faceMat,
        ];
      } else {
        body.material = [sideMat, faceMat, faceMat];
      }
    },
  };
  return root;
}

export function createCursedBowlingBall(radius = 1.05) {
  const g = new THREE.Group();
  const mat = new THREE.MeshPhongMaterial({
    color: 0x6215c2,
    emissive: 0x22004a,
    shininess: 220,
    specular: 0xffaaff,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 24), mat);
  sphere.castShadow = true;
  g.add(sphere);

  // Glowing finger-hole eyes + wicked grin
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  for (const sx of [-0.34, 0.34]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.2, 12, 12), eyeMat);
    e.position.set(sx * radius, radius * 0.28, radius * 0.85);
    const p = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.09, 8, 8), pupilMat);
    p.position.set(sx * radius, radius * 0.26, radius * 0.99);
    g.add(e, p);
  }
  const grin = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.42, radius * 0.08, 8, 20, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xff1f5a }),
  );
  grin.position.set(0, -radius * 0.12, radius * 0.88);
  grin.rotation.z = Math.PI;
  g.add(grin);
  return g;
}

export function createScreamingPin() {
  const g = new THREE.Group();
  const white = new THREE.MeshPhongMaterial({ color: 0xfefefe, shininess: 150 });
  const red = new THREE.MeshPhongMaterial({ color: 0xe61c2e, shininess: 140 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.72, 12), white);
  base.position.y = 0.36;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.1, 12), red);
  stripe.position.y = 0.76;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), white);
  head.position.y = 0.96;
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  mouth.position.set(0, 0.92, 0.14);
  g.add(base, stripe, head, mouth);
  g.castShadow = true;
  return g;
}

export function createGibBurst(colorHex = '#ff2244', count = 14) {
  const group = new THREE.Group();
  const parts = [];
  const mat1 = new THREE.MeshPhongMaterial({ color: colorHex, shininess: 120 });
  const mat2 = new THREE.MeshBasicMaterial({ color: 0xff1744 }); // cartoon splat droplets
  const mat3 = new THREE.MeshBasicMaterial({ color: 0xffea00 }); // impact stars
  for (let i = 0; i < count; i++) {
    const pick = i % 3;
    const mesh = new THREE.Mesh(
      pick === 0 ? new THREE.BoxGeometry(0.14, 0.08, 0.14) : new THREE.SphereGeometry(0.08, 6, 6),
      pick === 0 ? mat1 : pick === 1 ? mat2 : mat3,
    );
    const ang = Math.random() * Math.PI * 2;
    const spd = 2.5 + Math.random() * 5.5;
    group.add(mesh);
    parts.push({
      mesh,
      vx: Math.cos(ang) * spd,
      vy: 3.5 + Math.random() * 5.5,
      vz: Math.sin(ang) * spd,
      rx: (Math.random() - 0.5) * 14,
      rz: (Math.random() - 0.5) * 14,
    });
  }
  return { group, parts, age: 0, maxAge: 1.05 };
}

export function createSkeletonAsh() {
  const g = new THREE.Group();
  const ash = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.16, 12),
    new THREE.MeshBasicMaterial({ color: 0x222226 }),
  );
  ash.position.y = 0.08;
  const boneMat = new THREE.MeshPhongMaterial({ color: 0xf4f2e8, shininess: 80 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), boneMat);
  skull.position.y = 0.24;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  for (const sx of [-0.06, 0.06]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
    e.position.set(sx, 0.26, 0.14);
    g.add(e);
  }
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 6), boneMat);
  b1.rotation.z = Math.PI / 2;
  b1.rotation.y = 0.6;
  b1.position.y = 0.14;
  const b2 = b1.clone();
  b2.rotation.y = -0.6;
  g.add(ash, skull, b1, b2);
  return g;
}

// ---------- Cocktail Waitress & Rail Drink Glasses ----------

export function createDrinkGlassMesh(glassType = 'pint', colorHex = '#f0b93b') {
  const g = new THREE.Group();
  const col = new THREE.Color(colorHex || '#f0b93b');
  const glassMat = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.48,
    shininess: 180,
    specular: 0xffffff,
  });
  const liqMat = new THREE.MeshPhongMaterial({
    color: col,
    emissive: col.clone().multiplyScalar(0.32),
    shininess: 120,
  });

  if (glassType === 'martini') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.025, 12), glassMat);
    base.position.y = 0.012;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 8), glassMat);
    stem.position.y = 0.11;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.17, 14), glassMat);
    cone.rotation.x = Math.PI;
    cone.position.y = 0.28;
    const liq = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.12, 12), liqMat);
    liq.rotation.x = Math.PI;
    liq.position.y = 0.285;
    const olive = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      new THREE.MeshPhongMaterial({ color: 0x5c3416, shininess: 90 }),
    );
    olive.position.set(0.03, 0.34, 0);
    g.add(base, stem, cone, liq, olive);
  } else if (glassType === 'shot') {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.16, 12), glassMat);
    shell.position.y = 0.08;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.11, 10), liqMat);
    liq.position.y = 0.075;
    const lime = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.012, 6, 10),
      new THREE.MeshPhongMaterial({ color: 0x67e83a }),
    );
    lime.position.set(0.07, 0.16, 0);
    lime.rotation.y = Math.PI / 2;
    g.add(shell, liq, lime);
  } else if (glassType === 'tropical') {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.28, 12), glassMat);
    shell.position.y = 0.14;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.074, 0.21, 10), liqMat);
    liq.position.y = 0.125;
    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.34, 6),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff }),
    );
    straw.position.set(0.04, 0.24, 0);
    straw.rotation.z = -0.22;
    const umbrellaStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5),
      new THREE.MeshBasicMaterial({ color: 0xf4dca0 }),
    );
    umbrellaStick.position.set(-0.04, 0.29, 0.02);
    umbrellaStick.rotation.z = 0.28;
    const umbrellaTop = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.05, 8),
      new THREE.MeshBasicMaterial({ color: 0xffea00 }),
    );
    umbrellaTop.position.set(-0.06, 0.36, 0.02);
    umbrellaTop.rotation.z = 0.28;
    g.add(shell, liq, straw, umbrellaStick, umbrellaTop);
  } else if (glassType === 'coupe') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.025, 12), glassMat);
    base.position.y = 0.012;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), glassMat);
    stem.position.y = 0.095;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.12, 14), glassMat);
    bowl.position.y = 0.22;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.08, 0.085, 12), liqMat);
    liq.position.y = 0.21;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.012, 6, 16),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.28;
    g.add(base, stem, bowl, liq, rim);
  } else if (glassType === 'water') {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 12), glassMat);
    shell.position.y = 0.11;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.066, 0.16, 10), liqMat);
    liq.position.y = 0.095;
    const iceMat = new THREE.MeshPhongMaterial({ color: 0xe8f9ff, transparent: true, opacity: 0.78 });
    const ice1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), iceMat);
    ice1.position.set(-0.02, 0.15, 0.01);
    ice1.rotation.set(0.4, 0.5, 0.2);
    const ice2 = ice1.clone();
    ice2.position.set(0.025, 0.165, -0.02);
    g.add(shell, liq, ice1, ice2);
  } else {
    // pint
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.08, 0.29, 12), glassMat);
    shell.position.y = 0.145;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.07, 0.22, 10), liqMat);
    liq.position.y = 0.125;
    const foam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.098, 0.094, 0.05, 10),
      new THREE.MeshPhongMaterial({ color: 0xfff8e6, shininess: 40 }),
    );
    foam.position.y = 0.255;
    g.add(shell, liq, foam);
  }

  return g;
}

export function createWaitressMesh(name = 'Brenda') {
  const g = new THREE.Group();

  const dressMat = new THREE.MeshPhongMaterial({
    color: 0xd91f5a,
    emissive: 0x420519,
    shininess: 140,
    specular: 0xffa6c4,
  });
  const goldMat = new THREE.MeshPhongMaterial({ color: 0xf0c969, emissive: 0x4d3607, shininess: 180 });
  const skinMat = new THREE.MeshPhongMaterial({ color: 0xf2c29b, shininess: 60 });
  const hairMat = new THREE.MeshPhongMaterial({ color: 0x3b2314, shininess: 80 });
  const trayMat = new THREE.MeshPhongMaterial({ color: 0xdce4ee, shininess: 220, specular: 0xffffff });

  const body = new THREE.Group();
  g.add(body);

  // Legs
  for (const sx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.72, 8), skinMat);
    leg.position.set(sx, 0.36, 0);
    body.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.24), goldMat);
    shoe.position.set(sx, 0.04, 0.05);
    body.add(shoe);
  }

  // Sparkly Vegas cocktail dress skirt + torso + gold sash
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.92, 14), dressMat);
  skirt.position.y = 1.05;
  skirt.castShadow = true;
  body.add(skirt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.62, 12), dressMat);
  torso.position.y = 1.56;
  torso.castShadow = true;
  body.add(torso);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 16), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 1.32;
  body.add(belt);

  // Head, hair, playful visor/bow & smile
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), skinMat);
  head.position.y = 2.15;
  head.castShadow = true;
  body.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hair.position.set(0, 2.18, -0.04);
  body.add(hair);

  const visor = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.04, 6, 16, Math.PI),
    goldMat,
  );
  visor.position.set(0, 2.28, 0.08);
  visor.rotation.x = Math.PI / 2 - 0.35;
  body.add(visor);

  const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), new THREE.MeshBasicMaterial({ color: 0xff2f7a }));
  bow.position.set(0.2, 2.4, 0.05);
  body.add(bow);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161215 });
  for (const sx of [-0.09, 0.09]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eye.position.set(sx, 2.18, 0.25);
    body.add(eye);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.075, 0.018, 6, 10, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xd91f5a }),
  );
  smile.position.set(0, 2.09, 0.25);
  smile.rotation.x = Math.PI;
  body.add(smile);

  // Free arm
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.56, 8), skinMat);
  leftArm.position.set(-0.34, 1.56, 0.05);
  leftArm.rotation.z = 0.42;
  body.add(leftArm);

  // Raised tray arm + silver tray loaded with 4 glowing drinks!
  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.56, 1.98, 0.32);
  body.add(trayGroup);

  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.62, 8), skinMat);
  rightArm.position.set(0.38, 1.72, 0.16);
  rightArm.rotation.z = -0.65;
  rightArm.rotation.x = 0.4;
  body.add(rightArm);

  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.48, 0.05, 18), trayMat);
  tray.castShadow = true;
  trayGroup.add(tray);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 20), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.03;
  trayGroup.add(rim);

  const trayDrinks = [
    ['pint', '#f0b93b', -0.22, -0.14],
    ['tropical', '#ff2f92', 0.2, -0.12],
    ['martini', '#8d5524', -0.12, 0.2],
    ['coupe', '#39ff14', 0.2, 0.16],
  ];
  for (const [gt, col, dx, dz] of trayDrinks) {
    const m = createDrinkGlassMesh(gt, col);
    m.scale.setScalar(1.05);
    m.position.set(dx, 0.025, dz);
    trayGroup.add(m);
  }

  let labelSprite = createLabelSprite(`🍸 ${name.toUpperCase()} · COCKTAILS!`, 'rgba(26,6,20,0.92)', '#ffe6f0', '#ff2f7a');
  labelSprite.scale.set(2.9, 0.56, 1);
  labelSprite.position.set(0, 2.95, 0);
  g.add(labelSprite);

  // Invisible click hitbox so clicking the 3D waitress opens the drink menu
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 3.1, 10),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.set(0.1, 1.55, 0.1);
  hitMesh.userData.isWaitress = true;
  g.add(hitMesh);

  g.userData.hitMesh = hitMesh;
  g.userData.setName = (nextName) => {
    if (!nextName) return;
    g.remove(labelSprite);
    labelSprite = createLabelSprite(
      `🍸 ${String(nextName).toUpperCase()} · COCKTAILS!`,
      'rgba(26,6,20,0.92)',
      '#ffe6f0',
      '#ff2f7a',
    );
    labelSprite.scale.set(2.9, 0.56, 1);
    labelSprite.position.set(0, 2.95, 0);
    g.add(labelSprite);
  };
  g.userData.animate = (dt, t, moving = true) => {
    const speed = moving ? 7.5 : 2.6;
    const amp = moving ? 0.11 : 0.04;
    body.position.y = Math.abs(Math.sin(t * speed)) * amp;
    body.rotation.z = Math.sin(t * speed * 0.5) * (moving ? 0.065 : 0.02);
    trayGroup.rotation.x = Math.sin(t * 2.2) * 0.04;
    trayGroup.rotation.z = Math.cos(t * 1.9) * 0.04;
    labelSprite.position.y = 2.95 + Math.sin(t * 3.0) * 0.07;
  };

  return g;
}
