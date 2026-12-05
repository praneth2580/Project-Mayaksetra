// Hand-placed pixel art. Each sprite is a grid of palette keys ('.' = clear).
// Sprites are baked once into small offscreen canvases and cached.

export const PALETTE = {
  ...PALETTE2,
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
  N: '#3d3150',
  x: '#1d1026',
  G: '#8fe36a',
  H: '#3f8f45',
  M: '#a8336f',
  O: '#b8601a',
};

import { PALETTE2, SPRITES2 } from './sprites2.js';

// Mechs are drawn as a left half and mirrored, so they are always symmetrical.
const mirror = (rows) => rows.map((row) => row + [...row].reverse().join(''));

// Drawn at full board resolution. Every other sprite is drawn at half
// resolution and smoothed up 2x (see scale2x below).
const HIRES = new Set([...Object.keys(SPRITES2), 'survivor', 'pod', 'terminal', 'pylon', 'bomb', 'remains', 'wreck', 'heavy', 'scout', 'engineer', 'medic', 'stalk', 'leech', 'shardback', 'spitter', 'nest', 'colossus', 'afg', 'drill']);

export const SPRITES = {
  // Fallen mech: broken armour in the pilot's colour, glowing with recoverable ore.
  wreck: [
    '........kk..........',
    '..kk...kaak....kk...',
    '.kaak.kaLaak..kgk...',
    '.kAAk.kaaaAk.kgdk...',
    '..kk.kkAAAkkkkdk..y.',
    '....kaaaAAAAak.k.yoy',
    '...kaLaaAAAAAAk...y.',
    '..kkkkkkkkkkkkkk....',
  ],
  // Heavy: a wide brawler. Huge shoulders, big fists, short thick legs.
  heavy: mirror([
    '.........kkk',
    '..kkkkk.kaaa',
    '.kLLaaakkvvv',
    'kLaaaaaAkaaa',
    'kaaaaaaAkkkk',
    'kaaaaaAAkaaa',
    'kAAAAAAkLaaa',
    '.kkkkkkkaaay',
    '.kaaAk.kaaay',
    '.kaaAk.kAaaa',
    '.kaaAk.kkAAA',
    'kgggggk.kddd',
    'kgwggdk.kddd',
    'kgggddk.kkkk',
    '.....kaaaAk.',
    '.....kaaaAk.',
    '.....kdddDk.',
    '....kaaaaAk.',
    '....kaaaaAk.',
    '...kgggggdk.',
    '...kkkkkkkk.',
  ]),
  // Scout: tall and slim. Twin antennas, a wide visor, long legs.
  scout: mirror([
    '.......k....',
    '.......k....',
    '.......kkkkk',
    '......kaaaaa',
    '......kvvvvv',
    '......kaaaaa',
    '.......kkkkk',
    '....kk.kLaaa',
    '...kaak.kaay',
    '...kAAk.kaaa',
    '...kdk..kAAA',
    '...kdk...kdd',
    '...kdk...kkk',
    '..kgggk.kaak',
    '..kkgk..kaAk',
    '...kk...kaAk',
    '........kdDk',
    '.......kaAk.',
    '.......kaAk.',
    '......kaAk..',
    '......kaAk..',
    '.....kgggk..',
    '.....kkkkk..',
  ]),
  // Engineer: a squat tracked rig. Raised claw arms, a beacon, hazard stripes.
  engineer: mirror([
    '.k.k........',
    '.kgk....kkkk',
    '.kgk....kyyy',
    '.kdk..kkkkkk',
    '.kdk.kaaaaaa',
    '.kdk.kaLaaaa',
    '.kdkkkavvvvv',
    '.kddddavvvvv',
    '..kkkkaaaaaa',
    '.....kyyDDyy',
    '.....kAAAAAA',
    '....kkkkkkkk',
    '..kkdddddddd',
    '.kdgdgdgdgdg',
    '.kdddddddddd',
    '.kdgdgdgdgdg',
    '..kkkkkkkkkk',
  ]),
  // Medic: a round white hover pod with a red cross and small side arms.
  medic: mirror([
    '.......kkkkk',
    '.....kkwwwww',
    '....kwwwwwww',
    '...kwwwwwvvv',
    '...kwwwwwvvv',
    '..kawwwwwwww',
    '..kawwwwwwrr',
    '.kkawwwwwwrr',
    'kgkawwwwrrrr',
    'kgkawwwwrrrr',
    'kgkaawwwwwrr',
    '.kkAaawwwwrr',
    '...kAaaawwww',
    '....kAAaaaaa',
    '.....kkAAAAA',
    '.......kkkkk',
    '............',
    '.....vv.vvv.',
    '......v..v..',
  ]),
  // Stalk Beast: a horned charger. Big bone horns, hunched shoulders, four legs.
  stalk: mirror([
    '.kk..........',
    'kwwk.........',
    'kwwwk........',
    '.kwwwk..kkkkk',
    '..kwwwkkppppp',
    '...kwwkppppPP',
    '....kkkpeeppp',
    '.....kppeeppP',
    '.....kpppppPP',
    '...kkpPPPPkkk',
    '..kppkkkkkppp',
    '.kpppppppPPPP',
    '.kppPPppPPPPP',
    '.kpPkkpPkkkkk',
    '.kpPk.kpPk...',
    '.kpPk.kpPk...',
    '.kkkk.kkkk...',
  ]),
  // Void Leech: a green slug that is mostly a round, toothed mouth.
  leech: mirror([
    '......kkkkk',
    '....kkGGGGG',
    '...kGGeGGGG',
    '..kGGGkkkkk',
    '.kGGGkmmmmm',
    '.kGGkmwmwmx',
    'kGGGkmmxxxx',
    'kGHGkmwmwmx',
    'kHHGGkmmmmm',
    '.kHHGGkkkkk',
    '.kkHHHHHHHH',
    'k.kkHHHHHHH',
    '...kkkkkkkk',
  ]),
  // Shardback: a low armoured crawler with crystal spikes on its shell.
  shardback: mirror([
    '...........k',
    '......k...kc',
    '.....kck..kc',
    '..k..kcCk.kc',
    '.kck.kcCkkcc',
    '.kcCkkcCCkcC',
    'kcCCbkCCbkCC',
    'kCCbbbCbbbCb',
    'kbbbbbbbbbbb',
    '.kkkkkkkkkkk',
    '.kddddddeedd',
    '.kdddddddddd',
    '..kddk.kddkk',
    '..kkkk.kkkk.',
  ]),
  // Rift Spitter: a tall pink stalk with one huge eye.
  spitter: mirror([
    '.....kkkk',
    '...kkmmmm',
    '..kmmmmmm',
    '.kmmmMkkk',
    '.kmmMkeee',
    'kmmmMkeyy',
    'kmmmMkeee',
    '.kmMMMkkk',
    '.kMMMMMMM',
    '..kkMMMMM',
    '....kkkkk',
    '......kpp',
    '......kpp',
    '.....kppp',
    '......kpp',
    '......kpp',
    '....kkppp',
    '..kkppkpp',
    '.kppkk.kp',
    'kppk...kp',
    'kkk....kk',
  ]),
  // Prism Colossus: a towering crystal giant with a single red eye slit.
  colossus: mirror([
    '...............k',
    '.........k....kc',
    '........kck...kc',
    '........kcCk.kcc',
    '....k...kcCkkkcC',
    '...kck..kcCbkccC',
    '...kcCk.kkkkkkkk',
    '..kccCk..kbbbbbb',
    '..kcCCbk.kbeeeee',
    '.kccCCbk.kbbbbbb',
    '.kcCCbbkkkkkkkkk',
    'kccCCbbkcccCCCCC',
    'kcCCCbbkccCCCCCm',
    'kcCCbbbkcCCCCCmm',
    'kCCCbbkkcCCCCCmm',
    'kCCbbbk.kCCCCCCm',
    'kCbbbk..kCCbbbbb',
    'kCbbbk..kbbbbbbb',
    'kcCbbk...kkkkkkk',
    'kcCCbk..kcCCCbk.',
    'kccCbk..kcCCbbk.',
    '.kcCbk..kcCCbbk.',
    '.kkkk...kCCbbbk.',
    '........kCCbbbk.',
    '.......kcCCbbbk.',
    '.......kcCbbbbk.',
    '......kccCbbbbk.',
    '......kkkkkkkkk.',
  ]),
  // Spitter Nest: a mound riddled with holes and glowing eggs.
  nest: mirror([
    '.......kkkkkk',
    '.....kknnnnnn',
    '....knnNNnnnn',
    '...knnNxxNnnm',
    '..knnnNxxNnmm',
    '..knnnnNNnnmm',
    '.knnmmnnnnnnn',
    '.knmmmmnnNNNn',
    'knnmmmmnNxxxN',
    'knnnmmnnNxxxN',
    'knNNnnnnnNNNn',
    'kNNNNNnnnnnnn',
    '.kkNNNNNNNNNN',
    '...kkkkkkkkkk',
  ]),
  // Ore Drill: an orange derrick tower.
  drill: mirror([
    '.......kk',
    '......koo',
    '......koo',
    '.....kooO',
    '.....kkkk',
    '....kg.kg',
    '....kgkgg',
    '...kg.kgk',
    '...kgkgkg',
    '..kg.kgkk',
    '..kgkg.kg',
    '.kkkkkkkk',
    '.koooooOO',
    '.koyyoooO',
    '.kooooOOO',
    'kkkkkkkkk',
    'kdddddddd',
    'kkkkkkkkk',
  ]),
  // Survivor: a person in an orange suit with both arms up, calling for help.
  survivor: mirror([
    '.....kk',
    '....kww',
    '...kwvv',
    '...kwww',
    '.k...kk',
    'kok.koo',
    '.kokooo',
    '..kkooy',
    '...kooo',
    '...kooo',
    '...kOOk',
    '...kOk.',
    '..kkkk.',
  ]),
  // Forward Pod: a landing capsule with a window and a yellow band.
  pod: mirror([
    '......kk',
    '.....kww',
    '....kwww',
    '...kwwvv',
    '...kwvvv',
    '..kwwvvv',
    '..kwwwww',
    '..kggggg',
    '..kwwwww',
    '..kwwwyy',
    '..kwwwww',
    '..kggggg',
    '.kkgdddd',
    'kgk.kddd',
    'kk...kkk',
  ]),
  // Expedition Terminal: a screen with green text on a stand.
  terminal: mirror([
    '.kkkkkk',
    '.kvvvvv',
    '.kvwvvv',
    '.kvvvGv',
    '.kvGGvv',
    '.kkkkkk',
    '....kgg',
    '....kgg',
    '...kggg',
    '..kgggy',
    '..kgggg',
    '.kkkkkk',
  ]),
  // Anchor Field Generator: a bright crystal floating over a tripod base (it matches the logo).
  afg: mirror([
    '.........k',
    '........kc',
    '.......kcw',
    '......kcww',
    '.....kcwwv',
    '....kcwvvv',
    '....kCvvvv',
    '.....kCvvC',
    '......kCCC',
    '.......kCb',
    '........kb',
    '.........k',
    '..........',
    '.....kkkkk',
    '....kggggg',
    '...kgwwwgg',
    '...kgggddd',
    '....kkgddd',
    '..kk.kgdvv',
    '.kgk.kgddd',
    'kggk.kkkkk',
    'kgk.......',
    'kk........',
  ]),
  // Anchor Pylon: a tall spike with a cyan tip, the colour of the field.
  pylon: mirror([
    '...k',
    '..kv',
    '.kvw',
    '..kv',
    '...k',
    '..kg',
    '..kg',
    '..kw',
    '..kg',
    '..kg',
    '.kgg',
    'kggd',
    'kkkk',
  ]),
  // Bomb: a charge with a fuse spark and a red light that blinks.
  bomb: mirror([
    '....y',
    '....k',
    '..kkk',
    '.kddd',
    'kdddd',
    'kdddr',
    'kdddd',
    '.kddd',
    '..kkk',
  ]),
  // Remains: an old orange suit from an earlier expedition, lying in the crystal.
  remains: [
    '...kkk..........',
    '..kwwwk.kkkkkk..',
    '.kwvvwkkoooooOk.',
    '..kwwwkkooOooOkk',
    '...kkk.kkkkkkk.k',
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
  mark: ['...x...', '.xxxxx.', '.x.x.x.', 'xxx.xxx', '.x.x.x.', '.xxxxx.', '...x...'],
  jam: ['x...x..', '.x.x.x.', '..x...x', '.......', 'x...x..', '.x.x.x.', '..x...x'],
  root: ['x.....x', '.x...x.', '.x.x.x.', '..xxx..', '...x...', '..x.x..', '.x...x.'],
  poison: ['...x...', '..xxx..', '.xxxxx.', '.xxkxx.', 'xxkxxxx', 'xxxxxxx', '.xxxxx.'],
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

// Scale2x (EPX): doubles a pixel grid while rounding off staircase corners.
function scale2x(rows) {
  const at = (x, y) => rows[y]?.[x] ?? '.';
  const out = [];
  for (let y = 0; y < rows.length; y++) {
    let top = '';
    let bottom = '';
    for (let x = 0; x < rows[y].length; x++) {
      const p = at(x, y);
      const a = at(x, y - 1);
      const b = at(x + 1, y);
      const c = at(x - 1, y);
      const d = at(x, y + 1);
      top += (c === a && c !== d && a !== b ? a : p) + (a === b && a !== c && b !== d ? b : p);
      bottom += (d === c && d !== b && c !== a ? c : p) + (b === d && b !== a && d !== c ? d : p);
    }
    out.push(top, bottom);
  }
  return out;
}

const darken = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

const lighten = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v) => Math.round(v + (255 - v) * f);
  return `#${((1 << 24) | (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1)}`;
};

// A unit/object sprite. `accent` recolours a person's armour; `hollow` gives the Hollowed palette.
export function sprite(name, { accent, hollow } = {}) {
  const key = `${name}|${accent ?? ''}|${hollow ? 'h' : ''}`;
  const hull = accent ?? '#8a93a8';
  const colours = { ...PALETTE, a: hull, A: darken(hull, 0.62), L: lighten(hull, 0.45), D: '#2b2e3d' };
  if (hollow) Object.assign(colours, { w: '#3a2d52', g: '#2a2140', d: '#1c1530', a: '#8a4fd0', A: '#4f2a80', L: '#b98cff', v: '#ff4fff', y: '#ff4fff', r: '#b06cff', s: '#5a3d6a' });
  const rows = SPRITES[name] ?? SPRITES2[name];
  return bake(key, HIRES.has(name) ? rows : scale2x(rows), colours);
}

export function icon(name, colour) {
  return bake(`icon|${name}|${colour}`, ICONS[name], { x: colour, k: '#141221' });
}

export function digit(ch, colour) {
  return bake(`digit|${ch}|${colour}`, DIGITS[ch], { x: colour });
}
