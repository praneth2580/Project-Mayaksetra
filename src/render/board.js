// Pixel-art renderer for the mission board. The board is drawn at its native
// resolution and scaled by CSS with crisp, pixelated edges.
import { ENEMIES } from '../game/data/enemies.js';
import { PEOPLE } from '../game/data/people.js';
import { afgOf, fieldActive, inField, isRooted, isStabilised } from '../game/engine/core.js';
import { intentEffect } from '../game/engine/intents.js';
import { distance, neighbors, step } from '../game/hex.js';
import { getSettings } from '../settings.js';
import { digit, icon, sprite } from './sprites.js';
import { doorSprite, oreSparkle, oreSprite, podSprite, rockSprite, spireSprite, spireTips } from './terrainArt.js';

export const TW = 32; // tile width
export const TH = 24; // top-face height
export const ROW = 18; // vertical step between rows (taller rows keep units from overlapping)
export const SIDE = 8; // visible tile thickness
const U = 2; // size of one "overlay pixel" (lines, icons, numbers, pips)
const LIFT = 5; // how far hill tiles rise above the ground
const PAD = 8;
const PAD_TOP = 32;

export const BG = '#0b0a14';

// Board colours that carry meaning. The colourblind-friendly set swaps red/green
// for orange/blue (shapes still differ too: chevrons, brackets, rings).
const PALETTES = {
  standard: { enemy: '#ff5a5a', squad: '#6be3a4', objective: '#ffd65c', afg: '#7fd6ff', attack: '#ff4545', attackPulse: '#ff7272', move: '#6dffb0', target: '#ffd65c' },
  cb: { enemy: '#ff8c1a', squad: '#56b4e9', objective: '#f0e442', afg: '#ffffff', attack: '#ff8c1a', attackPulse: '#ffb366', move: '#e8e6f5', target: '#f0e442' },
};
const pal = () => PALETTES[getSettings().palette] ?? PALETTES.standard;

// One palette per biome (docs/09_ui_and_art.md): top-face colours [base, dark, light] per
// terrain, side faces, hills, boulders, the fog tint and the colour of drifting mist.
const BIOMES = {
  flats: {
    ground: ['#a29ebd', '#8e8aa8', '#b4b0cc'],
    rough: ['#a2939f', '#7d6f7b', '#c4b6c0'], // hills: a warmer, earthier stone
    rock: ['#7c7894', '#68647e', '#8a86a0'],
    spire: ['#9c98b8', '#8a86a6', '#aeaacb'],
    sludge: ['#5a3f7d', '#4a3368', '#7a58a6'],
    pool: ['#6b6688', '#3b2c55', '#4a3368', '#5a3f7d', '#8d6bbb'],
    sides: ['#4d4966', '#3c3954'],
    hill: ['#6e6070', '#584b5b', '#dccfd6'],
    stone: ['#c4bfdc', '#9893b5', '#6b6688', '#47425f'],
    fog: '#1b1338',
    mist: '176,160,255',
    lip: ['#8e8aa8', '#6b6688'],
  },
  overgrowth: {
    ground: ['#5f8a4c', '#4c733d', '#76a35e'],
    rough: ['#6f8a45', '#556d33', '#8fab5c'],
    rock: ['#5d6b5a', '#4b5749', '#6f7e6b'],
    spire: ['#5d6b5a', '#4b5749', '#6f7e6b'],
    sludge: ['#6b7a2a', '#55621f', '#8a9a38'],
    pool: ['#4c733d', '#3a4a18', '#55621f', '#6b7a2a', '#c8e04a'],
    sides: ['#3a5230', '#2c4024'],
    hill: ['#4a5e30', '#3a4a24', '#b8d48a'],
    stone: ['#a8c48a', '#6f8f5c', '#4d6644', '#2f4230'],
    fog: '#0f2418',
    mist: '170,240,170',
    lip: ['#4c733d', '#3a5230'],
  },
  lab: {
    ground: ['#8d929e', '#787d89', '#a3a8b4'],
    rough: ['#7d8290', '#676c79', '#9a9fab'],
    rock: ['#6c717e', '#5a5f6b', '#80859a'],
    spire: ['#6c717e', '#5a5f6b', '#80859a'],
    sludge: ['#7a3f7d', '#5e2f62', '#a058a6'],
    pool: ['#6c717e', '#4a2c55', '#5e2f62', '#7a3f7d', '#ff3cf0'],
    sides: ['#4a4f5c', '#3a3e49'],
    hill: ['#5a5f6b', '#484c57', '#c9ccd4'],
    stone: ['#c9ccd4', '#9a9fab', '#6c717e', '#454a56'],
    fog: '#1c1228',
    mist: '255,120,240',
    lip: ['#787d89', '#5a5f6b'],
  },
  epicentre: {
    ground: ['#5a3a40', '#4a2e34', '#704a50'],
    rough: ['#62403c', '#4e322f', '#7c5450'],
    rock: ['#4a2e34', '#3a2228', '#5e3a40'],
    spire: ['#4a2e34', '#3a2228', '#5e3a40'],
    sludge: ['#7a1f2a', '#5a1520', '#a02a38'],
    pool: ['#4a2e34', '#3a0f18', '#5a1520', '#7a1f2a', '#ff6a6a'],
    sides: ['#33181f', '#261218'],
    hill: ['#3e2226', '#2e181c', '#b07a7a'],
    stone: ['#b06a6a', '#7d4048', '#552a33', '#331a22'],
    fog: '#220a10',
    mist: '255,110,110',
    lip: ['#4a2e34', '#33181f'],
  },
  maya: {
    ground: ['#6a5a86', '#574a70', '#8270a0'],
    rough: ['#6e5a7a', '#584862', '#8a7498'],
    rock: ['#4e4266', '#3e3452', '#62547e'],
    spire: ['#7a8ac0', '#6474a8', '#9aaad8'],
    sludge: ['#5a3f7d', '#4a3368', '#7a58a6'],
    pool: ['#574a70', '#3b2c55', '#4a3368', '#5a3f7d', '#ffd65c'],
    sides: ['#3a2f52', '#2c2440'],
    hill: ['#4a3a5a', '#3a2c48', '#d8c0f0'],
    stone: ['#d0a8e0', '#9a70b0', '#6a4a82', '#3f2c55'],
    fog: '#1a0f2c',
    mist: '255,214,140',
    lip: ['#574a70', '#3a2f52'],
  },
};
let biome = BIOMES.flats;

