// Pixel art for Acts 2-5: enemies, mission objects and the extra mech classes.
// Same format as sprites.js: a grid of palette keys, drawn at full board resolution.

// Symmetrical sprites are drawn as a left half and mirrored.
const mirror = (rows) => rows.map((row) => row + [...row].reverse().join(''));

// Extra palette keys used by these sprites (merged into PALETTE in sprites.js).
export const PALETTE2 = {
  J: '#c8e04a', // poison yellow-green
  T: '#2f6b35', // deep jungle green
  Q: '#1d3d22', // darkest green
  B: '#6b4a2a', // bark
  F: '#e07a8a', // flesh
  I: '#c0c6d0', // steel
  Z: '#ff3cf0', // glitch magenta
  R: '#d0263a', // rift red
  X: '#5a0f18', // dried blood
  W: '#ffe9a8', // pale glow
};

// A rough, deterministic noise for the procedural sprites.
const noise = (x, y) => {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

// Outline every filled cell's empty 4-neighbours in dark.
function outlined(g) {
  const h = g.length;
  const w = g[0].length;
  const out = g.map((r) => [...r]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (g[y][x] !== '.') continue;
      const near = [g[y - 1]?.[x], g[y + 1]?.[x], g[y][x - 1], g[y][x + 1]].some((c) => c && c !== '.' && c !== 'k');
      if (near) out[y][x] = 'k';
    }
  }
  return out.map((r) => r.join(''));
}

// The Hungry Canopy: a huge crown of leaves over a toothed maw, roots splayed below.
function canopy() {
  const W = 84;
  const H = 66;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const blobs = [
    [42, 24, 36, 15],
    [22, 28, 17, 11],
    [62, 28, 17, 11],
    [42, 13, 22, 10],
    [30, 17, 15, 9],
    [54, 17, 15, 9],
  ];
  const crown = (x, y) => blobs.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1);
  // Trunk and roots.
  for (let y = 30; y < H - 1; y++) {
    const half = 7 + Math.max(0, y - 50) * 0.9;
    for (let x = Math.round(42 - half); x <= Math.round(42 + half); x++) g[y][x] = x < 42 - half + 3 ? 'O' : noise(x, y) > 0.8 ? 'X' : 'B';
  }
  for (const [tx, ty] of [[6, H - 2], [20, H - 2], [64, H - 2], [78, H - 2]]) {
    for (let t = 0; t <= 1; t += 0.02) {
      const x = Math.round(42 + (tx - 42) * t);
      const y = Math.round(52 + (ty - 52) * t);
      for (const dx of [0, 1]) if (g[y]?.[x + dx]) g[y][x + dx] = 'B';
    }
  }
  // Crown, lit from above.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!crown(x, y)) continue;
      const n = noise(x, y);
      const shade = y / 40 + (n - 0.5) * 0.35;
      g[y][x] = n > 0.94 ? 'J' : shade < 0.32 ? 'G' : shade < 0.62 ? 'H' : shade < 0.85 ? 'T' : 'Q';
    }
  }
  // Hanging vines with poison tips.
  for (const [vx, len] of [[12, 9], [19, 12], [29, 7], [55, 7], [65, 12], [72, 9]]) {
    const start = blobs.reduce((m, [cx, cy, rx, ry]) => (Math.abs(vx - cx) < rx ? Math.max(m, Math.round(cy + ry * Math.sqrt(Math.max(0, 1 - ((vx - cx) / rx) ** 2)))) : m), 0);
    for (let k = 0; k < len; k++) if (g[start + k]) g[start + k][vx] = k === len - 1 ? 'J' : 'T';
  }
  // The maw.
  for (let y = 28; y <= 42; y++) {
    for (let x = 30; x <= 54; x++) {
      const d = ((x - 42) / 11) ** 2 + ((y - 35) / 6) ** 2;
      if (d < 1) g[y][x] = d < 0.45 ? 'R' : 'X';
    }
  }
  for (let x = 33; x <= 51; x += 3) {
    g[30][x] = 'w';
    g[31][x] = 'w';
    g[40][x + 1] = 'w';
    g[39][x + 1] = 'w';
  }
  return outlined(g);
}

