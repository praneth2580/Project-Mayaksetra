// Hand-placed pixel art. Each sprite is a grid of palette keys ('.' = clear).
// Sprites are baked once into small offscreen canvases and cached.

export const PALETTE = {
  k: '#141221', // outline
  w: '#e8eef8',
  g: '#9aa3b5',
  d: '#4b5263',
  s: '#c98e6b',
  v: '#7fd6ff',
  r: '#d94a4a',
  o: '#ff9f2a',
  y: '#ffd65c',
  c: '#bdf3ff',
  C: '#5cc8f0',
  b: '#2f6fa8',
  p: '#7a6596',
  P: '#4a3b63',
  e: '#ff5a5a',
  m: '#ff4fa8',
  n: '#5a4a6e',
};

export const SPRITES = {
  heavy: [
    '...kkkk...',
    '..kggggk..',
    '..kgvvgk..',
    '.kkggggkk.',
    'kaawwwwaak',
    'kaawggwaak',
    'kAkwggwkAk',
    'kgkwwwwkgk',
    '.kkddddkk.',
    '..kwddwk..',
    '..kwkkwk..',
    '..kdk.kdk.',
    '.kddk.kddk',
    '.kkkk.kkkk',
  ],
  scout: [
    '....kkk...',
    '...kaaak..',
    '..kaavvk..',
    '..kaaaak..',
    '...kwwk...',
    '..kwaawk..',
    '.kwkwwkwk.',
    '..kkwwkk..',
    '...kddk...',
    '...kwwk...',
    '..kwkkwk..',
    '..kdk.kdk.',
    '.kdk...kdk',
    '.kk.....kk',
  ],
  engineer: [
    '...kkkk...',
    '..kyaaak..',
    '..kaaaak..',
    '..kvvvvk..',
    '.kkwwwwkk.',
    'kgkwaawkgk',
    'kgkwwwwkgk',
    '.kkwwwwkk.',
    '..kddddk..',
    '..kwwwwk..',
    '..kwkkwk..',
    '..kdk.kdk.',
    '..kdk.kdk.',
    '.kkk..kkk.',
  ],
  medic: [
    '...kkkk...',
    '..kwwwwk..',
    '..kwsswk..',
    '..kwsswk..',
    '.kkwwwwkk.',
    'kwkwaawkwk',
    'kwkaaaakwk',
    '.kkwaawkk.',
    '..kwwwwk..',
    '..kwwwwk..',
    '..kwkkwk..',
    '..kgk.kgk.',
    '..kgk.kgk.',
    '.kkk..kkk.',
  ],
  stalk: [
    '....k.k.k.....',
    '...kckckck....',
    '..kpppppppkk..',
    '.kppPPPPPpppk.',
    'keppPPPPPPppk.',
    'kppppppppppPk.',
    '.kkpPkkkkPpk..',
    '..kpk....kpk..',
    '..kpk....kpk..',
    '.kkk....kkk...',
  ],
  leech: [
    '....kkkk....',
    '..kkPPPPkk..',
    '.kPPpmpPPPk.',
    'kmmPpppPPPPk',
    'kmmPPPPPPPPk',
    '.kPPPPPPPPk.',
    '..kkPPPPkk..',
    '....kkkk....',
  ],
  shardback: [
    '...k.k.k....',
    '..kckckck...',
    '.kcCcCcCck..',
    'kCbCbCbCbCk.',
    'kbbbbbbbbbbk',
    'keddddddddk.',
    '.kddddddddk.',
    '.kdk.kdk.kdk',
    '.kk..kk..kk.',
  ],
  spitter: [
    '...kkkk...',
    '..kmmmmk..',
    '.kmPkkPmk.',
    '.kmkeekmk.',
    '.kmPkkPmk.',
    '..kmmmmk..',
    '...kppk...',
    '..kkppkk..',
    '.kpkppkpk.',
    'kpk.pp.kpk',
    'kk..pp..kk',
    '...kkkk...',
  ],
  colossus: [
    '.......kkkk.......',
    '......kccCCk......',
    '.....kcCeeCCk.....',
    '.....kCCCCCbk.....',
    '...kkkCbbbbbkkk...',
    '..kccCCCCCCCCbbk..',
    '.kcCCkCCCCCCkCbbk.',
    '.kCCk.kCCCCk.kCbk.',
    'kcCk..kCbbCk..kCbk',
    'kCbk..kCbbCk..kbbk',
    'kkk...kCCCCk...kkk',
    '......kCbbCk......',
    '.....kCCkkCCk.....',
    '.....kCbk.kCbk....',
    '....kCbbk.kCbbk...',
    '....kkkkk.kkkkk...',
  ],
  nest: [
    '....kkkk....',
    '..kknnnnkk..',
    '.knnmnnmnnk.',
    '.knnnnnnnnk.',
    'knmnnnnnmnnk',
    'knnnnmnnnnnk',
    'kkknnnnnnkkk',
    '..kkkkkkkk..',
  ],
  drill: [
    '.....kk.....',
    '....kook....',
    '....kook....',
    '...kggggk...',
    '..kgwwwwgk..',
    '..kgwoowgk..',
    '..kgwwwwgk..',
    '..kggggggk..',
    '.kgdkddkdgk.',
    '.kgdkddkdgk.',
    'kggggggggggk',
    'kddddddddddk',
    '.kk......kk.',
  ],
  survivor: [
    '..kkkk..',
    '.kooook.',
    '.kovvok.',
    '.kooook.',
    '..kook..',
    '.kooook.',
    'kokookok',
    'k.kook.k',
    '..kook..',
    '..kddk..',
    '..kdkdk.',
    '..kk.kk.',
  ],
  pod: [
    '....kkkk....',
    '...kwwwwk...',
    '..kwvvvvwk..',
    '..kwvvvvwk..',
    '.kwwwwwwwwk.',
    '.kwggggggwk.',
    '.kwgyyyygwk.',
    '.kwggggggwk.',
    '.kwwwwwwwwk.',
    '..kggggggk..',
    '.kgk....kgk.',
    'kgk......kgk',
    'kk........kk',
  ],
  terminal: [
    '.kkkkkkkk.',
    '.kvvvvvvk.',
    '.kvwvvvvk.',
    '.kvvvvwvk.',
    '.kvvvvvvk.',
    '.kkkkkkkk.',
    '...kggk...',
    '...kggk...',
    '..kggggk..',
    '.kggyyggk.',
    '.kggggggk.',
    '.kkkkkkkk.',
  ],
  afg: [
    '.....kk.....',
    '....kvvk....',
    '....kvvk....',
    '...kgvvgk...',
    '..kgwvvwgk..',
    '.kgwwvvwwgk.',
    'kgwwvwwvwwgk',
    'kgwvvvvvvwgk',
    'kgwwvwwvwwgk',
    '.kgwwwwwwgk.',
    '..kggggggk..',
    '.kgddddddgk.',
    'kgdkkkkkkdgk',
    'kkk......kkk',
  ],
  pylon: [
    '..kk..',
    '.kvvk.',
    '.kvvk.',
    '..kk..',
    '..kgk.',
    '.kggk.',
    '.kgwk.',
    '.kggk.',
    '.kgwk.',
    '.kggk.',
    'kggggk',
    'kkkkkk',
  ],
  bomb: [
    '....y..',
    '...k...',
    '.kkkkk.',
    'kdddddk',
    'kdrdddk',
    'kdddddk',
    '.kkkkk.',
  ],
  spire: [
    '...kk...',
    '..kcck..',
    '..kcCk..',
    '..kcCk..',
    '.kccCbk.',
    '.kcCCbk.',
    '.kcCbbk.',
    '.kcCCbk.',
    'kccCCbbk',
    'kcCCbbbk',
    'kkkkkkkk',
  ],
  rock: [
    '....kkkk......',
    '..kkggggkk....',
    '.kggggdggdk...',
    '.kgggddgggdkk.',
    'kgggdddggggddk',
    'kggdddggggdddk',
    'kgddddgggddddk',
    '.kkddddddddkk.',
    '...kkkkkkkk...',
  ],
  ore: [
    '...k....',
    '..kyk.k.',
    '..kyokyk',
    '.kyookok',
    '.kyokkk.',
    'kkkk....',
  ],
  remains: [
    '..k..k..',
    '.kwkkwk.',
    'kwwwwwwk',
    '.kkkkkk.',
  ],
};

