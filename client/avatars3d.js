import * as THREE from 'three';
import {
  EMOTE_MAP,
  computeSeatLayout,
  getGremlinTraits,
  pickEmoteLine,
  pickReactionLine,
} from '../src/emotes.js';

function createPaperBagTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c49a6c';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle paper creases
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(0, 0, 256, 24);
  ctx.fillRect(0, 224, 256, 32);
  ctx.strokeStyle = 'rgba(60,35,10,0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, 40);
  ctx.lineTo(128, 70);
  ctx.lineTo(236, 38);
  ctx.stroke();

  // Crudely drawn X eyes
  ctx.strokeStyle = '#1e140c';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  for (const cx of [78, 178]) {
    ctx.beginPath();
    ctx.moveTo(cx - 24, 88);
    ctx.lineTo(cx + 24, 134);
    ctx.moveTo(cx + 24, 88);
    ctx.lineTo(cx - 24, 134);
    ctx.stroke();
  }
  // Wobbly sad frown
  ctx.beginPath();
  ctx.arc(128, 210, 44, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  // Tiny "$0" scribble
  ctx.fillStyle = '#7a1f1f';
  ctx.font = '900 28px Comic Sans MS, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BROKE', 128, 240);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedPaperBagTex = null;
function getPaperBagTex() {
  if (!sharedPaperBagTex) sharedPaperBagTex = createPaperBagTexture();
  return sharedPaperBagTex;
}

function drawNameplateCanvas(canvas, { name, bankroll, statusText, statusColor, playerColor, isShooter, isMockBot }) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Main rounded plate
  ctx.fillStyle = 'rgba(12, 13, 20, 0.88)';
  ctx.beginPath();
  ctx.roundRect(10, 8, w - 20, h - 16, 22);
  ctx.fill();

  ctx.lineWidth = isShooter ? 6 : 3.5;
  ctx.strokeStyle = isShooter ? '#ffd966' : playerColor || '#ffffff';
  ctx.stroke();

  // Top line: Name · $bankroll
  const shortName = (isMockBot ? `${name} (BOT)` : name || 'Player').slice(0, 15);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillStyle = '#fffdf5';
  ctx.fillText(`${shortName} · $${Number(bankroll || 0).toLocaleString()}`, w / 2, 34);

  // Bottom status pill
  const pillW = Math.min(w - 60, Math.max(120, statusText.length * 14 + 34));
  ctx.fillStyle = statusColor || 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect((w - pillW) / 2, 54, pillW, 30, 14);
  ctx.fill();

  ctx.font = '900 18px system-ui, sans-serif';
  ctx.fillStyle = '#0e1014';
  if (statusColor === 'rgba(255,255,255,0.18)') ctx.fillStyle = '#d7dae0';
  ctx.fillText(statusText, w / 2, 69);
}