// The Heart of Māyā: a vast crystal heart, veined and pulsing, wrapped in red rifts.
function heart() {
  const W = 72;
  const H = 62;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  // Two lobes and a point: the classic heart, but made of faceted crystal.
  const inHeart = (x, y) => {
    const u = (x - 36) / 22;
    const v = (26 - y) / 22;
    return (u * u + v * v - 1) ** 3 - u * u * v * v * v < 0;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!inHeart(x, y)) continue;
      const n = noise(x, y);
      const facet = (Math.floor((x + y) / 7) + Math.floor((x - y + 80) / 9)) % 3;
      const lit = (36 - x) * 0.02 + (30 - y) * 0.025 + facet * 0.12;
      g[y][x] = n > 0.95 ? 'W' : lit > 0.55 ? 'F' : lit > 0.25 ? 'r' : lit > -0.05 ? 'R' : 'X';
    }
  }
  // Glowing veins.
  for (const [x0, y0, x1, y1] of [[36, 8, 30, 30], [30, 30, 36, 46], [36, 8, 46, 26], [46, 26, 38, 40], [22, 14, 30, 30]]) {
    for (let t = 0; t <= 1; t += 0.02) {
      const x = Math.round(x0 + (x1 - x0) * t);
      const y = Math.round(y0 + (y1 - y0) * t);
      if (g[y]?.[x] && g[y][x] !== '.') g[y][x] = 'y';
    }
  }
  // Rift roots below.
  for (const [tx, ty] of [[8, H - 2], [24, H - 2], [48, H - 2], [64, H - 2]]) {
    for (let t = 0; t <= 1; t += 0.02) {
      const x = Math.round(36 + (tx - 36) * t);
      const y = Math.round(44 + (ty - 44) * t);
      if (g[y]?.[x] === '.') g[y][x] = t > 0.6 ? 'X' : 'R';
    }
  }
  return outlined(g);
}

// Māyā: the planet's eye. A crystal-shard lid around a living iris, vines and rifts beneath.
function maya() {
  const W = 84;
  const H = 64;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const cx = 42;
  const cy = 26;
  // Crystal shards radiating from behind the eye.
  for (let k = 0; k < 14; k++) {
    const a = Math.PI + (k / 13) * Math.PI;
    const len = 26 + (k % 3) * 5;
    for (let t = 0; t < len; t++) {
      const x = Math.round(cx + Math.cos(a) * t * 1.5);
      const y = Math.round(cy + Math.sin(a) * t);
      for (const dx of [0, 1]) if (g[y]?.[x + dx] === '.') g[y][x + dx] = t > len - 4 ? 'c' : t % 5 === 0 ? 'C' : 'v';
    }
  }
  // The eye: an almond of flesh-and-crystal lids.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x - cx) / 34;
      const h = 16 * (1 - u * u);
      if (Math.abs(u) >= 1 || Math.abs(y - cy) > h) continue;
      const edge = h - Math.abs(y - cy);
      g[y][x] = edge < 2 ? 'b' : edge < 4 ? 'P' : 'w';
      const d = Math.hypot(x - cx, (y - cy) * 1.15);
      if (d < 13) g[y][x] = d < 5 ? 'x' : d < 6 ? 'R' : d < 9 ? (noise(x, y) > 0.5 ? 'G' : 'H') : d < 11 ? 'Z' : 'M';
    }
  }
  g[cy - 3][cx - 3] = 'W';
  g[cy - 3][cx - 2] = 'W';
  g[cy - 2][cx - 3] = 'W';
  // Roots and rifts beneath.
  for (const [tx, ty, col] of [[6, H - 2, 'T'], [22, H - 2, 'R'], [42, H - 2, 'B'], [62, H - 2, 'R'], [78, H - 2, 'T']]) {
    for (let t = 0; t <= 1; t += 0.015) {
      const x = Math.round(cx + (tx - cx) * t);
      const y = Math.round(cy + 12 + (ty - cy - 12) * t);
      for (const dx of [0, 1]) if (g[y]?.[x + dx] === '.') g[y][x + dx] = col;
    }
  }
  return outlined(g);
}

