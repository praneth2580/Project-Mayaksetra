// Generates the logo, favicon and app icons in public/ from one pixel design.
// Run with: node scripts/make-brand.mjs
//
// The emblem: a hexagon of stable reality around a bright anchor core, with
// one corner dissolving into the fog. The wordmark is a hand-drawn pixel font.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = '#0b0a14';
const FIELD = '#141a36';
const EDGE = '#7fd6ff';
const EDGE_DIM = '#3d7fa6';
const CORE = ['#ffffff', '#bdf3ff', '#7fd6ff', '#2f6fa8'];
const SHADOW = '#1d3a52';

const hash = (x, y) => {
  let h = x * 374761393 + y * 668265263;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
};

// ---------- Emblem (32x32 grid, null = transparent) ----------

function emblem() {
  const N = 32;
  const c = (N - 1) / 2;
  const grid = Array.from({ length: N }, () => Array(N).fill(null));
  const inside = (x, y, shrink) => {
    const dx = Math.abs(x - c);
    const dy = Math.abs(y - c);
    const w = 13.2 - shrink;
    const h = 15.4 - shrink;
    return dx <= w && dy <= h - (h / 2) * (dx / w);
  };

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!inside(x, y, 0)) continue;
      const edge = !inside(x, y, 2.3);
      // How far into the dissolving lower-left corner this pixel is (0 = solid).
      const fog = Math.max(0, (c - x) * 0.9 + (y - c) * 1.1 - 4.5) / 13;
      if (fog > 0) {
        const checker = (x + y) % 2 === 0;
        const roll = hash(x * 3 + 1, y * 5 + 2);
        if (edge) {
          // The outline breaks up slowly: first dimming, then losing pixels.
          if (roll < fog * 0.62 - 0.12) continue;
          grid[y][x] = fog > 0.75 ? EDGE_DIM : EDGE;
        } else {
          // The field thins into a checkerboard dither, then nothing.
          if (fog > 0.3 && !checker) continue;
          if (roll < fog * 1.3 - 0.35) continue;
          grid[y][x] = fog > 0.3 ? '#22305e' : FIELD;
        }
      } else {
        grid[y][x] = edge ? EDGE : FIELD;
      }
    }
  }
  // Stray pixels drifting off the dissolving corner.
  for (const [x, y, colour] of [[4, 25, EDGE_DIM], [2, 22, EDGE_DIM], [7, 28, EDGE], [5, 29, EDGE_DIM], [10, 30, EDGE_DIM], [1, 26, SHADOW], [3, 30, SHADOW]]) {
    grid[y][x] = colour;
  }

  // The anchor core: a tall diamond, brightest at its heart.
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const d = Math.abs(x - c) + Math.abs(y - c) * 0.72;
      if (d <= 6.4) grid[y][x] = d <= 1.2 ? CORE[0] : d <= 3 ? CORE[1] : d <= 5 ? CORE[2] : CORE[3];
    }
  }
  return grid;
}

// ---------- Wordmark ----------

const GLYPHS = {
  M: ['x...x', 'xx.xx', 'x.x.x', 'x.x.x', 'x...x', 'x...x', 'x...x'],
  A: ['.xxx.', 'x...x', 'x...x', 'xxxxx', 'x...x', 'x...x', 'x...x'],
  Y: ['x...x', 'x...x', '.x.x.', '..x..', '..x..', '..x..', '..x..'],
  K: ['x...x', 'x..x.', 'x.x..', 'xx...', 'x.x..', 'x..x.', 'x...x'],
  S: ['.xxxx', 'x....', 'x....', '.xxx.', '....x', '....x', 'xxxx.'],
  E: ['xxxxx', 'x....', 'x....', 'xxxx.', 'x....', 'x....', 'xxxxx'],
  T: ['xxxxx', '..x..', '..x..', '..x..', '..x..', '..x..', '..x..'],
  R: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x.x..', 'x..x.', 'x...x'],
};
// MĀYĀKṢETRA: [letter, mark] where mark is 'macron' (ā) or 'dot' (ṣ).
const WORD = [['M'], ['A', 'macron'], ['Y'], ['A', 'macron'], ['K'], ['S', 'dot'], ['E'], ['T'], ['R'], ['A']];