// Room above the top row: enough for spires, and more when a big unit (a boss)
// stands close enough to the top for its sprite to reach past the board.
function topPad(s) {
  let need = 0;
  for (const u of s.units) {
    const def = ENEMIES[u.kind];
    if (!u.footprint && !def?.drawScale) continue; // ordinary units fit
    const big = def?.drawScale ?? 2;
    const top = u.row * ROW + TH / 2 + 6 + (def?.drawDy ?? 0) - unitSprite(u).height * big;
    need = Math.max(need, -top);
  }
  return Math.max(PAD_TOP, Math.ceil(need) + 4);
}

export function boardSize(s) {
  return {
    width: s.w * TW + TW / 2 + PAD * 2,
    height: (s.h - 1) * ROW + TH + SIDE + topPad(s) + PAD,
  };
}

// Which tiles are raised, and the room above the top row. Set from the state being drawn (or tapped).
let raised = () => false;
let padTop = PAD_TOP;
function useState(s) {
  biome = BIOMES[s.biome] ?? BIOMES.flats;
  raised = (col, row) => col >= 0 && row >= 0 && col < s.w && row < s.h && s.tiles[row * s.w + col].t === 'rough';
  padTop = topPad(s);
}

export function tileOrigin(col, row) {
  return { x: PAD + col * TW + (row & 1) * (TW / 2), y: padTop + row * ROW - (raised(col, row) ? LIFT : 0) };
}

// The centre of a tile in a given state (hills raise it). Used by the effects layer.
export function unitCenter(s, p) {
  useState(s);
  return center(p);
}

const center = (p) => {
  const o = tileOrigin(p.col, p.row);
  return { x: o.x + TW / 2, y: o.y + TH / 2 };
};

// Pixels of a (slightly inset) squashed pointy-top hex.
const MASK = (() => {
  const rows = [];
  const hw = TW / 2 - 0.6;
  const hh = TH / 2 - 0.5;
  for (let y = 0; y < TH; y++) {
    const row = [];
    for (let x = 0; x < TW; x++) {
      const dx = Math.abs(x + 0.5 - TW / 2);
      const dy = Math.abs(y + 0.5 - TH / 2);
      row.push(dx <= hw && dy <= hh - (hh / 2) * (dx / hw));
    }
    rows.push(row);
  }
  return rows;
})();

const hash = (x, y) => {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
};

const tileCache = new Map();

// Distance (in pixels) from a top-face pixel to the edge of the hex.
const EDGE_DIST = MASK.map((row, y) =>
  row.map((on, x) => {
    if (!on) return 0;
    for (let d = 1; d < 6; d++) {
      if (!MASK[y - d]?.[x] || !MASK[y + d]?.[x] || !MASK[y]?.[x - d] || !MASK[y]?.[x + d]) return d;
    }
    return 6;
  }),
);

