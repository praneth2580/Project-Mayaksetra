// Pixel-art renderer for the mission board. The board is drawn at its native
// low resolution and scaled up by CSS with crisp, pixelated edges.
import { FIELD_RADIUS } from '../game/constants.js';
import { PEOPLE } from '../game/data/people.js';
import { afgOf, inField } from '../game/engine/core.js';
import { intentEffect } from '../game/engine/intents.js';
import { distance, neighbors, step } from '../game/hex.js';
import { digit, icon, sprite } from './sprites.js';

export const TW = 16; // tile width
export const TH = 10; // top-face height
export const ROW = 8; // vertical step between rows
export const SIDE = 4; // visible tile thickness
const PAD = 4;
const PAD_TOP = 20;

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
const FOG = '#151226';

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
  const hw = 7.6;
  const hh = 4.7;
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

// A baked tile: top face plus two side faces. fog: 0 none, 1/2 dither phases.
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
    if (fog) c = (x + y + fog) % 2 === 0 ? FOG : shade(colour, 0.45);
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };

  for (let x = 0; x < TW; x++) {
    let bottom = -1;
    for (let y = 0; y < TH; y++) {
      if (!MASK[y][x]) continue;
      bottom = y;
      const n = hash(x + seed * 17, y + seed * 31);
      let c = n < 0.18 ? dark : n > 0.9 ? light : base;
      if (terrain === 'rough' && n > 0.55 && n < 0.75) c = '#5e5a76';
      if (terrain === 'sludge' && n > 0.8) c = '#a07ad0';
      if (terrain === 'ore' && n > 0.78) c = n > 0.92 ? '#ffe08a' : '#ff9f2a';
      if (terrain === 'chasm') c = y < 2 ? '#2a2540' : n > 0.95 ? '#2d1f4a' : base;
      if (terrain === 'beacon' && Math.abs(x - 7.5) < 2 && Math.abs(y - 4.5) < 2) c = '#ffd65c';
      put(x, y, c);
    }
    if (bottom < 0) continue;
    for (let d = 1; d <= SIDE; d++) {
      const side = terrain === 'chasm' ? '#05040a' : x < TW / 2 ? SIDE_LEFT : SIDE_RIGHT;
      put(x, bottom + d, d === SIDE ? shade(side, 0.7) : side);
    }
  }
  tileCache.set(key, canvas);
  return canvas;
}

