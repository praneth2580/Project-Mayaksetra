// Pixel-art renderer for the mission board. The board is drawn at its native
// resolution and scaled by CSS with crisp, pixelated edges.
import { FIELD_RADIUS } from '../game/constants.js';
import { PEOPLE } from '../game/data/people.js';
import { afgOf, inField } from '../game/engine/core.js';
import { intentEffect } from '../game/engine/intents.js';
import { distance, neighbors, step } from '../game/hex.js';
import { digit, icon, sprite } from './sprites.js';

export const TW = 32; // tile width
export const TH = 24; // top-face height
export const ROW = 18; // vertical step between rows (taller rows keep units from overlapping)
export const SIDE = 8; // visible tile thickness
const U = 2; // size of one "overlay pixel" (lines, icons, numbers, pips)
const PAD = 8;
const PAD_TOP = 32;

const BG = '#0b0a14';

// Crystal Flats palette.
const TERRAIN_COLOURS = {
  ground: ['#a29ebd', '#8e8aa8', '#b4b0cc'],
  rough: ['#8a86a3', '#76728f', '#9894b0'],
  rock: ['#7c7894', '#68647e', '#8a86a0'],
  spire: ['#9c98b8', '#8a86a6', '#aeaacb'],
  chasm: ['#07060c', '#0d0b16', '#141022'],
  sludge: ['#5a3f7d', '#4a3368', '#7a58a6'],
  ore: ['#a29ebd', '#8e8aa8', '#b4b0cc'],
  beacon: ['#a29ebd', '#8e8aa8', '#b4b0cc'],
};
const SIDE_LEFT = '#4d4966';
const SIDE_RIGHT = '#3c3954';
const FOG = '#1b1338'; // fogged ground is tinted violet, never plain black

export function boardSize(s) {
  return {
    width: s.w * TW + TW / 2 + PAD * 2,
    height: (s.h - 1) * ROW + TH + SIDE + PAD_TOP + PAD,
  };
}