// A baked tile: top face plus two side faces. Fogged tiles are dark and washed out, so the
// anchored field is the only bright, detailed part of the board. Hills are taller tiles.
function tileSprite(terrain, fog, seed) {
  const variant = seed % 3;
  const B = biome;
  const key = `${B.fog}|${terrain}|${fog}|${variant}`;
  if (tileCache.has(key)) return tileCache.get(key);
  const lift = terrain === 'rough' ? LIFT : 0;
  const canvas = document.createElement('canvas');
  canvas.width = TW;
  canvas.height = TH + SIDE + lift;
  const ctx = canvas.getContext('2d');
  const [base, dark, light] = B[terrain] ?? B.ground;
  const top = Array.from({ length: TH }, (_, y) => Array.from({ length: TW }, (_, x) => (MASK[y][x] ? base : null)));

  if (['ground', 'ore', 'beacon', 'vines', 'spore', 'door', 'conveyorE', 'conveyorW', 'rift'].includes(terrain)) {
    // Faint cracks and pebbles, different per variant.
    const cracks = [
      [[8, 9], [11, 10], [13, 12], [16, 12]],
      [[18, 7], [20, 9], [19, 12], [22, 14]],
      [[11, 15], [14, 14]],
    ][variant];
    for (let k = 0; k < cracks.length - 1; k++) {
      const [x0, y0] = cracks[k];
      const [x1, y1] = cracks[k + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let t = 0; t <= n; t++) {
        const x = Math.round(x0 + ((x1 - x0) * t) / n);
        const y = Math.round(y0 + ((y1 - y0) * t) / n);
        if (top[y]?.[x]) top[y][x] = dark;
      }
    }
    if (variant === 2) for (const [x, y] of [[20, 8], [21, 8], [9, 11]]) if (top[y]?.[x]) top[y][x] = light;
  }

  if (terrain === 'rough') {
    // Two or three rounded mounds, lit from the top left.
    const mounds = [
      [[10, 10, 6, 4], [21, 12, 7, 4.5], [14, 16, 5, 3]],
      [[12, 9, 7, 4], [20, 15, 6, 4]],
      [[9, 13, 6, 4], [19, 9, 6, 4], [21, 16, 5, 3]],
    ][variant];
    for (const [cx, cy, rx, ry] of mounds) {
      for (let y = 0; y < TH; y++) {
        for (let x = 0; x < TW; x++) {
          const d = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
          if (d <= 0 || !top[y][x]) continue;
          const lit = -((x - cx) / rx) * 0.5 - ((y - cy) / ry) * 0.8 + d * 0.5;
          top[y][x] = lit > 0.55 ? B.hill[2] : lit > 0.05 ? light : lit > -0.4 ? base : dark;
        }
      }
    }
  }

  if (terrain === 'sludge') {
    // A sunken pool: dark rim, purple liquid, a lighter band where it catches the light.
    for (let y = 0; y < TH; y++) {
      for (let x = 0; x < TW; x++) {
        if (!top[y][x]) continue;
        const d = EDGE_DIST[y][x];
        top[y][x] = d <= 1 ? B.pool[0] : d <= 2 ? B.pool[1] : y < TH / 2 - 2 ? B.pool[2] : B.pool[3];
        if (d > 3 && y === Math.round(TH / 2) && x > 9 && x < 19) top[y][x] = B.pool[4];
      }
    }
  }

  if (terrain === 'chasm') {
    // A hole: a ragged lip of ground, then a far wall fading into black.
    for (let y = 0; y < TH; y++) {
      for (let x = 0; x < TW; x++) {
        if (!top[y][x]) continue;
        const d = EDGE_DIST[y][x];
        const n = hash(x + seed * 5, y + seed * 11);
        if (d <= 1 || (d === 2 && n > 0.55)) top[y][x] = d <= 1 ? B.lip[0] : B.lip[1];
        else top[y][x] = y < TH * 0.35 ? '#2a2440' : y < TH * 0.55 ? '#14101f' : '#07060c';
      }
    }
  }

  if (terrain === 'beacon') {
    // A metal landing pad with lights at its corners.
    for (let y = 0; y < TH; y++) {
      for (let x = 0; x < TW; x++) {
        if (!top[y][x]) continue;
        const d = EDGE_DIST[y][x];
        if (d >= 4) top[y][x] = d === 4 ? '#4b5263' : '#9aa3b5';
      }
    }
    for (const [x, y] of [[16, 5], [9, 9], [23, 9], [9, 14], [23, 14], [16, 18]]) top[y][x] = '#ffd65c';
  }

  if (terrain === 'vines') {
    // Thick dark vines snaking across the tile, with a few leaves.
    const strands = [
      [[3, 12], [9, 9], [15, 13], [22, 9], [29, 12]],
      [[6, 16], [12, 12], [18, 15], [26, 11]],
      [[8, 6], [13, 10], [19, 7], [24, 12]],
    ];
    for (const strand of variant === 2 ? strands : strands.slice(0, 2 + (variant % 2))) {
      for (let k = 0; k < strand.length - 1; k++) {
        const [x0, y0] = strand[k];
        const [x1, y1] = strand[k + 1];
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let t = 0; t <= n; t++) {
          const x = Math.round(x0 + ((x1 - x0) * t) / n);
          const y = Math.round(y0 + ((y1 - y0) * t) / n);
          if (top[y]?.[x]) top[y][x] = '#1d3d22';
          if (top[y - 1]?.[x]) top[y - 1][x] = '#2f6b35';
        }
        if (top[y0 - 2]?.[x0]) top[y0 - 2][x0] = '#c8e04a';
      }
    }
  }

  if (terrain === 'conveyorE' || terrain === 'conveyorW') {
    // A metal belt with chevrons pointing the way it moves.
    for (let y = 0; y < TH; y++) {
      for (let x = 0; x < TW; x++) {
        if (!top[y][x] || EDGE_DIST[y][x] < 3) continue;
        top[y][x] = y % 4 === 0 ? '#454a56' : '#5a5f6b';
      }
    }
    const sign = terrain === 'conveyorE' ? 1 : -1;
    for (const cx of [11, 20]) {
      for (let d = 0; d < 4; d++) {
        for (const yy of [TH / 2 - d, TH / 2 + d]) {
          const x = cx + sign * (2 - d);
          if (top[yy]?.[x]) top[yy][x] = '#ffd65c';
        }
      }
    }
  }

  if (terrain === 'door') {
    // The door's track across the floor.
    for (let x = 4; x < TW - 4; x++) for (const y of [TH / 2 - 1, TH / 2]) if (top[y]?.[x]) top[y][x] = x % 3 ? '#454a56' : '#ffd65c';
  }

  if (terrain === 'rift') {
    // A raw red tear in the ground.
    const path = [[7, 8], [12, 12], [16, 10], [20, 14], [25, 12]];
    for (let k = 0; k < path.length - 1; k++) {
      const [x0, y0] = path[k];
      const [x1, y1] = path[k + 1];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let t = 0; t <= n; t++) {
        const x = Math.round(x0 + ((x1 - x0) * t) / n);
        const y = Math.round(y0 + ((y1 - y0) * t) / n);
        for (const [dx, dy, c] of [[0, 0, '#ff6a6a'], [0, -1, '#d0263a'], [0, 1, '#5a0f18']]) if (top[y + dy]?.[x + dx]) top[y + dy][x + dx] = c;
      }
    }
  }

  const put = (x, y, colour) => {
    ctx.fillStyle = fog ? mix(colour, B.fog, 0.66) : colour;
    ctx.fillRect(x, y, 1, 1);
  };
  for (let x = 0; x < TW; x++) {
    let bottom = -1;
    for (let y = 0; y < TH; y++) {
      if (!top[y][x]) continue;
      bottom = y;
      put(x, y, top[y][x]);
    }
    if (bottom < 0) continue;
    const sides = terrain === 'rough' ? B.hill : B.sides;
    for (let d = 1; d <= SIDE + lift; d++) {
      const side = terrain === 'chasm' ? '#05040a' : x < TW / 2 ? sides[0] : sides[1];
      put(x, bottom + d, d > SIDE + lift - 2 ? shade(side, 0.7) : side);
    }
  }
  tileCache.set(key, canvas);
  return canvas;
}