export const SPRITES2 = {
  // ---------- Act 2: The Overgrowth ----------
  // Thornwolf: a crouched green wolf, yellow eyes, thorns on its shoulders.
  thornwolf: mirror([
    'k.........',
    'kk........',
    'kTk.......',
    'kGTkkkkkkk',
    '.kGGGGGGGG',
    '.kGyyGGGGG',
    '.kGykGGGGG',
    '..kGGGGGGw',
    '...kGGGGwk',
    '.k.kTGGGGw',
    'kJkkTTTTTT',
    'kTJTTTTTTT',
    'kTTkTTTTTT',
    '.kTk.kTTTT',
    '.kTk.kTTkk',
    '.kkk.kkk..',
  ]),
  // Vine Trapper: a fanged bulb on a stem, ringed by leaves.
  trapper: mirror([
    '.........',
    '......kkk',
    '....kkJJJ',
    '...kJJGGG',
    '..kJGGHHH',
    '..kGGHkkk',
    '.kGGHkwkw',
    '.kGHHkkkk',
    '.kGHHHHHH',
    '..kHHHHHH',
    '...kkHHHH',
    '.....kkkT',
    '.kkk...kT',
    'kTGGk..kT',
    'kTTGGkkkT',
    '.kkTTTTTT',
    '...kkkkkk',
  ]),
  // Spore Bloomer: a swollen yellow pod, spotted, on a leafy base.
  bloomer: mirror([
    '.....kkkk',
    '...kkJJJJ',
    '..kJJyJJJ',
    '.kJyJJJoJ',
    '.kJJJoJJJ',
    'kJJoJJJJy',
    'kJJJJJyJJ',
    '.kJJJJJJJ',
    '.kOJJoJJJ',
    '..kOOJJJJ',
    '...kkOOOO',
    '......kkH',
    '..kkk..kH',
    '.kHGHk.kH',
    'kHGGHHkkH',
    '.kkHHHHHH',
    '...kkkkkk',
  ]),
  // Rootmind: a knotted, pulsing brain of roots with one glowing eye, on root legs.
  rootmind: mirror([
    '....kkkkk',
    '..kkMmMmM',
    '.kMmMMmMM',
    '.kmMMmMMm',
    'kMMmMMMmM',
    'kMmMMkkMM',
    'kMMmkyykM',
    '.kMMkyykM',
    '.kkMMkkMM',
    '..kBkkBBB',
    '.kBk.kBBk',
    'kBk..kBk.',
    'kBk.kBk..',
    '.kk.kBk..',
    '.....kk..',
  ]),
  // Root Heart: a red, veined bulb half-buried in roots.
  rootheart: mirror([
    '....kkkk',
    '..kkFFFF',
    '.kFrrFFF',
    '.kFrFFrF',
    'kFFFFrFF',
    'kFrFFFFr',
    'kFFrFFFF',
    '.kFFFrFF',
    '..kFFFFF',
    '.kBkkkkk',
    'kBBkBBkB',
    'kBkkBkBB',
    '.k..kk.k',
  ]),
  canopy: canopy(),
  heart: heart(),
  maya: maya(),
  // Listening Stone: a ring of pale stones around a soft blue light.
  stone: mirror([
    '.....kkk',
    '....kwwv',
    '...kwvvv',
    '..kwvcvv',
    '..kvvcvv',
    '..kwvvvv',
    '...kvvvv',
    '..kgkkkk',
    '.kgggk.k',
    'kggdgk.k',
    'kgdddkkd',
    '.kkkkkkk',
  ]),
  // ---------- Act 4: The Epicentre ----------
  // Reality Hound: a lean red beast, half there, with a glowing spine.
  hound: mirror([
    'k.........',
    'kXk.......',
    'kRXk.kkkkk',
    '.kRRkRRRRR',
    '.kRWRRRRRR',
    '..kRRRRRRy',
    '..kRRRRRyk',
    '...kRRRRRR',
    '.k.kXRRRRR',
    'kRkkXXXXXX',
    'kXXXXXXXXX',
    'kXXkXXXXXX',
    '.kXk.kXXXX',
    '.kXk.kXXkk',
    '.kkk.kkk..',
  ]),
  // Rift Weaver: a spindly many-armed shape pulling red threads.
  weaver: mirror([
    '.....kkkk',
    '....kNNNN',
    '....kNyNN',
    '.....kNNN',
    'k...kNNNN',
    'Rk.kNNRNN',
    '.RkNNNNRN',
    '..kNNNNNN',
    '.kRkNNNNN',
    'kR..kNNNN',
    'R...kNkNN',
    '...kNk.kN',
    '..kRk...k',
    '..R......',
  ]),
  // Null Maw: a squat black mouth ringed with teeth, hungry for the field.
  maw: mirror([
    '....kkkkkk',
    '..kkxxxxxx',
    '.kxxxNNNNN',
    'kxxNNkkkkk',
    'kxNkwkwkwk',
    'kxNkXXXXXX',
    'kxNkXRRRRR',
    'kxNkXXXXXX',
    'kxNkwkwkwk',
    '.kxNNkkkkk',
    '..kxxxNNNN',
    '..kkxkkxxk',
    '...kk..kk.',
  ]),
  // Turret: Sofia's little gun on a tripod.
  turret: mirror([
    '......k',
    '.....kd',
    '.....kd',
    '...kkkd',
    '..kgggg',
    '.kgwggg',
    '.kggggr',
    '.kddddd',
    '..kkkkk',
    '....kgd',
    '...kgkd',
    '..kg.kd',
    '.kg..kd',
    'kk...kk',
  ]),
  // Fallen Base: a rusted dome bunker with an antenna and lit windows.
  base: mirror([
    '..........k',
    '..........k',
    '.........kr',
    '..........k',
    '......kkkkk',
    '....kkgggww',
    '...kggggwww',
    '..kgggggggg',
    '..kgOgggggg',
    '.kggggvvggg',
    '.kggOgvvggO',
    '.kgggggggOg',
    'kdddddddddd',
    'kgOgggkkkkk',
    'kgggggkyyyy',
    'kggOggkyddy',
    'kdddddkyddy',
    'kkkkkkkkkkk',
  ]),
  // Amara's greenhouse: a glass dome full of plants.
  greenhouse: mirror([
    '.......kkkk',
    '.....kkcccc',
    '....kcccccv',
    '...kccGcccv',
    '..kcvGGHcvv',
    '..kcGHGHGcv',
    '.kccHGJGHGv',
    '.kcGGHGGHGG',
    '.kvGHJGHGHG',
    '.kcHGGHGGHG',
    'kgggggggggg',
    'kdddddddddd',
    'kkkkkkkkkkk',
  ]),
  // Gene Vault: a frosted armoured box with hazard stripes and a cold light.
  vault: mirror([
    '...kkkkkkkk',
    '..kIIIIIIII',
    '.kIwwIIIIII',
    '.kIwIIIcccc',
    '.kIIIIIcvvv',
    '.kIIIIIcvwv',
    '.kIIIIIcvvv',
    '.kIIIIIcccc',
    '.kddddddddd',
    '.kyykyykyyk',
    '.kkyykyykyy',
    '.kddddddddd',
    '.kkkkkkkkkk',
  ]),
  // Warden: a tall walker carrying a floating field ring above its head.
  warden: mirror([
    '....kkkkkkkk',
    '...kv.......',
    '....kkkkkkkk',
    '............',
    '........kkkk',
    '.......kaaaa',
    '......kaLLaa',
    '......kavvvv',
    '......kaaaaa',
    '.......kkkkk',
    '...kkk.kaaaa',
    '..kaLak.kaaa',
    '..kaaak.kaav',
    '..kAAk..kaaa',
    '...kdk..kAAA',
    '...kvk...kdd',
    '...kkk..kaak',
    '........kaAk',
    '........kdDk',
    '.......kaAk.',
    '.......kaAk.',
    '......kgggk.',
    '......kkkkk.',
  ]),
  // Harvester: a broad mining rig with twin drill arms and an ore hopper.
  harvester: mirror([
    '.......kkkkk',
    '......kyyyyy',
    '......kkkkkk',
    '.....kaaaaaa',
    '..kk.kaLaaaa',
    '.kook.kvvvvv',
    'kooook.aaaaa',
    'kOoOok.aaaaa',
    '.kOOkkkAAAAA',
    '..kOkkaOOOOO',
    '...kkaOoyoyo',
    '.....kAAAAAA',
    '....kkkkkkkk',
    '..kkdddddddd',
    '.kdgdgdgdgdg',
    '.kdddddddddd',
    '..kkkkkkkkkk',
  ]),
  // ---------- Act 3: The Fractured Lab ----------
  // Sentient Glitch: a cube of broken magenta pixels with drifting debris.
  glitch: mirror([
    '...kkkkk',
    '..kZZZZZ',
    '.kZwZZcZ',
    '.kZZZkkZ',
    'kZcZZkyk',
    'kZZZZkkZ',
    '.kZZcZZZ',
    '..kZZZZZ',
    '...kkkkk',
    '.Z...Z..',
    '..c..k..',
    '....Z...',
  ]),
  // Distorted Echo: a ghostly purple copy of a mech, trailing off below.
  echo: mirror([
    '....kkk',
    '...kPPP',
    '..kPpwp',
    '..kPppp',
    '..kPPPP',
    '.kPpPPP',
    'kPpPPPP',
    'kPpPPPP',
    '.kPPPPp',
    '..kPPPP',
    '..kPPPP',
    '.kPPkPP',
    '.kPk.kP',
    '..k...k',
  ]),
  // Phase Lurker: a hunched shadow with long claws and red eyes.
  lurker: mirror([
    '.........',
    '.....kkkk',
    '....kNNNN',
    '...kNnNNN',
    '...kNNeNN',
    '..kNNNNNN',
    '.kNnNNNNN',
    'kxkNNNNNN',
    'kxkNNnNNN',
    'kx.kNNNNN',
    'k..kNNkNN',
    '...kNk.kN',
    '..kNk..kN',
    '..kk...kk',
  ]),
  // Security Drone: a hovering steel disc with a red eye.
  drone: mirror([
    '.......k',
    '......kg',
    '...kkkkg',
    '..kIIIII',
    '.kIIwIII',
    'kIIIIkkk',
    'kdIIkree',
    'kddddkkk',
    '.kkddddd',
    '...kkkkk',
    '..k.k...',
    '.k...k..',
  ]),
  // Firewall Node: an orange shield emitter on a post.
  firewall: mirror([
    '...kkkk',
    '..koooo',
    '.kooyyy',
    '.koyyyy',
    '.koyyky',
    '.kooyyy',
    '..koooo',
    '...kkkk',
    '....kdg',
    '....kdg',
    '...kddg',
    '..kdddd',
    '.kddddd',
    '.kkkkkk',
  ]),
  // The Overseer: a wide console around one huge red eye.
  overseer: mirror([
    '..........kkkkkk',
    '........kkIIIIII',
    '......kkIIIIIIII',
    '.....kIIIkkkkkkk',
    '....kIIkkZZZZZZZ',
    '....kIkZZZZZZZZZ',
    '...kIkZZZZkkkkkk',
    '...kIkZZZkwwwwww',
    '...kIkZZkwwRRRRR',
    '...kIkZZkwRRkkkk',
    '...kIkZZkwRRkkkk',
    '...kIkZZkwwRRRRR',
    '...kIkZZZkwwwwww',
    '...kIkZZZZkkkkkk',
    '....kIkZZZZZZZZZ',
    '....kIIkkZZZZZZZ',
    '.....kIIIkkkkkkk',
    '..kk..kkIIIIIIII',
    '.kgdk...kkkkkkkk',
    '.kgdk......kdddd',
    'kggddk....kddddd',
    'kgdddk...kdddddd',
    'kkkkkk..kkkkkkkk',
  ]),
  // Lab Archive: a server rack of blinking drives.
  archive: mirror([
    '.kkkkkkkk',
    '.kddddddd',
    '.kdGdGdgg',
    '.kddddddd',
    '.kdvdvdgg',
    '.kddddddd',
    '.kdGdvdgg',
    '.kddddddd',
    '.kdvdGdgg',
    '.kddddddd',
    '.kkkkkkkk',
    '..kk.....',
  ]),
  // Lure: Rosa's flickering yellow hologram of a mech.
  lure: mirror([
    '...kkk',
    '..kyyy',
    '..kywy',
    '..kyyy',
    '.kkkkk',
    'ky.yyy',
    'k.yyyy',
    '..kyky',
    '..ky.y',
    '..ky.k',
    '.kdddd',
    '.kkkkk',
  ]),
  // Containment Core: a steel cylinder holding something magenta.
  core: mirror([
    '....kkkkk',
    '...kIIIII',
    '..kIggggg',
    '..kIkkkkk',
    '..kIkZZZZ',
    '..kIkZmZZ',
    '..kIkZZZm',
    '..kIkZZZZ',
    '..kIkmZZZ',
    '..kIkZZmZ',
    '..kIkZZZZ',
    '..kIkkkkk',
    '..kIggggg',
    '.kIIIIIII',
    'kdddddddd',
    'kdyydyydy',
    'kdddddddd',
    'kkkkkkkkk',
  ]),
  // Riftwalker: a hunched mech with a magenta visor and rift cracks in its armour.
  riftwalker: mirror([
    '.......kkkkk',
    '......kaaaaa',
    '.....kaZZZZZ',
    '.....kaaaaaa',
    '......kkkkkk',
    '..k..kaaLaaa',
    '.kZk.kaaaaaa',
    '.kZk.kaZaaZa',
    '..kkkkaaZaaa',
    '...kaaaaaZaa',
    '...kAAAAAAAA',
    '....kkkkkkkk',
    '.....kaAk...',
    '.....kaAk...',
    '....kaAk....',
    '....kZZk....',
    '....kkkk....',
  ]),
  // Infiltrator: a slim dark mech with a black visor and blade arms.
  infiltrator: mirror([
    '........kkkk',
    '.......kaaaa',
    '.......kxxxx',
    '.......kaaaa',
    '........kkkk',
    '.....kk.kaaa',
    '....kaak.kaa',
    '...kaAk..kaa',
    '..kwk....kAA',
    '.kwk.....kdd',
    'kwk.....kaak',
    '.k......kaAk',
    '........kaAk',
    '.......kaAk.',
    '.......kaAk.',
    '......kdddk.',
    '......kkkkk.',
  ]),
};