function wordmark() {
  const width = WORD.length * 6 - 1;
  const height = 12; // 2 rows for macrons, 7 for letters, 2 for the dot, 1 for the shadow
  const grid = Array.from({ length: height }, () => Array(width).fill(null));
  const put = (x, y) => {
    grid[y][x] = EDGE;
    if (!grid[y + 1][x]) grid[y + 1][x] = SHADOW;
  };
  WORD.forEach(([letter, mark], i) => {
    const ox = i * 6;
    GLYPHS[letter].forEach((row, y) => [...row].forEach((ch, x) => ch === 'x' && put(ox + x, y + 2)));
    if (mark === 'macron') for (let x = 1; x <= 3; x++) put(ox + x, 0);
    if (mark === 'dot') put(ox + 2, 10);
  });
  // Shadows must never overwrite letter pixels drawn later.
  return grid;
}

// ---------- Composition ----------

function blank(w, h, fill = null) {
  return Array.from({ length: h }, () => Array(w).fill(fill));
}

function paste(target, grid, ox, oy) {
  grid.forEach((row, y) => row.forEach((colour, x) => colour && (target[oy + y][ox + x] = colour)));
  return target;
}

function logo() {
  const mark = emblem();
  const word = wordmark();
  const pad = 4;
  const gap = 5;
  const w = pad + 32 + gap + word[0].length + pad;
  const h = pad + 32 + pad;
  const grid = blank(w, h, BG);
  paste(grid, mark, pad, pad);
  paste(grid, word, pad + 32 + gap, pad + Math.floor((32 - word.length) / 2));
  return grid;
}

// ---------- Output: SVG ----------

function svg(grid, { background } = {}) {
  const h = grid.length;
  const w = grid[0].length;
  const rects = [];
  if (background) rects.push(`<rect width="${w}" height="${h}" fill="${background}"/>`);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; ) {
      const colour = grid[y][x];
      let run = 1;
      while (x + run < w && grid[y][x + run] === colour) run++;
      if (colour && colour !== background) rects.push(`<rect x="${x}" y="${y}" width="${run}" height="1" fill="${colour}"/>`);
      x += run;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects.join('')}</svg>\n`;
}

// ---------- Output: PNG ----------

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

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

// Scale a square pixel grid up by a whole factor, centre it, and encode an RGB PNG on the dark background.
function png(grid, out) {
  const scale = Math.floor(out / grid.length);
  const pad = Math.floor((out - grid.length * scale) / 2);
  const bg = hexToRgb(BG);
  const stride = out * 3 + 1;
  const raw = Buffer.alloc(stride * out);
  for (let y = 0; y < out; y++) {
    for (let x = 0; x < out; x++) {
      const colour = grid[Math.floor((y - pad) / scale)]?.[Math.floor((x - pad) / scale)];
      raw.set(colour ? hexToRgb(colour) : bg, y * stride + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(out, 0);
  ihdr.writeUInt32BE(out, 4);
  ihdr.set([8, 2, 0, 0, 0], 8); // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const mark = emblem();
// Maskable icons get cropped to a circle or squircle: keep the art in the middle 80%.
const maskable = paste(blank(40, 40), mark, 4, 4);

const files = [
  ['public/logo.svg', svg(logo(), { background: BG })],
  ['public/favicon.svg', svg(mark)],
  ['public/icon-192.png', png(mark, 192)],
  ['public/icon-512.png', png(mark, 512)],
  ['public/icon-maskable-512.png', png(maskable, 512)],
  ['public/apple-touch-icon.png', png(paste(blank(36, 36), mark, 2, 2), 180)],
];
for (const [file, data] of files) {
  writeFileSync(file, data);
  console.log(`wrote ${file}`);
}