function mix(a, b, t) {
  const A = parseInt(a.slice(1), 16);
  const B = parseInt(b.slice(1), 16);
  const ch = (shift) => Math.round(((A >> shift) & 255) * (1 - t) + ((B >> shift) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// A chunky line of U-sized pixels (Bresenham on the overlay grid).
function pixelLine(ctx, x0, y0, x1, y1, colour, dashPhase = -1) {
  let x = Math.round(x0 / U);
  let y = Math.round(y0 / U);
  const xe = Math.round(x1 / U);
  const ye = Math.round(y1 / U);
  const dx = Math.abs(xe - x);
  const dy = -Math.abs(ye - y);
  const sx = x < xe ? 1 : -1;
  const sy = y < ye ? 1 : -1;
  let err = dx + dy;
  let i = 0;
  ctx.fillStyle = colour;
  for (;;) {
    if (dashPhase < 0 || (i + dashPhase) % 4 < 2) ctx.fillRect(x * U, y * U, U, U);
    if (x === xe && y === ye) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
    i++;
  }
}

function drawIcon(ctx, name, colour, cx, cy) {
  ctx.drawImage(icon(name, colour), Math.round(cx - 3.5 * U), Math.round(cy - 4 * U), 7 * U, 7 * U);
}

export function drawNumber(ctx, text, x, y, colour, bg = '#141221') {
  const chars = String(text).split('');
  const w = (chars.length * 4 + 1) * U;
  const left = Math.round(x - w / 2);
  ctx.fillStyle = bg;
  ctx.fillRect(left, Math.round(y), w, 7 * U);
  chars.forEach((ch, i) => ctx.drawImage(digit(ch, colour), left + (1 + i * 4) * U, Math.round(y) + U, 3 * U, 5 * U));
}

// Corners of the top face, clockwise from the top.
const CORNERS = {
  top: [TW / 2, 0],
  ur: [TW - 1, TH / 4],
  lr: [TW - 1, (TH * 3) / 4 - 1],
  bottom: [TW / 2, TH - 1],
  ll: [0, (TH * 3) / 4 - 1],
  ul: [0, TH / 4],
};
const EDGE_BY_DIR = [
  ['ur', 'lr'], // E
  ['lr', 'bottom'], // SE
  ['bottom', 'll'], // SW
  ['ll', 'ul'], // W
  ['ul', 'top'], // NW
  ['top', 'ur'], // NE
];

// The row a unit is drawn with: big units go with the lowest row they cover.
const drawRow = (u) => Math.max(u.row, ...(u.footprint ?? []).map((f) => f.row));

// Invisible enemies stay hidden in the fog until something reveals them.
export const hidden = (s, u) => u.side === 'enemy' && ENEMIES[u.kind]?.invisible && !u.revealed && !inField(s, u);

export function unitSprite(u) {
  if (u.side === 'clone') return sprite(u.kind, { accent: PEOPLE[u.person].accent });
  if (u.kind === 'hollowed') {
    const cls = u.person ? PEOPLE[u.person].classId : 'scout';
    return sprite(cls, { accent: u.person ? PEOPLE[u.person].accent : undefined, hollow: true });
  }
  return sprite(u.kind);
}

// A white silhouette of a sprite, for hit flashes.
const flashCache = new Map();
function flashOf(img) {
  if (flashCache.has(img)) return flashCache.get(img);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, img.width, img.height);
  flashCache.set(img, canvas);
  return canvas;
}

function drawUnit(ctx, s, u, view, tick) {
  const base = center(u);
  // view.anim (from the effects layer) can slide, flash or fade a unit.
  const off = view.anim?.offsets.get(u.uid);
  const c = off ? { x: base.x + off.dx, y: base.y + off.dy } : base;
  const img = unitSprite(u);
  // Units that fill several tiles are drawn bigger, across them.
  const def = ENEMIES[u.kind];
  const big = def?.drawScale ?? (u.footprint ? 2 : 1);
  const bob = u.side === 'enemy' && tick % 2 === 0 ? U : 0;
  const x = Math.round(c.x - (img.width * big) / 2);
  const y = Math.round(c.y + 6 + (def?.drawDy ?? 0) - img.height * big) + bob;
  const fade = view.anim?.alpha.get(u.uid);
  if (fade !== undefined) ctx.globalAlpha = fade;
  // A coloured base ring says whose side a unit is on: red enemy, green squad, gold objective.
  const P = pal();
  const ring = u.side === 'enemy' ? P.enemy : u.side === 'clone' ? P.squad : u.side === 'afg' ? P.afg : u.objId ? P.objective : null;
  const rx = u.footprint ? 40 : 11;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  drawEllipse(ctx, base.x, base.y + 3, rx, 5, true);
  if (ring) {
    ctx.fillStyle = ring;
    drawEllipse(ctx, base.x, base.y + 3, rx + 1, 6, false);
  }
  // A boss that has broken into a new phase burns with a pulsing red glow.
  if (def?.boss && u.phase) {
    ctx.globalAlpha = tick % 2 ? 0.35 : 0.2;
    ctx.fillStyle = '#ff3b3b';
    drawEllipse(ctx, base.x, base.y + 2, rx + 8, 11, true);
    ctx.globalAlpha = 1;
  }
  if ((u.side === 'afg' || u.side === 'clone') && u.hp <= 0) ctx.globalAlpha = 0.45; // a wrecked AFG, a Downed clone
  ctx.drawImage(view.anim?.flash.has(u.uid) ? flashOf(img) : img, x, y, img.width * big, img.height * big);
  ctx.globalAlpha = 1;
}

// A solid arrow from a toward b, with a dark border. It is inset at both ends so it
// sits between the two tiles instead of covering the units standing on them.
function drawArrow(ctx, a, b, colour) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 4) return;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const inset = Math.min(11, len * 0.3);
  const start = { x: a.x + ux * inset, y: a.y + uy * inset };
  const tip = { x: b.x - ux * inset, y: b.y - uy * inset };
  const HEAD = 5;
  const shaft = Math.max(0, Math.hypot(tip.x - start.x, tip.y - start.y) - HEAD + 1);
  const shape = (size, colourNow) => {
    const off = size / 2;
    const dot = (x, y) => ctx.fillRect(Math.round(x - off), Math.round(y - off), size, size);
    ctx.fillStyle = colourNow;
    for (let i = 0; i <= shaft; i++) dot(start.x + ux * i, start.y + uy * i);
    for (let i = 0; i <= HEAD; i++) {
      const half = i * 0.75;
      for (let w = -half; w <= half; w += 0.5) dot(tip.x - ux * i - uy * w, tip.y - uy * i + ux * w);
    }
  };
  shape(4, '#141221');
  shape(2, colour);
}

