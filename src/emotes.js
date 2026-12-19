// Pure shared module for Craps++ emotes, deterministic gremlin traits, seating layout,
// reaction voice lines, and solo-preview mock crowd players. Zero DOM / Three.js imports.

export const EMOTE_COOLDOWN_MS = 1500;
export const SERVER_EMOTE_COOLDOWN_MS = 1100;

export const EMOTE_LIST = [
  {
    id: 'hype',
    label: 'Hype',
    emoji: '🎉',
    hotkey: '1',
    bubble: "LET'S GO!!",
    color: '#00f5a0',
    lines: ["Let's go!", 'Big money!', 'Pay the table!', 'Hot shooter!'],
  },
  {
    id: 'pray',
    label: 'Pray',
    emoji: '🙏',
    hotkey: '2',
    bubble: 'COME ON!!',
    color: '#ffd166',
    lines: ['Baby needs shoes!', 'Come on dice!', 'No whammy!', 'Daddy needs rent!'],
  },
  {
    id: 'rage',
    label: 'Rage',
    emoji: '🤬',
    hotkey: '3',
    bubble: 'RIGGED!!',
    color: '#ff4d6d',
    lines: ['This table is rigged!', 'Are you kidding me?!', 'Unbelievable!', 'Flip the table!'],
  },
  {
    id: 'laugh',
    label: 'Mock',
    emoji: '🤣',
    hotkey: '4',
    bubble: 'HAHAHA!!',
    color: '#ffea00',
    lines: ['Hahaha!', 'Get wrecked!', 'Pass the dice!', 'Better luck next time!'],
  },
  {
    id: 'sweat',
    label: 'Sweat',
    emoji: '😰',
    hotkey: '5',
    bubble: 'UH OH...',
    color: '#5ce1e6',
    lines: ['I am sweating!', 'Do not seven out!', 'Hold my chips!', 'My heart!'],
  },
  {
    id: 'cry',
    label: 'Broke',
    emoji: '😭',
    hotkey: '6',
    bubble: "I'M BROKE!",
    color: '#8ab4ff',
    lines: ['My rent money!', 'Call the ATM!', 'I am ruined!', 'Somebody spot me!'],
  },
];

export const EMOTE_MAP = Object.fromEntries(EMOTE_LIST.map((e) => [e.id, e]));

export const REACTION_LINES = {
  win: ['We are so back!', 'Tendies secured!', 'Absolute cinema!', 'Literally free money!', 'Check em!'],
  big_win: [
    'Generational wealth unlocked!',
    'Quit your job right now!',
    'We are eating wagyu tonight!',
    'Absolute peak cinema!',
    'Call the pit boss, we broke the table!',
  ],
  lose: [
    'It is so over!',
    'Skill issue!',
    'Pure unadulterated pain!',
    'My landlord is gonna be furious!',
    'Liquidated again!',
  ],
  seven_out: [
    'Seven out! Back to Wendys!',
    'Bogged! He bought and they dumped it!',
    'It is officially so over!',
    'Ratio plus seven out!',
    'Pack your bags, the heater is dead!',
  ],
  bailout: [
    'Walk of shame to the ATM!',
    'Mom! Wire me another thousand!',
    'Broke boy alert! Paper bag revoked!',
    'Maxed out the credit card again!',
    'Generational debt achieved!',
  ],
  disaster: [
    'The glowies activated the weather machine!',
    'What in the unhinged fever dream is this?!',
    'Save my chips, leave the children!',
    'Normal day in Las Vegas!',
    'The pit boss pressed the red button!',
  ],
};

export function isValidEmote(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(EMOTE_MAP, id);
}

export function pickEmoteLine(emoteId, lineIdx = 0) {
  const def = EMOTE_MAP[emoteId];
  if (!def || !def.lines?.length) return '';
  const idx = Math.abs(Math.floor(Number(lineIdx) || 0)) % def.lines.length;
  return def.lines[idx];
}

export function pickReactionLine(kind, seed = 0) {
  const list = REACTION_LINES[kind];
  if (!list?.length) return '';
  const idx = Math.abs(Math.floor(Number(seed) || 0)) % list.length;
  return list[idx];
}

