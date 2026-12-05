// Terrain objects generated as pixel art: boulders, crystal spires and ore clusters.
// Light always comes from the top left. Each has a few variants so the board doesn't repeat.

const OUTLINE = '#141221';
const STONE = ['#c4bfdc', '#9893b5', '#6b6688', '#47425f']; // light → dark
const CRYSTAL = { light: '#d9f7ff', mid: '#6fd0f5', dark: '#2f78b0', tip: '#ffffff' };
const ORE = { light: '#fff3b8', top: '#ffd65c', mid: '#ff9f2a', dark: '#b8601a' };

const cache = new Map();

function bake(key, w, h, paint) {
  if (cache.has(key)) return cache.get(key);
  const grid = Array.from({ length: h }, () => Array(w).fill(null));
  paint(grid);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  grid.forEach((row, y) =>
    row.forEach((colour, x) => {
      if (!colour) return;
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  cache.set(key, canvas);
  return canvas;
}

// Draws a dark outline around every filled pixel of `inside`.
function outline(grid, inside) {
  const h = grid.length;
  const w = grid[0].length;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (inside(x, y)) continue;
      if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) grid[y][x] = OUTLINE;
    }
  }
}

const ROCK_BLOBS = [
  [[13, 12, 11, 7], [8, 9, 6, 5.5], [17, 8, 6, 5]],
  [[13, 12, 12, 7], [10, 8, 7, 5.5], [18, 10, 5, 4]],
  [[12, 12, 10, 7], [16, 8, 6, 6], [8, 10, 5, 4]],
];

// A chunky boulder: overlapping domes, lit from the top left, with a crack.
export function rockSprite(variant) {
  const blobs = ROCK_BLOBS[variant % ROCK_BLOBS.length];
  return bake(`rock|${variant % 3}`, 26, 21, (grid) => {
    const dome = (x, y, [cx, cy, rx, ry]) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
    const inside = (x, y) => y >= 0 && y < 20 && blobs.some((b) => dome(x, y, b) > 0);
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 26; x++) {
        if (!inside(x, y)) continue;
        const b = blobs.reduce((best, cur) => (dome(x, y, cur) > dome(x, y, best) ? cur : best));
        const nx = (x - b[0]) / b[2];
        const ny = (y - b[1]) / b[3];
        const light = -(nx * 0.55 + ny * 0.85) * 0.8 + dome(x, y, b) * 0.6;
        grid[y][x] = light > 0.55 ? STONE[0] : light > 0.12 ? STONE[1] : light > -0.3 ? STONE[2] : STONE[3];
      }
    }
    // A crack across the lit face.
    const [cx, cy] = blobs[0];
    for (let i = 0; i < 5; i++) {
      const x = Math.round(cx - 3 + i);
      const y = Math.round(cy - 4 + i * 0.8);
      if (inside(x, y)) grid[y][x] = STONE[3];
    }
    outline(grid, inside);
  });
}

const SPIRE_SHARDS = [
  [{ x: 5, h: 15, w: 3 }, { x: 15, h: 19, w: 3 }, { x: 10, h: 27, w: 4 }],
  [{ x: 14, h: 14, w: 3 }, { x: 6, h: 21, w: 3 }, { x: 10, h: 26, w: 4 }],
];
const SPIRE_BASE = 28;

// Which pixels a shard covers (half-width grows from the tip, then stays constant).
function shardHalf(shard, y) {
  const tip = SPIRE_BASE - shard.h;
  if (y < tip || y > SPIRE_BASE) return -1;
  return shard.w * Math.min(1, ((y - tip) / shard.h) * 2.4);
}

// A cluster of tall crystal shards, each with its own outline so they read separately.
export function spireSprite(variant) {
  const shards = SPIRE_SHARDS[variant % SPIRE_SHARDS.length];
  return bake(`spire|${variant % 2}`, 20, 31, (grid) => {
    for (const shard of shards) {
      const inside = (x, y) => {
        const half = shardHalf(shard, y);
        return half >= 0 && Math.abs(x - shard.x) <= half;
      };
      outline(grid, inside);
      for (let y = 0; y <= SPIRE_BASE; y++) {
        const half = shardHalf(shard, y);
        if (half < 0) continue;
        for (let x = Math.round(shard.x - half); x <= Math.round(shard.x + half); x++) {
          if (x < 0 || x >= 20) continue;
          let c = x < shard.x ? CRYSTAL.light : CRYSTAL.mid;
          if (x >= Math.round(shard.x + half)) c = CRYSTAL.dark;
          if (y === SPIRE_BASE - shard.h) c = CRYSTAL.tip;
          grid[y][x] = c;
        }
      }
    }
    // Rubble at the base.
    for (let x = 2; x < 18; x++) {
      grid[SPIRE_BASE + 1][x] = x % 3 === 0 ? CRYSTAL.dark : OUTLINE;
      grid[SPIRE_BASE + 2][x] = OUTLINE;
    }
  });
}

// Where the shard tips are, for the glint animation.
export function spireTips(variant) {
  return SPIRE_SHARDS[variant % SPIRE_SHARDS.length].map((s) => ({ x: s.x - 1, y: SPIRE_BASE - s.h + 3 }));
}

const ORE_CHUNKS = {
  2: [[6, 8, 3], [16, 8, 3], [11, 6, 4], [9, 10, 2], [14, 11, 2]],
  1: [[9, 9, 3], [14, 10, 2]],
};

// Amber ore breaking through the ground. The cluster shrinks as it is mined.
export function oreSprite(amount) {
  const chunks = ORE_CHUNKS[Math.min(2, Math.max(1, amount))];
  return bake(`ore|${chunks.length}`, 22, 14, (grid) => {
    for (const [cx, cy, r] of chunks) {
      const inside = (x, y) => Math.abs(x - cx) + Math.abs(y - cy) * 0.9 <= r;
      outline(grid, inside);
      for (let y = cy - r - 1; y <= cy + r + 1; y++) {
        for (let x = cx - r - 1; x <= cx + r + 1; x++) {
          if (!inside(x, y) || y < 0 || y >= 14 || x < 0 || x >= 22) continue;
          const up = y < cy;
          const left = x <= cx;
          grid[y][x] = up && left ? ORE.light : up ? ORE.top : left ? ORE.mid : ORE.dark;
        }
      }
    }
  });
}

// The top of the biggest ore chunk, for the sparkle animation.
export function oreSparkle(amount) {
  const chunks = ORE_CHUNKS[Math.min(2, Math.max(1, amount))];
  const [cx, cy, r] = chunks.reduce((a, b) => (b[2] > a[2] ? b : a));
  return { x: cx, y: cy - r };
}