const maskCache = new Map();
function maskSprite(colour) {
  if (maskCache.has(colour)) return maskCache.get(colour);
  const canvas = document.createElement('canvas');
  canvas.width = TW;
  canvas.height = TH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = colour;
  MASK.forEach((row, y) => row.forEach((on, x) => on && ctx.fillRect(x, y, 1, 1)));
  maskCache.set(colour, canvas);
  return canvas;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const g = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

// Integer-pixel line (Bresenham).
function pixelLine(ctx, x0, y0, x1, y1, colour, dashPhase = -1) {
  let x = Math.round(x0);
  let y = Math.round(y0);
  const xe = Math.round(x1);
  const ye = Math.round(y1);
  const dx = Math.abs(xe - x);
  const dy = -Math.abs(ye - y);
  const sx = x < xe ? 1 : -1;
  const sy = y < ye ? 1 : -1;
  let err = dx + dy;
  let i = 0;
  ctx.fillStyle = colour;
  for (;;) {
    if (dashPhase < 0 || (i + dashPhase) % 4 < 2) ctx.fillRect(x, y, 1, 1);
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

function drawNumber(ctx, text, x, y, colour, bg = '#141221') {
  const chars = String(text).split('');
  const w = chars.length * 4 + 1;
  ctx.fillStyle = bg;
  ctx.fillRect(Math.round(x - w / 2), Math.round(y), w, 7);
  chars.forEach((ch, i) => ctx.drawImage(digit(ch, colour), Math.round(x - w / 2) + 1 + i * 4, Math.round(y) + 1));
}

// Corners of the top face (inside the 16x10 tile), clockwise from the top.
const CORNERS = { top: [8, 0], ur: [15, 2], lr: [15, 7], bottom: [8, 9], ll: [0, 7], ul: [0, 2] };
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
  const bob = u.side === 'enemy' && tick % 2 === 0 ? 1 : 0;
  const x = Math.round(c.x - img.width / 2);
  const y = Math.round(c.y + 3 - img.height) + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(Math.round(c.x - img.width / 2) + 1, Math.round(c.y + 2), img.width - 2, 2);
  if (u.side === 'afg' && u.hp <= 0) ctx.globalAlpha = 0.45;
  if (view.done?.has(u.uid)) ctx.globalAlpha = 0.6;
  ctx.drawImage(img, x, y);
  ctx.globalAlpha = 1;
}

function drawPips(ctx, u) {
  if (u.kind === 'pylon') return;
  const c = center(u);
  const n = u.maxHp;
  const w = n * 3 + 1;
  const x0 = Math.round(c.x - w / 2);
  const y0 = Math.round(c.y + 5);
  ctx.fillStyle = '#141221';
  ctx.fillRect(x0, y0, w, 4);
  const colour = u.side === 'clone' ? '#6be3a4' : u.side === 'enemy' ? '#ff5a5a' : u.side === 'afg' ? '#7fd6ff' : '#ffd65c';
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i < u.hp ? colour : '#3a3550';
    ctx.fillRect(x0 + 1 + i * 3, y0 + 1, 2, 2);
  }
  if (u.side === 'clone' && u.corruption > 0) {
    for (let i = 0; i < u.corruption; i++) {
      ctx.fillStyle = '#b06cff';
      ctx.fillRect(x0 + 1 + i * 3, y0 + 4, 2, 1);
    }
  }
  if (u.shielded) ctx.drawImage(icon('shield', '#7fd6ff'), Math.round(c.x + w / 2), y0 - 3);
}

// Draws the whole board. `view` carries UI state: selection, targets, preview, hover.
export function drawBoard(ctx, s, view, tick) {
  const { width, height } = boardSize(s);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);

  const fieldOn = (p) => inField(s, p);
  const fogPhase = 1 + (tick % 2);

  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const p = { col, row };
      const o = tileOrigin(col, row);
      const tile = s.tiles[row * s.w + col];
      const fog = fieldOn(p) ? 0 : fogPhase;
      const glitch = fog && hash(col + tick, row * 7) > 0.97 ? 1 : 0;
      ctx.drawImage(tileSprite(tile.t, fog, col * 7 + row * 3), o.x + glitch, o.y);

      const idx = row * s.w + col;
      if (view.moveTargets?.has(idx)) ctx.drawImage(maskSprite('rgba(127,214,255,0.35)'), o.x, o.y);
      if (view.afgTargets?.some((t) => t.col === col && t.row === row)) ctx.drawImage(maskSprite('rgba(127,214,255,0.5)'), o.x, o.y);
      if (view.skillTargets?.some((t) => t.col === col && t.row === row)) ctx.drawImage(maskSprite(tick % 2 ? 'rgba(255,214,92,0.45)' : 'rgba(255,214,92,0.3)'), o.x, o.y);
      if (view.selectedPos && view.selectedPos.col === col && view.selectedPos.row === row) ctx.drawImage(maskSprite('rgba(255,255,255,0.35)'), o.x, o.y);
      if (view.hover && view.hover.col === col && view.hover.row === row) ctx.drawImage(maskSprite('rgba(255,255,255,0.18)'), o.x, o.y);

      for (const d of s.deposits) {
        if (d.col !== col || d.row !== row) continue;
        const img = sprite('remains');
        ctx.globalAlpha = d.kind === 'remains' ? 1 : 0.8;
        ctx.drawImage(img, o.x + 4, o.y + 4);
        ctx.globalAlpha = 1;
      }
      if (tile.t === 'ore') {
        ctx.globalAlpha = fog ? 0.55 : 1;
        ctx.drawImage(sprite('ore'), o.x + 4, o.y + 1);
        ctx.globalAlpha = 1;
      }
      if (tile.t === 'rock') ctx.drawImage(sprite('rock'), o.x + 1, o.y - 2);
      if (tile.t === 'spire') ctx.drawImage(sprite('spire'), o.x + 4, o.y - 6);
    }
    for (const u of s.units.filter((x) => x.row === row)) drawUnit(ctx, s, u, view, tick);
  }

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
    ctx.drawImage(icon(f.type, SHIFT_COLOURS[f.type]), Math.round(c.x - 3), Math.round(c.y - 4));
    if (f.type === 'warp' && f.link) {
      const l = center(f.link);
      ctx.drawImage(icon('warp', SHIFT_COLOURS.warp), Math.round(l.x - 3), Math.round(l.y - 4));
      pixelLine(ctx, c.x, c.y, l.x, l.y, 'rgba(92,200,240,0.5)', tick % 4);
    }
    if (f.type === 'upheaval') {
      const t = center(step(f, f.dir));
      pixelLine(ctx, c.x, c.y + 2, (c.x + t.x) / 2, (c.y + t.y) / 2 + 2, SHIFT_COLOURS.upheaval);
    }
    ctx.globalAlpha = 1;
  }
  for (const m of s.spawnMarkers) {
    const c = center(m);
    ctx.globalAlpha = inField(s, m) ? 0.35 : tick % 2 ? 1 : 0.7;
    ctx.drawImage(icon('spawn', '#ff4fa8'), Math.round(c.x - 3), Math.round(c.y - 4));
    ctx.globalAlpha = 1;
  }
  for (const b of s.bombs) {
    const c = center(b);
    ctx.drawImage(sprite('bomb'), Math.round(c.x - 3), Math.round(c.y - 6));
  }

  // Enemy intents: path, target tiles and damage.
  if (!view.hideIntents) {
    for (const e of s.units.filter((u) => u.side === 'enemy')) {
      for (const intent of e.intents ?? []) {
        const eff = intentEffect(s, e, intent);
        const from = center(e);
        let last = from;
        for (const t of eff.tiles) {
          const c = center(t);
          pixelLine(ctx, last.x, last.y, c.x, c.y, 'rgba(255,90,90,0.8)', tick % 4);
          last = c;
        }
        const targetTiles = intent.type === 'melee' || intent.type === 'crush' ? eff.tiles : eff.hits.map((h) => h.unit);
        for (const t of targetTiles) {
          const o = tileOrigin(t.col, t.row);
          ctx.drawImage(maskSprite(tick % 2 ? 'rgba(255,60,60,0.45)' : 'rgba(255,60,60,0.3)'), o.x, o.y);
        }
        if (eff.fizzle) {
          const c = center(eff.fizzle);
          ctx.drawImage(icon('fizzle', '#7fd6ff'), Math.round(c.x - 3), Math.round(c.y - 4));
        }
        for (const h of eff.hits) {
          const c = center(h.unit);
          drawNumber(ctx, h.damage, c.x, c.y - 16, '#ff5a5a');
        }
      }
    }
  }

  for (const u of s.units) drawPips(ctx, u);

  // Action preview: arrows, damage, deaths.
  if (view.preview) {
    for (const ch of view.preview.changes) {
      if (ch.moved) {
        const a = center(ch.from);
        const b = center(ch.to);
        pixelLine(ctx, a.x, a.y, b.x, b.y, '#ffffff');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3);
      }
      if (ch.damage) {
        const c = center(ch.at);
        drawNumber(ctx, `-${ch.damage}`, c.x, c.y - 24, '#ffd65c');
      }
      if (ch.heal) {
        const c = center(ch.at);
        drawNumber(ctx, `+${ch.heal}`, c.x, c.y - 24, '#6be3a4');
      }
      if (ch.died || ch.dies) {
        const c = center(ch.died ? ch.from : ch.at);
        ctx.drawImage(icon('skull', '#ffffff'), Math.round(c.x - 3), Math.round(c.y - 12));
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
      const d = Math.hypot(c.x - px, c.y - 4 - py);
      if (d < 10 && (!best || d < best.d)) best = { col, row, d };
    }
  }
  return best ? { col: best.col, row: best.row } : null;
}