// Tinted 7x7 icons: 'x' takes the icon colour, 'k' stays dark.
export const ICONS = {
  collapse: ['..xxx..', '.xkkkx.', 'xkkkkkx', 'xkkkkkx', 'xkkkkkx', '.xkkkx.', '..xxx..'],
  upheaval: ['...x...', '..xxx..', '.xxxxx.', '...x...', '...x...', '.xxxxx.', 'xxxxxxx'],
  corrode: ['...x...', '..xxx..', '..xxx..', '.xxxxx.', '.xxkxx.', '.xxxxx.', '..xxx..'],
  warp: ['.xxxx..', 'x....x.', 'x.xx..x', 'x.x.x.x', 'x..xx.x', '.x....x', '..xxxx.'],
  mend: ['.......', '...x...', '...x...', '.xxxxx.', '...x...', '...x...', '.......'],
  spawn: ['..xxx..', '.xxxxx.', 'xkxxxkx', 'xxxxxxx', '.xxkxx.', '..x.x..', '.......'],
  skull: ['..xxx..', '.xxxxx.', 'xkxxxkx', 'xxxxxxx', '.xxkxx.', '.x.x.x.', '.......'],
  fizzle: ['x.....x', '.x...x.', '..x.x..', '...x...', '..x.x..', '.x...x.', 'x.....x'],
  shield: ['.xxxxx.', 'xkkkkkx', 'xkxxxkx', 'xkxxxkx', '.xkxkx.', '..xkx..', '...x...'],
};