// Fills a triangle with whole pixels.
function fillTriangle(ctx, a, b, c) {
  const minY = Math.floor(Math.min(a.y, b.y, c.y));
  const maxY = Math.ceil(Math.max(a.y, b.y, c.y));
  const edge = (p, q, y) => (p.y === q.y ? null : (y - p.y) / (q.y - p.y));
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const t = edge(p, q, y + 0.5);
      if (t !== null && t >= 0 && t <= 1) xs.push(p.x + (q.x - p.x) * t);
    }
    if (xs.length < 2) continue;
    const x0 = Math.round(Math.min(...xs));
    const x1 = Math.round(Math.max(...xs));
    ctx.fillRect(x0, y, Math.max(1, x1 - x0), 1);
  }
}

// A small chevron on the edge of a unit's tile, pointing the way it will attack.
function drawChevron(ctx, unit, dir, colour) {
  const o = tileOrigin(unit.col, unit.row);
  const [ca, cb] = EDGE_BY_DIR[dir];
  const m = { x: o.x + (CORNERS[ca][0] + CORNERS[cb][0]) / 2, y: o.y + (CORNERS[ca][1] + CORNERS[cb][1]) / 2 };
  const from = center(unit);
  const to = center(step(unit, dir));
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const ux = (to.x - from.x) / len;
  const uy = (to.y - from.y) / len;
  const tri = (grow) => {
    const tip = { x: m.x + ux * (4 + grow), y: m.y + uy * (4 + grow) };
    const back = { x: m.x - ux * (3 + grow), y: m.y - uy * (3 + grow) };
    const w = 4.5 + grow;
    fillTriangle(ctx, tip, { x: back.x - uy * w, y: back.y + ux * w }, { x: back.x + uy * w, y: back.y - ux * w });
  };
  ctx.fillStyle = '#141221';
  tri(1.5);
  ctx.fillStyle = colour;
  tri(0);
}

// Corner brackets on a tile: marks where an attack will land without covering the tile.
function drawBrackets(ctx, p, colour) {
  const o = tileOrigin(p.col, p.row);
  const order = ['top', 'ur', 'lr', 'bottom', 'll', 'ul'];
  const pts = order.map((k) => ({ x: o.x + CORNERS[k][0], y: o.y + CORNERS[k][1] }));
  pts.forEach((c, i) => {
    for (const n of [pts[(i + 5) % 6], pts[(i + 1) % 6]]) {
      const end = { x: c.x + (n.x - c.x) * 0.32, y: c.y + (n.y - c.y) * 0.32 };
      pixelLine(ctx, c.x, c.y, end.x, end.y, colour);
    }
  });
}

function outlineTile(ctx, p, colour) {
  const o = tileOrigin(p.col, p.row);
  for (const [a, b] of EDGE_BY_DIR) pixelLine(ctx, o.x + CORNERS[a][0], o.y + CORNERS[a][1], o.x + CORNERS[b][0], o.y + CORNERS[b][1], colour);
}

// A pixel ellipse: filled, or a 1-pixel outline.
export function drawEllipse(ctx, cx, cy, rx, ry, fill) {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry + 0.5)));
    const y = Math.round(cy + dy);
    if (fill) {
      ctx.fillRect(Math.round(cx - half), y, half * 2, 1);
    } else {
      const inner = Math.abs(dy) === ry ? 0 : Math.round(rx * Math.sqrt(1 - ((Math.abs(dy) + 1) * (Math.abs(dy) + 1)) / (ry * ry + 0.5))) || 0;
      const w = Math.max(1, half - inner);
      ctx.fillRect(Math.round(cx - half), y, Math.abs(dy) === ry ? half * 2 : w, 1);
      if (Math.abs(dy) !== ry) ctx.fillRect(Math.round(cx + half - w), y, w, 1);
    }
  }
}

function drawPips(ctx, u) {
  if (u.kind === 'pylon') return;
  const c = center(u);
  const n = u.maxHp;
  const w = (n * 3 + 1) * U;
  const x0 = Math.round(c.x - w / 2);
  const y0 = Math.round(c.y + 10);
  ctx.fillStyle = '#141221';
  ctx.fillRect(x0, y0, w, 4 * U);
  const P = pal();
  const colour = u.side === 'clone' ? P.squad : u.side === 'enemy' ? P.enemy : u.side === 'afg' ? P.afg : P.objective;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i < u.hp ? colour : '#3a3550';
    ctx.fillRect(x0 + (1 + i * 3) * U, y0 + U, 2 * U, 2 * U);
  }
  if (u.side === 'clone' && u.corruption > 0) {
    for (let i = 0; i < u.corruption; i++) {
      ctx.fillStyle = '#b06cff';
      ctx.fillRect(x0 + (1 + i * 3) * U, y0 + 4 * U, 2 * U, U);
    }
  }
  if (u.shielded) drawIcon(ctx, 'shield', '#7fd6ff', c.x + w / 2 + 8, y0);
}