export function tileOrigin(col, row) {
  return { x: PAD + col * TW + (row & 1) * (TW / 2), y: PAD_TOP + row * ROW };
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

// A baked tile: top face plus two side faces. Fogged tiles are flat, dark and washed out,
// so the anchored field is the only bright, detailed part of the board.
function tileSprite(terrain, fog, seed) {
  const key = `${terrain}|${fog}|${seed % 4}`;
  if (tileCache.has(key)) return tileCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = TW;
  canvas.height = TH + SIDE;
  const ctx = canvas.getContext('2d');
  const [base, dark, light] = TERRAIN_COLOURS[terrain];

  const put = (x, y, colour) => {
    let c = colour;
    if (fog) c = mix(colour, FOG, 0.66);
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };

  for (let x = 0; x < TW; x++) {
    let bottom = -1;
    for (let y = 0; y < TH; y++) {
      if (!MASK[y][x]) continue;
      bottom = y;
      const n = hash(x + seed * 17, y + seed * 31);
      // Plain ground stays nearly flat; only terrain that matters gets texture.
      let c = n < 0.035 ? dark : n > 0.985 ? light : base;
      if (terrain === 'rough' && n > 0.55 && n < 0.75) c = '#5e5a76';
      if (terrain === 'sludge' && n > 0.8) c = '#a07ad0';
      if (terrain === 'ore' && n > 0.82) c = n > 0.94 ? '#ffe08a' : '#ff9f2a';
      if (terrain === 'chasm') c = y < 4 ? '#2a2540' : n > 0.96 ? '#2d1f4a' : base;
      if (terrain === 'beacon' && Math.abs(x + 0.5 - TW / 2) < 5 && Math.abs(y + 0.5 - TH / 2) < 3) c = '#ffd65c';
      put(x, y, c);
    }
    if (bottom < 0) continue;
    for (let d = 1; d <= SIDE; d++) {
      const side = terrain === 'chasm' ? '#05040a' : x < TW / 2 ? SIDE_LEFT : SIDE_RIGHT;
      put(x, bottom + d, d > SIDE - 2 ? shade(side, 0.7) : side);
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

function drawNumber(ctx, text, x, y, colour, bg = '#141221') {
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

function unitSprite(u) {
  if (u.side === 'clone') return sprite(u.kind, { accent: PEOPLE[u.person].accent });
  if (u.kind === 'hollowed') {
    const cls = u.person ? PEOPLE[u.person].classId : 'scout';
    return sprite(cls, { accent: u.person ? PEOPLE[u.person].accent : undefined, hollow: true });
  }
  return sprite(u.kind);
}

function drawUnit(ctx, s, u, view, tick) {
  const c = center(u);
  const img = unitSprite(u);
  const bob = u.side === 'enemy' && tick % 2 === 0 ? U : 0;
  const x = Math.round(c.x - img.width / 2);
  const y = Math.round(c.y + 6 - img.height) + bob;
  // A coloured base ring says whose side a unit is on: red enemy, green squad, gold objective.
  const ring = u.side === 'enemy' ? '#ff5a5a' : u.side === 'clone' ? '#6be3a4' : u.side === 'afg' ? '#7fd6ff' : u.objId ? '#ffd65c' : null;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  drawEllipse(ctx, c.x, c.y + 3, 11, 5, true);
  if (ring) {
    ctx.fillStyle = ring;
    drawEllipse(ctx, c.x, c.y + 3, 12, 6, false);
  }
  if (u.side === 'afg' && u.hp <= 0) ctx.globalAlpha = 0.45;
  ctx.drawImage(img, x, y);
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
function drawEllipse(ctx, cx, cy, rx, ry, fill) {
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
  const colour = u.side === 'clone' ? '#6be3a4' : u.side === 'enemy' ? '#ff5a5a' : u.side === 'afg' ? '#7fd6ff' : '#ffd65c';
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
  for (const e of s.units.filter((u) => u.side === 'enemy')) {
    for (const intent of e.intents ?? []) {
      const eff = intentEffect(s, e, intent);
      const targetTiles = intent.type === 'melee' || intent.type === 'crush' ? eff.tiles : eff.hits.map((h) => h.unit);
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
          ctx.fillStyle = 'rgba(176,160,255,0.22)';
          ctx.fillRect(x, y, len, 2);
          ctx.fillStyle = 'rgba(176,160,255,0.12)';
          ctx.fillRect(x + 4, y + 3, len - 5, 1);
        }
      }

      const idx = row * s.w + col;

      for (const d of s.deposits) {
        if (d.col !== col || d.row !== row) continue;
        ctx.globalAlpha = d.kind === 'remains' ? 1 : 0.8;
        ctx.drawImage(sprite('remains'), o.x + 8, o.y + 8);
        ctx.globalAlpha = 1;
      }
      if (tile.t === 'ore') {
        ctx.globalAlpha = fog ? 0.55 : 1;
        ctx.drawImage(sprite('ore'), o.x + 8, o.y + 4);
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = fog ? 0.55 : 1;
      if (tile.t === 'rock') ctx.drawImage(sprite('rock'), o.x + 2, o.y - 2);
      if (tile.t === 'spire') ctx.drawImage(sprite('spire'), o.x + 8, o.y - 10);
      ctx.globalAlpha = 1;
    }
    for (const u of s.units.filter((x) => x.row === row)) drawUnit(ctx, s, u, view, tick);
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
        pixelLine(ctx, o.x + CORNERS[a][0], o.y + CORNERS[a][1], o.x + CORNERS[b][0], o.y + CORNERS[b][1], '#6dffb0');
      });
    }
  }

  // Tiles you can pick are outlined, never filled: yellow for targets, white for the
  // selected mech and the chosen target.
  if (view.hover) outlineTile(ctx, view.hover, '#8f8ab0');
  for (const t of view.afgTargets ?? []) outlineTile(ctx, t, '#ffd65c');
  for (const t of view.skillTargets ?? []) outlineTile(ctx, t, '#ffd65c');
  if (view.selectedPos) outlineTile(ctx, view.selectedPos, '#ffffff');
  if (view.pending) outlineTile(ctx, view.pending, tick % 2 ? '#ffffff' : '#ffd65c');

  // Field boundary.
  const afg = afgOf(s);
  if (afg && fieldOn(afg)) {
    for (let row = 0; row < s.h; row++) {
      for (let col = 0; col < s.w; col++) {
        const p = { col, row };
        if (distance(afg, p) > FIELD_RADIUS) continue;
        const o = tileOrigin(col, row);
        neighbors(p).forEach((n) => {
          if (distance(afg, n) <= FIELD_RADIUS) return;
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
    const stable = inField(s, f) || s.units.some((u) => u.kind === 'pylon' && distance(u, f) <= 1);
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
    ctx.drawImage(img, Math.round(c.x - img.width / 2), Math.round(c.y - img.height + 2));
  }

  // Enemy attacks: a small chevron on the enemy's tile edge shows which way it will strike,
  // and corner brackets mark the tiles it will hit. The full path and the damage show for
  // the enemy you tap (or its victim), or for every enemy with Threats on.
  const attackRed = tick % 2 ? '#ff4545' : '#ff7272';
  for (const { e, eff, targetTiles, intent } of attacks) {
    drawChevron(ctx, e, intent.dir, '#ff4545');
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
      drawNumber(ctx, h.damage, c.x, c.y - 38, '#ff5a5a');
    }
  }

  // Health pips for enemies, objectives and the AFG, and only where they say something:
  // damaged units and whatever is in focus. Squad health lives in the left rail instead.
  for (const u of s.units) {
    if (u.side === 'clone') {
      if (u.shielded) drawIcon(ctx, 'shield', '#7fd6ff', center(u).x + 14, center(u).y + 8);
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