// 3x5 digits for damage numbers.
export const DIGITS = {
  0: ['xxx', 'x.x', 'x.x', 'x.x', 'xxx'],
  1: ['.x.', 'xx.', '.x.', '.x.', 'xxx'],
  2: ['xxx', '..x', 'xxx', 'x..', 'xxx'],
  3: ['xxx', '..x', '.xx', '..x', 'xxx'],
  4: ['x.x', 'x.x', 'xxx', '..x', '..x'],
  5: ['xxx', 'x..', 'xxx', '..x', 'xxx'],
  6: ['xxx', 'x..', 'xxx', 'x.x', 'xxx'],
  7: ['xxx', '..x', '.x.', '.x.', '.x.'],
  8: ['xxx', 'x.x', 'xxx', 'x.x', 'xxx'],
  9: ['xxx', 'x.x', 'xxx', '..x', 'xxx'],
  '-': ['...', '...', 'xxx', '...', '...'],
  '+': ['...', '.x.', 'xxx', '.x.', '...'],
};

const cache = new Map();

function bake(key, rows, colours) {
  if (cache.has(key)) return cache.get(key);
  const h = rows.length;
  const w = rows[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const colour = colours[ch];
      if (!colour) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  cache.set(key, canvas);
  return canvas;
}

const darken = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

// A unit/object sprite. `accent` recolours a person's armour; `hollow` gives the Hollowed palette.
export function sprite(name, { accent, hollow } = {}) {
  const key = `${name}|${accent ?? ''}|${hollow ? 'h' : ''}`;
  const colours = { ...PALETTE, a: accent ?? '#8a93a8', A: darken(accent ?? '#8a93a8', 0.6) };
  if (hollow) Object.assign(colours, { w: '#3a2d52', g: '#2a2140', d: '#1c1530', a: '#b06cff', A: '#6a3a9e', v: '#ff4fff', s: '#5a3d6a' });
  return bake(key, SPRITES[name], colours);
}

export function icon(name, colour) {
  return bake(`icon|${name}|${colour}`, ICONS[name], { x: colour, k: '#141221' });
}

export function digit(ch, colour) {
  return bake(`digit|${ch}|${colour}`, DIGITS[ch], { x: colour });
}