// Deterministic FNV-1a 32-bit unsigned hash
export function hashString(str) {
  const s = String(str ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const HATS = ['visor', 'cowboy', 'clown_wig', 'fedora', 'crown_mini', 'propeller'];
const EYEWEAR = ['none', 'giant_shades', 'monocle', 'star_shades'];
const MOUTH_PROPS = ['none', 'cigar', 'toothpick', 'mustache'];
const HEAD_SHAPES = ['round', 'pear', 'bean'];
const SKIN_TONES = [0xffcca8, 0xf2a679, 0xe3b888, 0xd6c7ff, 0xc7e8a9, 0xffb7c5];

export function getGremlinTraits(playerId, name = '') {
  const base = hashString(`${playerId}|${name}`);
  const h1 = hashString(`${base}:hat`);
  const h2 = hashString(`${base}:eye`);
  const h3 = hashString(`${base}:mouth`);
  const h4 = hashString(`${base}:bling`);
  const h5 = hashString(`${base}:shape`);
  const h6 = hashString(`${base}:skin`);
  const h7 = hashString(`${base}:pitch`);
  const h8 = hashString(`${base}:rate`);

  const pitchNorm = (h7 % 1000) / 1000;
  const rateNorm = (h8 % 1000) / 1000;

  return {
    hat: HATS[h1 % HATS.length],
    eyewear: EYEWEAR[h2 % EYEWEAR.length],
    mouthProp: MOUTH_PROPS[h3 % MOUTH_PROPS.length],
    bling: (h4 % 100) < 45,
    headShape: HEAD_SHAPES[h5 % HEAD_SHAPES.length],
    skinTone: SKIN_TONES[h6 % SKIN_TONES.length],
    voicePitch: Number((0.65 + pitchNorm * 1.2).toFixed(3)),
    voiceRate: Number((0.98 + rateNorm * 0.38).toFixed(3)),
  };
}

// Compute seat positions around the back & side rails (felt is 14x7, rails end at x=±7.65, z=±4.15).
export function computeSeatLayout(ids) {
  const list = Array.isArray(ids) ? ids : [];
  const n = list.length;
  if (n === 0) return [];

  const backSlot = (x, z = -4.6) => ({ x, z, rotY: 0, railDirX: 0, railDirZ: 1 });
  const leftSlot = (z) => ({ x: -8.15, z, rotY: Math.PI / 2, railDirX: 1, railDirZ: 0 });
  const rightSlot = (z) => ({ x: 8.15, z, rotY: -Math.PI / 2, railDirX: -1, railDirZ: 0 });

  let slots = [];
  if (n === 1) {
    slots = [backSlot(0)];
  } else if (n === 2) {
    slots = [backSlot(-2.9), backSlot(2.9)];
  } else if (n === 3) {
    slots = [backSlot(-4.3), backSlot(0), backSlot(4.3)];
  } else if (n === 4) {
    slots = [backSlot(-4.6), backSlot(-1.55), backSlot(1.55), backSlot(4.6)];
  } else {
    slots = [
      backSlot(-5.2),
      backSlot(-2.6),
      backSlot(0),
      backSlot(2.6),
      backSlot(5.2),
      leftSlot(-1.35),
      rightSlot(-1.35),
      leftSlot(1.35),
      rightSlot(1.35),
    ];
    for (let i = 9; i < n; i++) {
      const k = i - 9;
      const col = k % 5;
      const row = Math.floor(k / 5);
      const xBase = -4.4 + col * 2.2 + (row % 2 === 0 ? 0.55 : -0.55);
      slots.push(backSlot(xBase, -5.85 - row * 1.25));
    }
  }

  return list.map((id, i) => ({ id, ...slots[i] }));
}

export function createMockCrowdPlayers() {
  return [
    {
      id: 'bot_vic',
      name: 'Vegas Vic',
      color: '#4aa3e2',
      bankroll: 1850,
      bets: { pass: 50, place6: 60 },
      connected: true,
      isMockBot: true,
    },
    {
      id: 'bot_lou',
      name: 'Lucky Lou',
      color: '#5bd18b',
      bankroll: 520,
      bets: { field: 25 },
      connected: true,
      isMockBot: true,
    },
    {
      id: 'bot_tony',
      name: 'Big Tony',
      color: '#f08c3a',
      bankroll: 2600,
      bets: { pass: 100, place8: 120 },
      connected: true,
      isMockBot: true,
    },
    {
      id: 'bot_sal',
      name: 'Broke Sal',
      color: '#b77be8',
      bankroll: 45,
      bets: {},
      connected: true,
      isMockBot: true,
    },
  ];
}