function drawBubbleCanvas(canvas, text, accent = '#ffffff') {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Comic speech bubble body
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = accent || '#16161d';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 10, w - 28, h - 38, 30);
  ctx.fill();
  ctx.stroke();

  // Tail triangle
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.moveTo(w / 2 - 18, h - 32);
  ctx.lineTo(w / 2 + 18, h - 32);
  ctx.lineTo(w / 2, h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accent || '#16161d';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 18, h - 29);
  ctx.lineTo(w / 2, h - 5);
  ctx.lineTo(w / 2 + 18, h - 29);
  ctx.stroke();

  // Crisp comic text with dynamic sizing for punchier shitpost bubbles
  const label = String(text || '').slice(0, 22);
  const fontSize = label.length >= 18 ? 27 : label.length >= 14 ? 32 : 38;
  ctx.fillStyle = '#121319';
  ctx.font = `900 ${fontSize}px "Arial Black", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, (h - 28) / 2 + 5);
}

function buildHatMesh(hat, accentColor) {
  const g = new THREE.Group();
  let propellerBlade = null;
  if (hat === 'visor') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.055, 8, 22),
      new THREE.MeshPhongMaterial({ color: 0x16161c, shininess: 110 }),
    );
    band.rotation.x = Math.PI / 2 - 0.1;
    const bill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.045, 20, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
      new THREE.MeshPhongMaterial({
        color: 0x00d97e,
        transparent: true,
        opacity: 0.78,
        shininess: 220,
        specular: 0xccffee,
      }),
    );
    bill.rotation.y = Math.PI;
    bill.rotation.x = 0.28;
    bill.position.set(0, -0.04, 0.18);
    g.add(band, bill);
    g.position.set(0, 0.24, 0);
  } else if (hat === 'cowboy') {
    const tan = new THREE.MeshPhongMaterial({ color: 0x9c5a27, shininess: 35 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.72, 0.06, 20), tan);
    brim.scale.set(1, 1, 1.18);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.42, 16), tan);
    crown.position.y = 0.2;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.385, 0.385, 0.08, 16),
      new THREE.MeshPhongMaterial({ color: 0x2b130c, shininess: 90 }),
    );
    band.position.y = 0.06;
    g.add(brim, crown, band);
    g.position.set(0, 0.36, 0);
    g.rotation.x = -0.08;
  } else if (hat === 'clown_wig') {
    const cols = [0xff2f7a, 0xffea00, 0x00d9ff, 0xff7b00, 0x00f5a0];
    const positions = [
      [-0.48, 0.1, -0.04, 0.25],
      [0.48, 0.1, -0.04, 0.25],
      [-0.36, 0.32, -0.1, 0.24],
      [0.36, 0.32, -0.1, 0.24],
      [0, 0.38, -0.18, 0.26],
      [-0.46, 0.16, -0.24, 0.22],
      [0.46, 0.16, -0.24, 0.22],
    ];
    positions.forEach(([x, y, z, r], i) => {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(r, 10, 10),
        new THREE.MeshPhongMaterial({ color: cols[i % cols.length], shininess: 40 }),
      );
      puff.position.set(x, y, z);
      g.add(puff);
    });
  } else if (hat === 'fedora') {
    const felt = new THREE.MeshPhongMaterial({ color: 0x22222c, shininess: 45 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20), felt);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.36, 16), felt);
    crown.position.y = 0.18;
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.362, 0.362, 0.075, 16),
      new THREE.MeshPhongMaterial({ color: accentColor || 0xd4a23a, shininess: 90 }),
    );
    ribbon.position.y = 0.06;
    g.add(brim, crown, ribbon);
    g.position.set(0, 0.34, 0.02);
    g.rotation.z = 0.08;
  } else if (hat === 'crown_mini') {
    const gold = new THREE.MeshPhongMaterial({ color: 0xffd166, emissive: 0x3b2600, shininess: 210 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.22, 12), gold);
    g.add(base);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), gold);
      tip.position.set(Math.cos(ang) * 0.22, 0.2, Math.sin(ang) * 0.22);
      g.add(tip);
    }
    g.position.set(0, 0.44, 0);
    g.rotation.z = -0.14;
  } else if (hat === 'propeller') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhongMaterial({ color: 0xff3b5c, shininess: 90 }),
    );
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8),
      new THREE.MeshPhongMaterial({ color: 0xffea00, shininess: 140 }),
    );
    stem.position.y = 0.44;
    propellerBlade = new THREE.Group();
    propellerBlade.position.y = 0.52;
    const b1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.028, 0.11),
      new THREE.MeshPhongMaterial({ color: 0x00d9ff, shininess: 120 }),
    );
    const b2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.028, 0.76),
      new THREE.MeshPhongMaterial({ color: 0xffea00, shininess: 120 }),
    );
    propellerBlade.add(b1, b2);
    g.add(dome, stem, propellerBlade);
    g.position.set(0, 0.26, -0.02);
  }
  g.userData.propellerBlade = propellerBlade;
  return g;
}

function buildEyewearMesh(eyewear) {
  const g = new THREE.Group();
  if (eyewear === 'giant_shades') {
    const lensMat = new THREE.MeshPhongMaterial({ color: 0x0c0e14, shininess: 220, specular: 0x88ccff });
    const frameMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 150 });
    for (const sx of [-0.21, 0.21]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.21, 0.08), frameMat);
      f.position.set(sx, 0, 0);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.095), lensMat);
      l.position.set(sx, 0, 0.01);
      g.add(f, l);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.07), frameMat);
    g.add(bridge);
    g.position.set(0, 0.06, 0.56);
  } else if (eyewear === 'monocle') {
    const gold = new THREE.MeshPhongMaterial({ color: 0xffd166, shininess: 220 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.024, 8, 20), gold);
    rim.position.set(0.2, 0.06, 0.54);
    const glass = new THREE.Mesh(
      new THREE.CircleGeometry(0.155, 16),
      new THREE.MeshBasicMaterial({ color: 0x99f6ff, transparent: true, opacity: 0.26 }),
    );
    glass.position.set(0.2, 0.06, 0.545);
    g.add(rim, glass);
  } else if (eyewear === 'star_shades') {
    const rimMat = new THREE.MeshPhongMaterial({ color: 0xff2f7a, shininess: 190 });
    const lensMat = new THREE.MeshPhongMaterial({ color: 0xffea00, emissive: 0x332200, shininess: 220 });
    for (const sx of [-0.21, 0.21]) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), rimMat);
      star.scale.set(1.1, 1.1, 0.25);
      star.position.set(sx, 0, 0);
      const core = new THREE.Mesh(new THREE.CircleGeometry(0.11, 5), lensMat);
      core.position.set(sx, 0, 0.05);
      g.add(star, core);
    }
    g.position.set(0, 0.06, 0.56);
  }
  return g;
}

function buildMouthPropMesh(mouthProp) {
  const g = new THREE.Group();
  if (mouthProp === 'cigar') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.042, 0.34, 8),
      new THREE.MeshPhongMaterial({ color: 0x6b3e1e, shininess: 35 }),
    );
    body.rotation.x = Math.PI / 2;
    body.rotation.z = 0.28;
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f }),
    );
    tip.position.set(-0.045, 0, 0.17);
    g.add(body, tip);
    g.position.set(0.14, -0.18, 0.52);
  } else if (mouthProp === 'toothpick') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6),
      new THREE.MeshPhongMaterial({ color: 0xf4dca8 }),
    );
    stick.rotation.x = Math.PI / 2;
    stick.rotation.z = -0.35;
    g.add(stick);
    g.position.set(-0.14, -0.19, 0.5);
  } else if (mouthProp === 'mustache') {
    const stacheMat = new THREE.MeshPhongMaterial({ color: 0x261812, shininess: 30 });
    for (const sx of [-1, 1]) {
      const curl = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 4, 8), stacheMat);
      curl.rotation.z = Math.PI / 2 + sx * 0.28;
      curl.position.set(sx * 0.11, -0.12, 0.48);
      g.add(curl);
    }
  }
  return g;
}

function buildMiniDie(size = 0.16) {
  const mat = new THREE.MeshPhongMaterial({ color: 0xe62035, shininess: 180, specular: 0xffffff });
  return new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat);
}

function disposeObjectTree(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.geometry && typeof child.geometry.dispose === 'function') {
      child.geometry.dispose();
    }
    const mats = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
    for (const m of mats) {
      if (!m) continue;
      if (m.map && m.map !== sharedPaperBagTex && typeof m.map.dispose === 'function') {
        m.map.dispose();
      }
      if (typeof m.dispose === 'function') m.dispose();
    }
  });
}

export function createCasinoGremlinMesh(player, traits) {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const bodyPivot = new THREE.Group();
  inner.add(bodyPivot);

  const blazerColor = player.color || '#e2b04a';
  const blazerMat = new THREE.MeshPhongMaterial({ color: blazerColor, shininess: 75 });
  const skinMat = new THREE.MeshPhongMaterial({ color: traits.skinTone, shininess: 48 });
  const whiteMat = new THREE.MeshPhongMaterial({ color: 0xfefcf6, shininess: 95 });
  const darkMat = new THREE.MeshPhongMaterial({ color: 0x16171d, shininess: 110 });

  // Torso (casino blazer)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.12, 16), blazerMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Shirt V-front & bow tie
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 0.22), whiteMat);
  shirt.position.set(0, 0.88, 0.34);
  bodyPivot.add(shirt);

  const bowLeft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 6), darkMat);
  bowLeft.rotation.z = -Math.PI / 2;
  bowLeft.position.set(-0.07, 1.03, 0.46);
  const bowRight = bowLeft.clone();
  bowRight.rotation.z = Math.PI / 2;
  bowRight.position.x = 0.07;
  bodyPivot.add(bowLeft, bowRight);

  if (traits.bling) {
    const goldMat = new THREE.MeshPhongMaterial({ color: 0xffd166, emissive: 0x2e1f00, shininess: 220 });
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 16, Math.PI), goldMat);
    chain.rotation.z = Math.PI;
    chain.position.set(0, 0.96, 0.43);
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 12), goldMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set(0, 0.72, 0.46);
    bodyPivot.add(chain, coin);
  }

  // Shoulders & noodle arms
  const createArm = (side) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.54, 0.98, 0.04);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.54, 6, 10), blazerMat);
    upper.position.set(side * 0.04, -0.26, 0.14);
    upper.rotation.x = -0.65;
    upper.rotation.z = side * -0.14;
    upper.castShadow = true;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 12), whiteMat);
    glove.scale.set(1.05, 0.9, 1.15);
    glove.position.set(side * 0.06, -0.44, 0.36);
    armPivot.add(upper, glove);
    armPivot.userData = { glove };
    return armPivot;
  };
  const leftArm = createArm(-1);
  const rightArm = createArm(1);
  bodyPivot.add(leftArm, rightArm);

  // Tiny held shooter dice (attached to right glove, visible only for shooter!)
  const handDice = new THREE.Group();
  const hd1 = buildMiniDie(0.15);
  hd1.position.set(-0.08, 0.08, 0.09);
  const hd2 = buildMiniDie(0.15);
  hd2.position.set(0.09, 0.12, 0.04);
  hd2.rotation.set(0.6, 0.4, 0.2);
  handDice.add(hd1, hd2);
  handDice.position.copy(rightArm.userData.glove.position);
  handDice.visible = false;
  rightArm.add(handDice);

  // Oversized bobblehead
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0.04);
  bodyPivot.add(headGroup);

  const headScale =
    traits.headShape === 'pear'
      ? [1.06, 1.0, 0.98]
      : traits.headShape === 'bean'
        ? [0.9, 1.16, 0.94]
        : [1.0, 1.0, 1.0];
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 20, 16), skinMat);
  head.scale.set(headScale[0], headScale[1], headScale[2]);
  head.castShadow = true;
  headGroup.add(head);

  // Goofy ears + nose + rosy cheeks
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
    ear.position.set(sx * 0.47 * headScale[0], -0.02, -0.02);
    headGroup.add(ear);
    const cheek = new THREE.Mesh(
      new THREE.CircleGeometry(0.09, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6b8b, transparent: true, opacity: 0.48 }),
    );
    cheek.position.set(sx * 0.27, -0.09, 0.44 * headScale[2]);
    headGroup.add(cheek);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
  nose.scale.set(1, 0.85, 1.25);
  nose.position.set(0, -0.05, 0.51 * headScale[2]);
  headGroup.add(nose);

  // Giant bulging googly eyes with movable pupil groups
  const eyeWhiteMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 200 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090d });
  const eyes = [];
  const pupils = [];
  for (const sx of [-0.18, 0.18]) {
    const eg = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 14), eyeWhiteMat);
    const pg = new THREE.Group();
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), pupilMat);
    p.position.z = 0.135;
    pg.add(p);
    eg.add(ball, pg);
    eg.position.set(sx, 0.11, 0.39 * headScale[2]);
    headGroup.add(eg);
    eyes.push(eg);
    pupils.push(pg);
  }

  // Expressive eyebrows
  const browMat = new THREE.MeshPhongMaterial({ color: 0x1b1512, shininess: 30 });
  const leftBrow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.06), browMat);
  leftBrow.position.set(-0.19, 0.29, 0.45 * headScale[2]);
  const rightBrow = leftBrow.clone();
  rightBrow.position.x = 0.19;
  headGroup.add(leftBrow, rightBrow);

  // Dynamic mouth
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.036, 8, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x1d060b }),
  );
  mouth.position.set(0, -0.2, 0.43 * headScale[2]);
  mouth.rotation.z = Math.PI;
  headGroup.add(mouth);

  // Vegas props
  const hatMesh = buildHatMesh(traits.hat, blazerColor);
  headGroup.add(hatMesh);
  const eyewearMesh = buildEyewearMesh(traits.eyewear);
  headGroup.add(eyewearMesh);
  const mouthPropMesh = buildMouthPropMesh(traits.mouthProp);
  headGroup.add(mouthPropMesh);

  // Broke paper bag (visible when bankroll < 100 && onTable === 0)
  const paperBagMat = new THREE.MeshPhongMaterial({ map: getPaperBagTex(), shininess: 8 });
  const paperSideMat = new THREE.MeshPhongMaterial({ color: 0xb98d5c, shininess: 8 });
  const paperBag = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 1.08, 1.02),
    [paperSideMat, paperSideMat, paperSideMat, paperSideMat, paperBagMat, paperSideMat],
  );
  paperBag.position.set(0, 0.04, 0.04);
  paperBag.visible = false;
  headGroup.add(paperBag);

  // Brief lightning-zap skull overlay
  const skullHead = new THREE.Group();
  const boneMat = new THREE.MeshPhongMaterial({ color: 0xf7f4e8, emissive: 0x444422, shininess: 90 });
  const skBall = new THREE.Mesh(new THREE.SphereGeometry(0.51, 14, 14), boneMat);
  skullHead.add(skBall);
  for (const sx of [-0.18, 0.18]) {
    const hole = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), darkMat);
    hole.position.set(sx, 0.06, 0.42);
    skullHead.add(hole);
  }
  skullHead.visible = false;
  headGroup.add(skullHead);

  // Shooter FX: floating spinning golden crown + soft additive spotlight cone
  const shooterFx = new THREE.Group();
  const crownGold = new THREE.MeshPhongMaterial({ color: 0xffe066, emissive: 0x704d00, shininess: 240 });
  const crown = new THREE.Group();
  const cRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.16, 10), crownGold);
  crown.add(cRing);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), crownGold);
    sp.position.set(Math.cos(a) * 0.26, 0.18, Math.sin(a) * 0.26);
    crown.add(sp);
  }
  crown.position.y = 2.66;
  shooterFx.add(crown);

  const spotCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 5.2, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd966,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  spotCone.position.y = 2.55;
  shooterFx.add(spotCone);
  shooterFx.visible = false;
  inner.add(shooterFx);

  // Rail chip stack resting toward the table rail
  const railChips = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.3, 14),
    new THREE.MeshPhongMaterial({ color: blazerColor, shininess: 140 }),
  );
  railChips.position.set(0.45, 0.65, 0.72);
  railChips.castShadow = true;
  root.add(railChips);

  // Cached Nameplate + Status sprite
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 512;
  nameCanvas.height = 104;
  const nameTex = new THREE.CanvasTexture(nameCanvas);
  nameTex.colorSpace = THREE.SRGBColorSpace;
  const nameSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false }),
  );
  nameSprite.scale.set(2.85, 0.58, 1);
  nameSprite.position.set(0, 3.05, 0);
  root.add(nameSprite);

  // Comic Speech Bubble sprite
  const bubbleCanvas = document.createElement('canvas');
  bubbleCanvas.width = 512;
  bubbleCanvas.height = 160;
  const bubbleTex = new THREE.CanvasTexture(bubbleCanvas);
  bubbleTex.colorSpace = THREE.SRGBColorSpace;
  const bubbleSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: bubbleTex, transparent: true, depthTest: false, opacity: 0 }),
  );
  bubbleSprite.scale.set(3.1, 0.96, 1);
  bubbleSprite.position.set(0, 3.82, 0.2);
  bubbleSprite.visible = false;
  root.add(bubbleSprite);

  // Per-gremlin particle group
  const fxGroup = new THREE.Group();
  root.add(fxGroup);

  root.userData = {
    inner,
    bodyPivot,
    headGroup,
    leftArm,
    rightArm,
    leftBrow,
    rightBrow,
    mouth,
    eyes,
    pupils,
    handDice,
    hatMesh,
    paperBag,
    skullHead,
    shooterFx,
    crown,
    railChips,
    nameCanvas,
    nameTex,
    nameSprite,
    bubbleCanvas,
    bubbleTex,
    bubbleSprite,
    fxGroup,
    nameCacheKey: '',
    updateNameplate(info) {
      const key = `${info.name}|${info.bankroll}|${info.statusText}|${info.isShooter ? 1 : 0}|${info.isMockBot ? 1 : 0}`;
      if (key === this.nameCacheKey) return;
      this.nameCacheKey = key;
      drawNameplateCanvas(nameCanvas, info);
      nameTex.needsUpdate = true;
    },
    showBubble(text, accent = '#16161d') {
      drawBubbleCanvas(bubbleCanvas, text, accent);
      bubbleTex.needsUpdate = true;
      bubbleSprite.visible = true;
    },
  };

  return root;
}

export class AvatarDirector {
  constructor(scene3d, audio = null) {
    this.s = scene3d;
    this.audio = audio;
    this.group = new THREE.Group();
    this.s.scene.add(this.group);

    this.gremlins = new Map(); // playerId -> state
    this.poofs = [];
    this.visible = true;
  }

  attachAudio(audio) {
    this.audio = audio;
  }

  setVisible(visible) {
    this.visible = Boolean(visible);
    this.group.visible = this.visible;
  }

  spawnPoof(x, y, z, color = 0xffffff, count = 10) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
    const geo = new THREE.SphereGeometry(0.16, 7, 7);
    const parts = [];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 2.2;
      g.add(m);
      parts.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 0.6 + Math.random() * 2.2,
        vz: Math.sin(ang) * spd,
      });
    }
    this.group.add(g);
    this.poofs.push({ group: g, mat, parts, age: 0, maxAge: 0.55 });
  }

  spawnGremlinParticles(state, kind) {
    const fx = state.mesh.userData.fxGroup;
    const specs = {
      confetti: { count: 16, colors: [0xff2f7a, 0xffea00, 0x00f5a0, 0x00d9ff, 0xff7b00], geo: 'box', originY: 2.3 },
      sweat: { count: 6, colors: [0x6be8ff], geo: 'sphere', originY: 1.9 },
      tears: { count: 8, colors: [0x4da3ff, 0x80d4ff], geo: 'sphere', originY: 1.65 },
      steam: { count: 8, colors: [0xff4d6d, 0xffffff], geo: 'sphere', originY: 1.95 },
      sparks: { count: 12, colors: [0xfff066, 0x5ce1e6], geo: 'box', originY: 1.6 },
    }[kind];
    if (!specs) return;

    for (let i = 0; i < specs.count; i++) {
      const col = specs.colors[i % specs.colors.length];
      const geo =
        specs.geo === 'box'
          ? new THREE.BoxGeometry(0.11, 0.08, 0.04)
          : new THREE.SphereGeometry(0.065, 6, 6);
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      const side = i % 2 === 0 ? -1 : 1;
      m.position.set(
        kind === 'tears' ? side * 0.2 : (Math.random() - 0.5) * 0.4,
        specs.originY,
        kind === 'tears' ? 0.55 : 0.1,
      );
      let vx = (Math.random() - 0.5) * 2.4;
      let vy = 1.8 + Math.random() * 2.6;
      let vz = (Math.random() - 0.5) * 2.0;
      let gravity = 7.0;
      if (kind === 'tears') {
        vx = side * (0.9 + Math.random() * 0.7);
        vy = 1.2 + Math.random() * 0.9;
        vz = 0.8 + Math.random() * 0.6;
      } else if (kind === 'steam') {
        vx = (Math.random() - 0.5) * 1.1;
        vy = 2.0 + Math.random() * 1.4;
        vz = (Math.random() - 0.5) * 0.6;
        gravity = -0.8;
      } else if (kind === 'sweat') {
        vx = (Math.random() - 0.5) * 2.6;
        vy = 1.1 + Math.random() * 1.2;
        vz = 0.4 + Math.random() * 0.6;
      }
      fx.add(m);
      state.particles.push({ mesh: m, mat, vx, vy, vz, gravity, age: 0, maxAge: kind === 'confetti' ? 1.5 : 0.95 });
    }
  }

  syncPlayers(table, myId = null, mockCrowd = []) {
    if (!table) return;
    const realOthers = (table.order || [])
      .map((id) => table.players?.[id])
      .filter((p) => p && p.connected && p.id !== myId);
    const extras = Array.isArray(mockCrowd) ? mockCrowd.filter((p) => p && p.id !== myId) : [];
    const visiblePlayers = [...realOthers, ...extras];

    const layout = computeSeatLayout(visiblePlayers.map((p) => p.id));
    const seatById = new Map(layout.map((s) => [s.id, s]));
    const keepIds = new Set(visiblePlayers.map((p) => p.id));

    // Remove disconnected / removed players with a quick cartoon poof
    for (const [id, st] of this.gremlins.entries()) {
      if (!keepIds.has(id)) {
        this.spawnPoof(st.mesh.position.x, 1.4, st.mesh.position.z, 0xd8d8e6, 9);
        this.group.remove(st.mesh);
        disposeObjectTree(st.mesh);
        this.gremlins.delete(id);
        this.audio?.gremlinPoof?.();
      }
    }

    // Add or update visible gremlins
    for (const p of visiblePlayers) {
      const seat = seatById.get(p.id);
      const onTable = Object.values(p.bets || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      const bankroll = Number(p.bankroll) || 0;
      const isShooter = table.shooter === p.id;
      const isBroke = bankroll < 100 && onTable <= 0;

      let statusText = 'WATCHING';
      let statusColor = 'rgba(255,255,255,0.18)';
      if (isShooter) {
        statusText = '🎲 SHOOTER';
        statusColor = '#ffd966';
      } else if (isBroke) {
        statusText = '😭 BROKE';
        statusColor = '#8ab4ff';
      } else if (onTable > 0) {
        statusText = `BET $${Math.round(onTable).toLocaleString()}`;
        statusColor = '#5bd18b';
      }

      let st = this.gremlins.get(p.id);
      if (!st) {
        const traits = getGremlinTraits(p.id, p.name);
        const mesh = createCasinoGremlinMesh(p, traits);
        mesh.position.set(seat.x, -0.35, seat.z);
        mesh.rotation.y = seat.rotY;
        mesh.scale.setScalar(0.01);
        this.group.add(mesh);
        st = {
          id: p.id,
          player: p,
          traits,
          mesh,
          seat,
          targetPos: new THREE.Vector3(seat.x, 0, seat.z),
          targetRotY: seat.rotY,
          spawnScale: 0.01,
          isShooter,
          isBroke,
          onTable,
          bankroll,
          anim: null, // { kind, elapsed, duration, phase }
          bubbleTimer: 0,
          bubbleMax: 2.6,
          particles: [],
          idleSeed: (p.id.charCodeAt(0) || 1) * 1.37 + Math.random() * 6,
          particleAccum: 0,
        };
        this.gremlins.set(p.id, st);
        this.spawnPoof(seat.x, 1.3, seat.z, 0xffe066, 8);
      } else {
        st.player = p;
        st.seat = seat;
        st.targetPos.set(seat.x, 0, seat.z);
        st.targetRotY = seat.rotY;
        st.isShooter = isShooter;
        st.isBroke = isBroke;
        st.onTable = onTable;
        st.bankroll = bankroll;
      }

      const ud = st.mesh.userData;
      ud.shooterFx.visible = isShooter;
      ud.handDice.visible = isShooter;
      ud.paperBag.visible = isBroke;

      // Compact rail chip stack proportional to bankroll
      if (bankroll <= 0) {
        ud.railChips.visible = false;
      } else {
        ud.railChips.visible = true;
        const hScale = Math.max(0.28, Math.min(2.2, bankroll / 900));
        ud.railChips.scale.set(1, hScale, 1);
        ud.railChips.position.y = 0.5 + 0.15 * hScale;
      }

      ud.updateNameplate({
        name: p.name,
        bankroll,
        statusText,
        statusColor,
        playerColor: p.color,
        isShooter,
        isMockBot: Boolean(p.isBot || p.isMockBot),
      });
    }
  }

  getShooterHandWorldPos(shooterId) {
    const st = this.gremlins.get(shooterId);
    if (!st) return null;
    const p = new THREE.Vector3();
    p.copy(st.targetPos);
    p.x += (st.seat?.railDirX || 0) * 1.1;
    p.z += (st.seat?.railDirZ || 1) * 1.1;
    p.y = 2.05;
    return p;
  }

  setStateAnim(st, kind, duration, { bubble = null, bubbleColor = '#16161d', particles = null } = {}) {
    st.anim = { kind, elapsed: 0, duration };
    st.particleAccum = 0;
    if (bubble) {
      st.mesh.userData.showBubble(bubble, bubbleColor);
      st.bubbleMax = Math.max(2.2, duration);
      st.bubbleTimer = st.bubbleMax;
    }
    if (particles) {
      this.spawnGremlinParticles(st, particles);
    }
  }

  triggerEmote(playerId, emoteId, { lineIdx = 0, customBubble = null, customLine = null, speak = true, playSfx = true } = {}) {
    const st = this.gremlins.get(playerId);
    const def = EMOTE_MAP[emoteId];
    if (!st || !def) return;

    const particleKind =
      emoteId === 'hype'
        ? 'confetti'
        : emoteId === 'rage'
          ? 'steam'
          : emoteId === 'sweat'
            ? 'sweat'
            : emoteId === 'cry'
              ? 'tears'
              : null;

    this.setStateAnim(st, emoteId, 2.4, {
      bubble: `${def.emoji} ${customBubble || def.bubble}`,
      bubbleColor: def.color,
      particles: particleKind,
    });

    if (emoteId === 'rage') {
      this.s.addScreenShake(0.18);
    }
    if (playSfx) {
      this.audio?.playEmoteSfx?.(emoteId);
    }
    if (speak) {
      const line = customLine || pickEmoteLine(emoteId, lineIdx);
      this.audio?.speakLine?.(line, {
        pitch: st.traits.voicePitch,
        rate: st.traits.voiceRate,
      });
    }
  }

  onRollStart(shooterId) {
    for (const [id, st] of this.gremlins.entries()) {
      if (id === shooterId) {
        this.setStateAnim(st, 'throw', 0.65, { bubble: '🎲 HERE WE GO!', bubbleColor: '#ffd966' });
      } else if (st.onTable > 0) {
        this.setStateAnim(st, 'anticipate', 1.15);
      }
    }
  }

  onRollSettled(roll, _table = null) {
    if (!roll) return;
    const results = roll.results || {};
    let biggestWinner = null;
    let biggestLoser = null;
    let anyWin = false;
    let anyBigWin = false;
    let anyLose = false;

    for (const [id, st] of this.gremlins.entries()) {
      const r = results[id];
      const net = Number(r?.net) || 0;
      if (net > 0) {
        anyWin = true;
        const isBig = net >= 100 || Boolean(roll.pointMade);
        if (isBig) anyBigWin = true;
        this.setStateAnim(st, isBig ? 'hype' : 'win', isBig ? 2.6 : 2.0, {
          bubble: `+$${net.toLocaleString()}!`,
          bubbleColor: '#00f5a0',
          particles: 'confetti',
        });
        if (!biggestWinner || net > biggestWinner.net) biggestWinner = { st, net, isBig };
      } else if (net < 0) {
        anyLose = true;
        const isSeven = Boolean(roll.sevenOut);
        this.setStateAnim(st, isSeven ? 'rage' : 'cry', isSeven ? 2.7 : 2.1, {
          bubble: isSeven ? `7-OUT! -$${Math.abs(net)}` : `-$${Math.abs(net).toLocaleString()}`,
          bubbleColor: '#ff4d6d',
          particles: isSeven ? 'steam' : 'tears',
        });
        if (!biggestLoser || net < biggestLoser.net) biggestLoser = { st, net, isSeven };
      } else if (roll.sevenOut) {
        this.setStateAnim(st, 'laugh', 2.4, {
          bubble: 'HAHA 7-OUT!',
          bubbleColor: '#ffea00',
        });
      }
    }

    if (roll.sevenOut) {
      this.audio?.loseGroan?.(true);
      const speaker = biggestLoser?.st || [...this.gremlins.values()][0];
      if (speaker) {
        this.audio?.speakLine?.(pickReactionLine('seven_out', roll.total + Date.now()), {
          pitch: speaker.traits.voicePitch,
          rate: speaker.traits.voiceRate,
        });
      }
    } else if (biggestWinner) {
      this.audio?.winCheer?.(anyBigWin);
      this.audio?.speakLine?.(
        pickReactionLine(biggestWinner.isBig ? 'big_win' : 'win', biggestWinner.net + roll.total),
        {
          pitch: biggestWinner.st.traits.voicePitch,
          rate: biggestWinner.st.traits.voiceRate,
        },
      );
    } else if (biggestLoser) {
      this.audio?.loseGroan?.(false);
      this.audio?.speakLine?.(pickReactionLine('lose', Math.abs(biggestLoser.net) + roll.total), {
        pitch: biggestLoser.st.traits.voicePitch,
        rate: biggestLoser.st.traits.voiceRate,
      });
    } else if (anyWin) {
      this.audio?.winCheer?.(anyBigWin);
    } else if (anyLose) {
      this.audio?.loseGroan?.(false);
    }
  }

  onBailout(playerId, _name = 'Player') {
    const speaker = this.gremlins.get(playerId) || [...this.gremlins.values()][0];
    for (const [id, st] of this.gremlins.entries()) {
      if (id === playerId) {
        this.setStateAnim(st, 'cry', 2.8, {
          bubble: 'BAILOUT 😭',
          bubbleColor: '#8ab4ff',
          particles: 'tears',
        });
      } else {
        this.setStateAnim(st, 'laugh', 2.5, {
          bubble: 'ATM RUN! 🤣',
          bubbleColor: '#ffea00',
        });
      }
    }
    if (speaker) {
      this.audio?.speakLine?.(pickReactionLine('bailout', Date.now()), {
        pitch: speaker.traits.voicePitch,
        rate: speaker.traits.voiceRate,
      });
    }
  }

  onDisaster(disaster) {
    if (!disaster) return;
    const kind = disaster.kind || 'earthquake';
    const affectedIds = new Set(
      (disaster.effects || []).map((e) => e.playerId).filter(Boolean),
    );
    const bubbleMap = {
      flood: 'GLUB GLUB!',
      lightning: 'ZAP!!',
      tornado: 'WHOAAA!!',
      earthquake: 'QUAKE!!',
      acid_rain: 'IT BURNS!',
      meteor: 'DUCK!!',
    };
    const all = [...this.gremlins.values()];
    for (const st of all) {
      const hit = affectedIds.has(st.id);
      this.setStateAnim(st, `disaster_${kind}`, 2.9, {
        bubble: hit && kind === 'lightning' ? 'FRIED!!' : bubbleMap[kind] || 'OH NO!!',
        bubbleColor: kind === 'acid_rain' ? '#00f5a0' : '#ffea00',
        particles: kind === 'lightning' ? 'sparks' : kind === 'flood' ? 'sweat' : null,
      });
    }
    if (all.length) {
      const speaker = all[Math.floor(Math.random() * all.length)];
      this.audio?.speakLine?.(pickReactionLine('disaster', disaster.seq || Date.now()), {
        pitch: speaker.traits.voicePitch,
        rate: Math.min(1.5, speaker.traits.voiceRate + 0.1),
      });
    }
  }

  update(dt, t) {
    // Update disconnect/spawn poofs
    for (let i = this.poofs.length - 1; i >= 0; i--) {
      const p = this.poofs[i];
      p.age += dt;
      const k = p.age / p.maxAge;
      if (k >= 1) {
        this.group.remove(p.group);
        p.mat.dispose();
        if (p.parts[0]?.mesh?.geometry) p.parts[0].mesh.geometry.dispose();
        this.poofs.splice(i, 1);
        continue;
      }
      p.mat.opacity = 1 - k;
      for (const pt of p.parts) {
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.vy -= 4.5 * dt;
        pt.mesh.scale.setScalar(1 + k * 0.9);
      }
    }

    if (!this.visible) return;

    const dieWorld = this.s.die1 ? this.s.die1.position : new THREE.Vector3(0, 0.3, 0);

    for (const st of this.gremlins.values()) {
      const ud = st.mesh.userData;

      // Smooth spawn pop & seat lerp
      st.spawnScale = Math.min(1, st.spawnScale + dt * 5.2);
      const popScale = st.spawnScale < 1 ? 1 + Math.sin(st.spawnScale * Math.PI) * 0.22 : 1;
      st.mesh.scale.setScalar(Math.max(0.01, st.spawnScale * popScale));
      st.mesh.position.lerp(st.targetPos, Math.min(1, dt * 6));
      st.mesh.rotation.y += (st.targetRotY - st.mesh.rotation.y) * Math.min(1, dt * 6);

      // Crown & propeller continuous spin
      if (ud.shooterFx.visible) {
        ud.crown.rotation.y += dt * 1.9;
        ud.crown.position.y = 2.66 + Math.sin(t * 3.5 + st.idleSeed) * 0.08;
      }
      if (ud.hatMesh?.userData?.propellerBlade) {
        ud.hatMesh.userData.propellerBlade.rotation.y += dt * 11;
      }

      // Reset pose targets
      let posY = 0;
      let rotY = 0;
      let bodyRotX = st.onTable > 0 ? 0.18 : st.isBroke ? 0.24 : -0.05;
      let bodyRotZ = Math.sin(t * 1.7 + st.idleSeed) * 0.04;
      let headRotX = Math.sin(t * 2.1 + st.idleSeed) * 0.05;
      let headRotZ = Math.cos(t * 1.4 + st.idleSeed) * 0.04;
      let lArmX = -0.15;
      let lArmZ = 0.08;
      let rArmX = st.isShooter ? -0.65 : -0.15;
      let rArmZ = st.isShooter ? -0.12 : -0.08;
      let browAngle = 0;
      let mouthScaleY = 1;
      let mouthRotZ = Math.PI; // happy grin default
      let showSkull = false;

      if (st.isBroke && !st.anim) {
        posY = -0.12;
        headRotX = 0.22;
        mouthRotZ = 0;
        browAngle = -0.35;
      } else if (st.isShooter && !st.anim) {
        // Shake the shooter dice eagerly!
        rArmX = -0.75 + Math.sin(t * 16 + st.idleSeed) * 0.18;
        rArmZ = -0.12 + Math.cos(t * 19 + st.idleSeed) * 0.12;
      }

      // Active emote / reaction animation overrides
      if (st.anim) {
        st.anim.elapsed += dt;
        const a = st.anim;
        const e = a.elapsed;
        const p = Math.min(1, e / a.duration);

        switch (a.kind) {
          case 'hype':
          case 'win': {
            const amp = a.kind === 'hype' ? 0.52 : 0.34;
            posY = Math.abs(Math.sin(e * 11)) * amp;
            lArmX = -2.45 + Math.sin(e * 18) * 0.28;
            rArmX = -2.45 - Math.sin(e * 18) * 0.28;
            headRotZ = Math.sin(e * 12) * 0.16;
            mouthScaleY = 1.65;
            mouthRotZ = Math.PI;
            break;
          }
          case 'pray': {
            posY = Math.sin(e * 14) * 0.04;
            bodyRotX = 0.32 + Math.sin(e * 28) * 0.03;
            lArmX = -1.25;
            lArmZ = -0.62;
            rArmX = -1.25;
            rArmZ = 0.62;
            headRotX = -0.22 + Math.sin(e * 32) * 0.02;
            browAngle = -0.32;
            mouthScaleY = 0.65;
            break;
          }
          case 'rage': {
            const slam = Math.abs(Math.sin(e * 16));
            bodyRotX = 0.2 + slam * 0.34;
            lArmX = -1.85 + slam * 1.45;
            rArmX = -1.85 + slam * 1.45;
            headRotZ = Math.sin(e * 36) * 0.14;
            browAngle = 0.55;
            mouthRotZ = 0;
            mouthScaleY = 1.45;
            st.particleAccum += dt;
            if (st.particleAccum > 0.35 && p < 0.75) {
              st.particleAccum = 0;
              this.spawnGremlinParticles(st, 'steam');
            }
            break;
          }
          case 'laugh': {
            posY = Math.abs(Math.sin(e * 15)) * 0.16;
            bodyRotX = -0.18 + Math.sin(e * 15) * 0.16;
            rArmX = -1.45;
            rArmZ = -0.15;
            lArmX = -0.5;
            headRotX = -0.2 + Math.sin(e * 18) * 0.14;
            mouthScaleY = 1.85;
            mouthRotZ = Math.PI;
            break;
          }
          case 'sweat': {
            bodyRotX = 0.2 + Math.sin(e * 42) * 0.03;
            headRotZ = Math.sin(e * 10) * 0.18;
            lArmX = -0.9;
            rArmX = -0.9;
            browAngle = -0.38;
            mouthRotZ = 0;
            mouthScaleY = 0.7;
            st.particleAccum += dt;
            if (st.particleAccum > 0.28 && p < 0.8) {
              st.particleAccum = 0;
              this.spawnGremlinParticles(st, 'sweat');
            }
            break;
          }
          case 'cry': {
            bodyRotX = 0.42;
            posY = -0.18 + Math.sin(e * 18) * 0.03;
            headRotX = 0.25;
            lArmX = -1.6;
            lArmZ = -0.35;
            rArmX = -1.6;
            rArmZ = 0.35;
            browAngle = -0.45;
            mouthRotZ = 0;
            mouthScaleY = 1.3;
            st.particleAccum += dt;
            if (st.particleAccum > 0.2 && p < 0.82) {
              st.particleAccum = 0;
              this.spawnGremlinParticles(st, 'tears');
            }
            break;
          }
          case 'throw': {
            const swing = Math.sin(p * Math.PI);
            bodyRotX = 0.28 * swing;
            rArmX = -0.5 - 1.9 * swing;
            break;
          }
          case 'anticipate': {
            bodyRotX = 0.34;
            lArmX = -0.55;
            rArmX = -0.55;
            headRotX = 0.12;
            break;
          }
          case 'disaster_flood': {
            posY = 0.35 + Math.sin(e * 9 + st.idleSeed) * 0.22;
            lArmX = -2.3 + Math.sin(e * 16) * 0.4;
            rArmX = -2.3 - Math.sin(e * 16) * 0.4;
            headRotX = -0.25;
            mouthScaleY = 1.7;
            break;
          }
          case 'disaster_lightning': {
            showSkull = Math.floor(e * 18) % 2 === 0 && p < 0.7;
            posY = Math.abs(Math.sin(e * 38)) * 0.14;
            headRotZ = Math.sin(e * 60) * 0.24;
            lArmX = -1.8 + Math.sin(e * 45) * 0.3;
            rArmX = -1.8 - Math.sin(e * 45) * 0.3;
            break;
          }
          case 'disaster_tornado': {
            rotY = e * 14;
            posY = 0.22 + Math.sin(e * 10) * 0.18;
            lArmX = -2.2;
            rArmX = -2.2;
            break;
          }
          case 'disaster_earthquake': {
            bodyRotZ = Math.sin(e * 40) * 0.2;
            headRotZ = Math.cos(e * 46) * 0.28;
            bodyRotX = 0.25;
            lArmX = -0.7;
            rArmX = -0.7;
            break;
          }
          case 'disaster_acid_rain': {
            posY = Math.abs(Math.sin(e * 14)) * 0.22;
            lArmX = -2.6;
            lArmZ = -0.5;
            rArmX = -2.6;
            rArmZ = 0.5;
            headRotX = 0.2;
            break;
          }
          case 'disaster_meteor': {
            // Duck completely behind rail, then slowly peek eyes back up!
            posY = p < 0.65 ? -0.95 : THREE.MathUtils.lerp(-0.95, -0.15, (p - 0.65) / 0.35);
            bodyRotX = 0.35;
            lArmX = -2.4;
            rArmX = -2.4;
            break;
          }
          default:
            break;
        }

        if (a.elapsed >= a.duration) {
          st.anim = null;
        }
      }

      ud.inner.position.y = posY;
      ud.inner.rotation.y = rotY;
      ud.bodyPivot.rotation.x = bodyRotX;
      ud.bodyPivot.rotation.z = bodyRotZ;
      ud.headGroup.rotation.x = headRotX;
      ud.headGroup.rotation.z = headRotZ;
      ud.leftArm.rotation.x = lArmX;
      ud.leftArm.rotation.z = lArmZ;
      ud.rightArm.rotation.x = rArmX;
      ud.rightArm.rotation.z = rArmZ;
      ud.leftBrow.rotation.z = browAngle;
      ud.rightBrow.rotation.z = -browAngle;
      ud.mouth.scale.set(1, mouthScaleY, 1);
      ud.mouth.rotation.z = mouthRotZ;
      ud.skullHead.visible = showSkull;

      // Subtle googly eye tracking toward dice
      const lookDx = THREE.MathUtils.clamp((dieWorld.x - st.mesh.position.x) * 0.02, -0.055, 0.055);
      const lookDy = THREE.MathUtils.clamp((dieWorld.y - 1.55) * 0.02, -0.04, 0.03);
      for (const pg of ud.pupils) {
        pg.position.x = lookDx;
        pg.position.y = lookDy;
      }

      // Speech bubble spring-in & fade-out
      if (st.bubbleTimer > 0) {
        st.bubbleTimer = Math.max(0, st.bubbleTimer - dt);
        const age = st.bubbleMax - st.bubbleTimer;
        const spring = age < 0.16 ? Math.sin((age / 0.16) * (Math.PI / 2)) * 1.12 : 1.0;
        const fade = st.bubbleTimer < 0.35 ? st.bubbleTimer / 0.35 : 1;
        ud.bubbleSprite.scale.set(3.1 * spring, 0.96 * spring, 1);
        ud.bubbleSprite.position.y = 3.82 + Math.sin(t * 5 + st.idleSeed) * 0.05;
        ud.bubbleSprite.material.opacity = fade;
        ud.bubbleSprite.visible = true;
      } else {
        ud.bubbleSprite.visible = false;
      }

      // Update per-gremlin particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const pt = st.particles[i];
        pt.age += dt;
        if (pt.age >= pt.maxAge) {
          ud.fxGroup.remove(pt.mesh);
          pt.mesh.geometry.dispose();
          pt.mat.dispose();
          st.particles.splice(i, 1);
          continue;
        }
        pt.vy -= pt.gravity * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.rotation.x += dt * 5;
        pt.mesh.rotation.z += dt * 4;
        pt.mat.opacity = 1 - pt.age / pt.maxAge;
      }
    }
  }

  dispose() {
    for (const st of this.gremlins.values()) {
      this.group.remove(st.mesh);
      disposeObjectTree(st.mesh);
    }
    this.gremlins.clear();
    for (const p of this.poofs) {
      this.group.remove(p.group);
      p.mat.dispose();
      if (p.parts[0]?.mesh?.geometry) p.parts[0].mesh.geometry.dispose();
    }
    this.poofs = [];
    this.s.scene.remove(this.group);
  }
}
