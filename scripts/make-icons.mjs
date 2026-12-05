// Generates the PWA icons in public/ from the game's own pixel art.
// Run with: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { PALETTE, SPRITES } from '../src/render/sprites.js';

const BG = '#0b0a14';
const FIELD = '#161a33';
const EDGE = '#7fd6ff';

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// The icon as a small pixel grid: the AFG standing inside a glowing hex field.
function iconGrid(size) {
  const grid = Array.from({ length: size }, () => Array(size).fill(BG));
  const c = (size - 1) / 2;
  const hw = size * 0.42;
  const hh = size * 0.45;
  const inside = (x, y, shrink) => {
    const dx = Math.abs(x - c);
    const dy = Math.abs(y - c);
    const w = hw - shrink;
    const h = hh - shrink;
    return dx <= w && dy <= h - (h / 2) * (dx / w);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inside(x, y, 0)) grid[y][x] = inside(x, y, 1.6) ? FIELD : EDGE;
    }
  }
  const art = SPRITES.afg;
  const ox = Math.round(c - art[0].length / 2 + 0.5);
  const oy = Math.round(c - art.length / 2 + 1);
  art.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (PALETTE[ch]) grid[oy + y][ox + x] = PALETTE[ch];
    }),
  );
  return grid;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

// Scale a pixel grid up by an integer factor and encode it as an RGB PNG.
function png(grid, out) {
  const scale = Math.floor(out / grid.length);
  const pad = Math.floor((out - grid.length * scale) / 2);
  const bg = hexToRgb(BG);
  const raw = Buffer.alloc((out * 3 + 1) * out);
  for (let y = 0; y < out; y++) {
    raw[y * (out * 3 + 1)] = 0;
    for (let x = 0; x < out; x++) {
      const gx = Math.floor((x - pad) / scale);
      const gy = Math.floor((y - pad) / scale);
      const rgb = grid[gy]?.[gx] ? hexToRgb(grid[gy][gx]) : bg;
      raw.set(rgb, y * (out * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(out, 0);
  ihdr.writeUInt32BE(out, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const regular = iconGrid(24);
// Maskable icons get cropped to a circle or squircle: keep the art in the middle 80%.
const maskable = iconGrid(24).map((row) => [...Array(3).fill(BG), ...row, ...Array(3).fill(BG)]);
const maskableGrid = [...Array.from({ length: 3 }, () => Array(30).fill(BG)), ...maskable, ...Array.from({ length: 3 }, () => Array(30).fill(BG))];

const outputs = [
  ['public/icon-192.png', regular, 192],
  ['public/icon-512.png', regular, 512],
  ['public/icon-maskable-512.png', maskableGrid, 512],
  ['public/apple-touch-icon.png', regular, 180],
];
for (const [file, grid, size] of outputs) {
  writeFileSync(file, png(grid, size));
  console.log(`wrote ${file} (${size}x${size})`);
}