// Draws the whole board. `view` carries UI state: selection, targets, preview, hover.
export function drawBoard(ctx, s, view, tick) {
  useState(s);
  const { width, height } = boardSize(s);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);

  const fieldOn = (p) => inField(s, p);
  const at = (a, b) => a && b && a.col === b.col && a.row === b.row;
  // Units worth a closer look: selected, tapped or hovered.
  const focused = (u) => at(u, view.selectedPos) || at(u, view.inspect) || at(u, view.hover);

  // Work out every enemy attack once: where it lands is drawn under the units.
  const attacks = [];
  for (const e of s.units.filter((u) => u.side === 'enemy' && !hidden(s, u))) {
    for (const intent of e.intents ?? []) {
      const eff = intentEffect(s, e, intent);
      // Area attacks mark their centre and whoever they will catch, not every tile.
      const targetTiles = intent.type === 'melee' || intent.type === 'crush' ? eff.tiles : eff.area ? [eff.tiles[0], ...eff.hits.map((h) => h.unit)] : eff.hits.map((h) => h.unit);
      attacks.push({ e, eff, targetTiles, intent });
    }
  }

  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const p = { col, row };
      const o = tileOrigin(col, row);
      const tile = s.tiles[row * s.w + col];
      const fog = fieldOn(p) ? 0 : 1;
      const glitch = fog && hash(col + tick, row * 7) > 0.985 ? U : 0;
      ctx.drawImage(tileSprite(tile.t, fog, col * 7 + row * 3), o.x + glitch, o.y);

      // Mist: pale streaks drift slowly across fogged ground.
      if (fog) {
        const h = hash(col * 13 + 5, row * 29 + 3);
        if (h < 0.7) {
          const len = 8 + Math.floor(h * 12);
          const x = o.x + 2 + ((tick * 2 + Math.floor(h * 97)) % (TW - len - 4));
          const y = o.y + 7 + (Math.floor(h * 53) % 8);
          ctx.fillStyle = `rgba(${biome.mist},0.22)`;
          ctx.fillRect(x, y, len, 2);
          ctx.fillStyle = `rgba(${biome.mist},0.12)`;
          ctx.fillRect(x + 4, y + 3, len - 5, 1);
        }
      }

      const idx = row * s.w + col;

      const c = center(p);
      const v = (col * 7 + row * 3) % 3;
      const place = (img, dx = 0, dy = 6) => ctx.drawImage(img, Math.round(c.x - img.width / 2 + dx), Math.round(c.y + dy - img.height));
      // Terrain objects keep their shape in the fog, dimmed.
      ctx.globalAlpha = fog ? 0.6 : 1;
      if (tile.mined && tile.t === 'ground') {
        // A mined-out vein: a cracked pit with the last specks of ore.
        ctx.fillStyle = '#4d4866';
        drawEllipse(ctx, c.x, c.y, 6, 3, true);
        ctx.fillStyle = '#ff9f2a';
        ctx.fillRect(Math.round(c.x) - 3, Math.round(c.y), 1, 1);
        ctx.fillRect(Math.round(c.x) + 2, Math.round(c.y) - 1, 1, 1);
      }
      if (tile.t === 'sludge' && !fog) {
        // Slow bubbles rise and pop.
        for (let k = 0; k < 2; k++) {
          const h = hash(col * 31 + k * 7, row * 17 + k);
          if ((tick + Math.floor(h * 8)) % 4 > 1) continue;
          const bx = Math.round(c.x - 7 + h * 14);
          const by = Math.round(c.y - 2 + ((h * 37) % 5));
          ctx.fillStyle = '#c9a0f0';
          ctx.fillRect(bx, by, 2, 1);
          ctx.fillRect(bx - 1, by + 1, 1, 1);
          ctx.fillRect(bx + 2, by + 1, 1, 1);
          ctx.fillRect(bx, by + 2, 2, 1);
        }
      }
      if (tile.t === 'beacon') {
        // A soft column of light above the pad.
        ctx.fillStyle = tick % 2 ? 'rgba(255,214,92,0.16)' : 'rgba(255,214,92,0.24)';
        ctx.fillRect(Math.round(c.x) - 3, Math.round(c.y) - 44, 6, 44);
        ctx.fillStyle = 'rgba(255,243,184,0.35)';
        ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 44, 2, 44);
      }
      if (tile.t === 'ore') {
        const img = oreSprite(tile.ore);
        place(img, 0, 5);
        const sp = oreSparkle(tile.ore);
        if (!fog && (tick + col + row) % 3 === 0) {
          const sx = Math.round(c.x - img.width / 2 + sp.x);
          const sy = Math.round(c.y + 5 - img.height + sp.y) - 1;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, sy - 1, 1, 3);
          ctx.fillRect(sx - 1, sy, 3, 1);
        }
      }
      if (tile.t === 'rock') place(rockSprite(v, biome.stone));
      if (tile.t === 'spore') place(podSprite(v), 0, 5);
      if (tile.t === 'door') place(doorSprite(tile.closed), 0, 4);
      if (tile.t === 'rift' && !fog && (tick + col + row) % 2) {
        ctx.fillStyle = 'rgba(255,90,90,0.35)';
        ctx.fillRect(Math.round(c.x) - 8, Math.round(c.y) - 3, 16, 5);
      }
      if (tile.t === 'spire') {
        const img = spireSprite(v);
        place(img);
        if (!fog && (tick + col * 2 + row) % 5 === 0) {
          const tipList = spireTips(v);
          const tip = tipList[(tick + col) % tipList.length];
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(c.x - img.width / 2 + tip.x), Math.round(c.y + 6 - img.height + tip.y), 1, 2);
        }
      }
      ctx.globalAlpha = 1;
      for (const d of s.deposits) {
        if (d.col !== col || d.row !== row) continue;
        if (d.kind === 'remains') place(sprite('remains'), 0, 4);
        else place(sprite('wreck', { accent: PEOPLE[d.person]?.accent }), 0, 5);
      }
      for (const t of s.traps ?? []) {
        if (t.col !== col || t.row !== row) continue;
        // A snare mine: a small disc with a blinking light.
        ctx.fillStyle = '#141221';
        drawEllipse(ctx, c.x, c.y + 1, 5, 2, true);
        ctx.fillStyle = '#9aa3b5';
        drawEllipse(ctx, c.x, c.y, 4, 2, true);
        ctx.fillStyle = tick % 2 ? '#ff4fa8' : '#5a4a6e';
        ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 2, 2);
      }
    }
    // Big units are drawn with the lowest row they cover, so tiles in front don't hide them.
    for (const u of s.units.filter((x) => drawRow(x) === row && !hidden(s, x))) drawUnit(ctx, s, u, view, tick);
  }

  // Outline around everywhere the selected mech can reach.
  if (view.moveTargets?.size) {
    const reach = (p) => p.col >= 0 && p.row >= 0 && p.col < s.w && p.row < s.h && (view.moveTargets.has(p.row * s.w + p.col) || at(p, view.selectedPos));
    for (const idx of view.moveTargets.keys()) {
      const p = { col: idx % s.w, row: Math.floor(idx / s.w) };
      const o = tileOrigin(p.col, p.row);
      neighbors(p).forEach((n) => {
        if (reach(n)) return;
        const [a, b] = EDGE_BY_DIR[n.dir];
        pixelLine(ctx, o.x + CORNERS[a][0], o.y + CORNERS[a][1], o.x + CORNERS[b][0], o.y + CORNERS[b][1], pal().move);
      });
    }
  }

  // Tiles you can pick are outlined, never filled: yellow for targets, white for the
  // selected mech and the chosen target.
  if (view.hover) outlineTile(ctx, view.hover, '#8f8ab0');
  for (const t of view.afgTargets ?? []) outlineTile(ctx, t, pal().target);
  for (const t of view.skillTargets ?? []) outlineTile(ctx, t, pal().target);
  if (view.selectedPos) outlineTile(ctx, view.selectedPos, '#ffffff');
  if (view.pending) outlineTile(ctx, view.pending, tick % 2 ? '#ffffff' : pal().target);
  if (view.coachTile) outlineTile(ctx, view.coachTile, tick % 2 ? '#ffffff' : '#ffd65c'); // training: tap here

  // Field boundary.
  const afg = afgOf(s);
  if (afg && fieldActive(s)) {
    for (let row = 0; row < s.h; row++) {
      for (let col = 0; col < s.w; col++) {
        const p = { col, row };
        if (!fieldOn(p)) continue;
        const o = tileOrigin(col, row);
        neighbors(p).forEach((n) => {
          if (fieldOn(n)) return;
          const [a, b] = EDGE_BY_DIR[n.dir];
          pixelLine(ctx, o.x + CORNERS[a][0], o.y + CORNERS[a][1], o.x + CORNERS[b][0], o.y + CORNERS[b][1], '#7fd6ff', tick % 4);
        });
      }
    }
  }

  // Forecast shifts, spawn markers, bombs.
  const SHIFT_COLOURS = { collapse: '#ff7b54', upheaval: '#c9a36b', corrode: '#c77dff', warp: '#5cc8f0', mend: '#6be3a4' };
  for (const f of s.forecasts) {
    const c = center(f);
    const stable = isStabilised(s, f);
    ctx.globalAlpha = stable ? 0.35 : 1;
    drawIcon(ctx, f.type, SHIFT_COLOURS[f.type], c.x, c.y);
    if (f.type === 'warp' && f.link) {
      const l = center(f.link);
      drawIcon(ctx, 'warp', SHIFT_COLOURS.warp, l.x, l.y);
      pixelLine(ctx, c.x, c.y, l.x, l.y, 'rgba(92,200,240,0.5)', tick % 4);
    }
    if (f.type === 'upheaval') {
      const t = center(step(f, f.dir));
      pixelLine(ctx, c.x, c.y + 4, (c.x + t.x) / 2, (c.y + t.y) / 2 + 4, SHIFT_COLOURS.upheaval);
    }
    ctx.globalAlpha = 1;
  }
  for (const m of s.spawnMarkers) {
    const c = center(m);
    ctx.globalAlpha = inField(s, m) ? 0.35 : tick % 2 ? 1 : 0.7;
    drawIcon(ctx, 'spawn', '#ff4fa8', c.x, c.y);
    ctx.globalAlpha = 1;
  }
  for (const b of s.bombs) {
    const c = center(b);
    const img = sprite('bomb');
    const bx = Math.round(c.x - img.width / 2);
    const by = Math.round(c.y - img.height + 2);
    ctx.drawImage(img, bx, by);
    if (tick % 2) {
      ctx.fillStyle = '#4b5263';
      ctx.fillRect(bx + 4, by + 5, 2, 1);
    }
  }

  // Scramble zones: pushes inside them go the other way.
  for (const z of s.scrambles ?? []) {
    for (const p of [z, ...neighbors(z)]) if (p.col >= 0 && p.row >= 0 && p.col < s.w && p.row < s.h) outlineTile(ctx, p, tick % 2 ? '#ff3cf0' : '#a8336f');
    const c = center(z);
    drawIcon(ctx, 'warp', '#ff3cf0', c.x, c.y - 4);
  }
  // Deep Forecast: next turn's shifts and spawns, faded.
  if (s.deepForecast) {
    ctx.globalAlpha = 0.45;
    for (const f of s.script.shifts[s.turn + 1] ?? []) {
      const c = center(f);
      drawIcon(ctx, f.type, SHIFT_COLOURS[f.type], c.x, c.y);
    }
    for (const m of s.script.spawns[s.turn + 1] ?? []) {
      const c = center(m);
      drawIcon(ctx, 'spawn', '#ff4fa8', c.x, c.y);
    }
    ctx.globalAlpha = 1;
  }

  // Enemy attacks: a small chevron on the enemy's tile edge shows which way it will strike,
  // and corner brackets mark the tiles it will hit. The full path and the damage show for
  // the enemy you tap (or its victim), or for every enemy with Threats on.
  const attackRed = tick % 2 ? pal().attack : pal().attackPulse;
  for (const { e, eff, targetTiles, intent } of attacks) {
    // Lobbed attacks have no direction: an arc from the enemy to the landing tile instead.
    if (intent.dir !== undefined) drawChevron(ctx, intent.from ?? (intent.type === 'drag' ? step(e, intent.dir) : e), intent.dir, pal().attack);
    else if (intent.at) {
      const a = center(e);
      const b = center(intent.at);
      const mid = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 18 };
      for (let k = 0; k < 8; k++) {
        const t0 = k / 8;
        const t1 = (k + 1) / 8;
        const q = (t) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mid.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * mid.y + t * t * b.y });
        if (k % 2 === tick % 2) pixelLine(ctx, q(t0).x, q(t0).y - 10, q(t1).x, q(t1).y - 10, pal().attack);
      }
    }
    for (const t of targetTiles) drawBrackets(ctx, t, attackRed);
    if (eff.fizzle) {
      const c = center(eff.fizzle);
      drawIcon(ctx, 'fizzle', '#7fd6ff', c.x, c.y);
    }
    const detail = view.showThreats || at(e, view.inspect) || at(e, view.hover) || eff.hits.some((h) => focused(h.unit)) || targetTiles.some((t) => at(t, view.inspect) || at(t, view.hover));
    if (!detail) continue;
    let last = center(e);
    for (const t of eff.tiles) {
      const c = center(t);
      pixelLine(ctx, last.x, last.y, c.x, c.y, 'rgba(255,90,90,0.9)', tick % 4);
      last = c;
    }
    for (const h of eff.hits) {
      const c = center(h.unit);
      if (h.damage) drawNumber(ctx, h.damage, c.x, c.y - 38, '#ff5a5a');
      else if (h.poison) drawIcon(ctx, 'poison', '#c8e04a', c.x, c.y - 38);
    }
  }

  // Health pips for enemies, objectives and the AFG, and only where they say something:
  // damaged units and whatever is in focus. Squad health lives in the left rail instead.
  for (const u of s.units) {
    if (hidden(s, u)) continue;
    // Small status marks beside the unit: Rooted (vines) and Poisoned (a drop).
    const cu = center(u);
    if (isRooted(s, u)) drawIcon(ctx, 'root', '#8fe36a', cu.x - 14, cu.y + 8);
    if (u.poison > 0) drawIcon(ctx, 'poison', '#c8e04a', cu.x - 14, cu.y - 2);
    if (u.marked) drawIcon(ctx, 'mark', '#ffd65c', cu.x + 14, cu.y - 2);
    if ((u.jammedUntil ?? 0) >= s.turn) drawIcon(ctx, 'jam', '#ff3cf0', cu.x - 14, cu.y - 12);
    if (u.side === 'clone' && u.hp <= 0) drawIcon(ctx, 'skull', '#ff5a5a', cu.x, cu.y - 30);
    if (u.side === 'clone') {
      if (u.shielded) drawIcon(ctx, 'shield', '#7fd6ff', cu.x + 14, cu.y + 8);
      continue;
    }
    if (u.hp < u.maxHp || focused(u)) drawPips(ctx, u);
  }

  // Action preview: arrows, damage, deaths.
  if (view.preview) {
    for (const ch of view.preview.changes) {
      if (ch.moved) {
        const a = center(ch.from);
        const b = center(ch.to);
        drawArrow(ctx, a, b, '#ffffff');
      }
      if (ch.damage) {
        const c = center(ch.at);
        drawNumber(ctx, `-${ch.damage}`, c.x, c.y - 52, '#ffd65c');
      }
      if (ch.heal) {
        const c = center(ch.at);
        drawNumber(ctx, `+${ch.heal}`, c.x, c.y - 52, '#6be3a4');
      }
      if (ch.died || ch.dies) {
        const c = center(ch.died ? ch.from : ch.at);
        drawIcon(ctx, 'skull', '#ffffff', c.x, c.y - 14);
      }
    }
  }
}

// Which tile is under a point in board pixels (front rows first).
export function tileAtPixel(s, px, py) {
  useState(s);
  for (let row = s.h - 1; row >= 0; row--) {
    for (let col = 0; col < s.w; col++) {
      const o = tileOrigin(col, row);
      const x = Math.floor(px - o.x);
      const y = Math.floor(py - o.y);
      if (x >= 0 && y >= 0 && x < TW && y < TH && MASK[y][x]) return { col, row };
    }
  }
  // Tapping a tall sprite above its tile: pick the nearest tile centre.
  let best = null;
  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const c = center({ col, row });
      const d = Math.hypot(c.x - px, c.y - 8 - py);
      if (d < 20 && (!best || d < best.d)) best = { col, row, d };
    }
  }
  return best ? { col: best.col, row: best.row } : null;
}
