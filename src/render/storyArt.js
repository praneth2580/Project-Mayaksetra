// Story scenes: each comic panel is drawn in code from a small description (a backdrop,
// set pieces, characters and effects) at a low resolution, then scaled up crisply,
// so the pictures match the board's pixel art. See data/story.js for the scenes.
//
// A scene: { bg, props: [[name, x, y, size?]], cast: [[who, x, y, { flip }?]], fx: [...] }
//   who: 'human:<person>' (an original crew member), 'mech:<person>' (their clone's mech),
//        'hollow:<person>', 'enemy:<kind>', 'object:<kind>', 'vale', 'scientist', 'soldier'.
//   x, y: where the figure's feet (or a prop's base) stand, in scene pixels.
import { PEOPLE } from '../game/data/people.js';
import { unitSprite } from './board.js';
import { spireSprite } from './terrainArt.js';

export const SCENE_W = 192;
export const SCENE_H = 108;

// A tiny seeded random generator, so each scene's stars and fog are the same every time.
function seeded(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const px = (ctx, x, y, w, h, c) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

function gradient(ctx, stops, y0 = 0, y1 = SCENE_H) {
  // Banded, not smooth: a few flat bands read as pixel art.
  const n = stops.length;
  const band = (y1 - y0) / n;
  stops.forEach((c, i) => px(ctx, 0, y0 + i * band, SCENE_W, band + 1, c));
}

function stars(ctx, rnd, count = 40, colours = ['#e8e6f5', '#9c95c9', '#6b6496']) {
  for (let i = 0; i < count; i++) px(ctx, rnd() * SCENE_W, rnd() * SCENE_H * 0.7, 1, 1, colours[i % colours.length]);
}

// ---------- Backdrops ----------

const BACKDROPS = {
  space(ctx, rnd) {
    gradient(ctx, ['#07060d', '#0b0a14', '#100c1f', '#151029']);
    stars(ctx, rnd, 70);
  },
  orbit(ctx, rnd) {
    BACKDROPS.space(ctx, rnd);
  },
  bridge(ctx) {
    gradient(ctx, ['#14121f', '#1b1830', '#221d3a']);
    // A wide window onto the planet.
    px(ctx, 40, 10, 112, 46, '#07060d');
    for (let i = 0; i < 18; i++) px(ctx, 42 + ((i * 37) % 108), 12 + ((i * 23) % 40), 1, 1, '#9c95c9');
    ctx.save();
    ctx.beginPath();
    ctx.rect(40, 10, 112, 46);
    ctx.clip();
    planet(ctx, 128, 70, 38, seeded('bridge'));
    ctx.restore();
    px(ctx, 38, 8, 116, 2, '#34305a');
    px(ctx, 38, 56, 116, 3, '#34305a');
    px(ctx, 38, 8, 2, 50, '#34305a');
    px(ctx, 152, 8, 2, 50, '#34305a');
    // Consoles.
    px(ctx, 0, 76, SCENE_W, 32, '#100e1c');
    for (let x = 8; x < SCENE_W; x += 30) {
      px(ctx, x, 70, 22, 8, '#2a2546');
      px(ctx, x + 2, 71, 18, 3, '#7fd6ff');
      px(ctx, x + 4, 75, 3, 1, '#ffd65c');
    }
  },
  cloning(ctx) {
    gradient(ctx, ['#0d1214', '#111a1d', '#152225']);
    px(ctx, 0, 88, SCENE_W, 20, '#0b1012');
    for (let x = 14; x < SCENE_W; x += 44) tank(ctx, x, 88);
  },
  flats(ctx, rnd) {
    gradient(ctx, ['#2a1f4a', '#4a2d5e', '#7a3f62', '#b5605a', '#d9925a'], 0, 64);
    // Far crystal ridges.
    for (let x = 0; x < SCENE_W; x += 2) {
      const h = 8 + Math.sin(x * 0.07) * 4 + Math.sin(x * 0.19) * 3 + rnd() * 2;
      px(ctx, x, 64 - h, 2, h, '#3b2f5e');
    }
    for (let i = 0; i < 7; i++) {
      const x = rnd() * SCENE_W;
      const h = 10 + rnd() * 14;
      px(ctx, x, 64 - h, 2, h, '#5a4c8a');
      px(ctx, x + 1, 64 - h - 2, 1, 2, '#9fd8ff');
    }
    gradient(ctx, ['#4e4670', '#5c5480', '#6b6390', '#7a72a0'], 64, SCENE_H);
    for (let i = 0; i < 26; i++) px(ctx, rnd() * SCENE_W, 66 + rnd() * 40, 2 + rnd() * 6, 1, '#8e86b6');
  },
  flatsNight(ctx, rnd) {
    gradient(ctx, ['#07060d', '#0f0b1e', '#1a1230', '#241840'], 0, 64);
    stars(ctx, rnd, 50);
    for (let x = 0; x < SCENE_W; x += 2) {
      const h = 8 + Math.sin(x * 0.07) * 4 + Math.sin(x * 0.19) * 3;
      px(ctx, x, 64 - h, 2, h, '#1c1634');
    }
    gradient(ctx, ['#221c38', '#2a2344', '#322a50'], 64, SCENE_H);
  },
  jungle(ctx, rnd) {
    gradient(ctx, ['#08140f', '#0c1f17', '#11291e', '#163426'], 0, 70);
    // Three layers of trunks and canopy, darkest at the back.
    [['#0e2419', 6, 0.5], ['#143222', 9, 0.8], ['#1b402b', 13, 1]].forEach(([c, w, k]) => {
      for (let i = 0; i < 8; i++) {
        const x = (i * 29 + rnd() * 20) % SCENE_W;
        px(ctx, x, 0, w * k, 76, c);
        px(ctx, x - 10, 6 + rnd() * 20, w * k + 20, 10, c);
      }
    });
    // Hanging vines and pulsing glow-pods.
    for (let i = 0; i < 14; i++) {
      const x = rnd() * SCENE_W;
      px(ctx, x, 0, 1, 20 + rnd() * 40, '#2f6b3f');
    }
    for (let i = 0; i < 12; i++) px(ctx, rnd() * SCENE_W, 20 + rnd() * 50, 2, 2, i % 3 ? '#a7ff83' : '#ff7ad9');
    gradient(ctx, ['#1d3a26', '#204129', '#24482d'], 76, SCENE_H);
    for (let i = 0; i < 20; i++) px(ctx, rnd() * SCENE_W, 78 + rnd() * 28, 4 + rnd() * 8, 1, '#2f5c38');
  },
  lab(ctx, rnd) {
    gradient(ctx, ['#0c0f17', '#141a26', '#1c2433', '#232d3f'], 0, 70);
    // The station: a long block with dead and flickering windows, a cracked dome.
    px(ctx, 20, 28, 152, 46, '#2e3648');
    px(ctx, 20, 28, 152, 3, '#46506a');
    px(ctx, 70, 14, 52, 16, '#3a4359');
    px(ctx, 76, 10, 40, 6, '#46506a');
    for (let x = 26; x < 166; x += 12) for (let y = 36; y < 66; y += 10) px(ctx, x, y, 6, 4, rnd() < 0.25 ? '#7fd6ff' : rnd() < 0.15 ? '#ff4f6d' : '#161b27');
    px(ctx, 92, 54, 10, 20, '#0b0e15');
    gradient(ctx, ['#2a2f3d', '#30364a', '#363d52'], 74, SCENE_H);
    for (let x = 0; x < SCENE_W; x += 9) px(ctx, x, 70, 1, 6, '#596480');
    px(ctx, 0, 72, SCENE_W, 1, '#596480');
  },
  labInside(ctx) {
    gradient(ctx, ['#0b0d14', '#11141f', '#171b29']);
    for (let x = 0; x < SCENE_W; x += 24) px(ctx, x, 0, 2, SCENE_H, '#1e2333');
    px(ctx, 0, 84, SCENE_W, 24, '#0e1019');
    px(ctx, 0, 84, SCENE_W, 1, '#2a3045');
  },
  epicentre(ctx, rnd) {
    gradient(ctx, ['#1a0508', '#2a070d', '#3d0a12', '#5a1018', '#7a1a1c'], 0, 66);
    for (let x = 0; x < SCENE_W; x += 2) {
      const h = 6 + Math.abs(Math.sin(x * 0.05)) * 10 + rnd() * 3;
      px(ctx, x, 66 - h, 2, h, '#1a0a0e');
    }
    gradient(ctx, ['#160a0d', '#1c0c10', '#221014'], 66, SCENE_H);
    rifts(ctx, rnd, 7);
  },
  maya(ctx, rnd) {
    gradient(ctx, ['#0a0614', '#140a24', '#1f0d33', '#2b1044', '#3a1455']);
    stars(ctx, rnd, 30, ['#ff7ad9', '#c99bff', '#7fd6ff']);
    for (let r = 70; r > 10; r -= 12) ring(ctx, SCENE_W / 2, 58, r, r * 0.4, r % 24 ? '#4a1c6e' : '#5e2588');
  },
  dark(ctx, rnd) {
    gradient(ctx, ['#040307', '#07060d', '#0b0a14']);
    stars(ctx, rnd, 16, ['#4a4466']);
  },
  grey(ctx, rnd) {
    gradient(ctx, ['#1c1c22', '#26262e', '#30303a', '#3a3a44'], 0, 66);
    gradient(ctx, ['#2c2c33', '#34343c', '#3c3c45'], 66, SCENE_H);
    for (let i = 0; i < 14; i++) {
      const x = rnd() * SCENE_W;
      px(ctx, x, 70 + rnd() * 30, 10 + rnd() * 20, 1, '#18181d');
    }
  },
};

// ---------- Set pieces ----------

function ring(ctx, cx, cy, rx, ry, c) {
  for (let a = 0; a < Math.PI * 2; a += 0.04) px(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 1, 1, c);
}

function disc(ctx, cx, cy, r, c) {
  for (let y = -r; y <= r; y++) {
    const w = Math.sqrt(r * r - y * y);
    px(ctx, cx - w, cy + y, w * 2, 1, c);
  }
}

// Kṣetra-4: banded violet, a teal sea of fog, crystal glints, a lit edge.
function planet(ctx, cx, cy, r, rnd, { eye = false } = {}) {
  disc(ctx, cx, cy, r + 2, '#3a2a66');
  disc(ctx, cx, cy, r, '#4b3a7e');
  const bands = ['#5a4a92', '#4b3a7e', '#3e6f86', '#5a4a92', '#6a5aa6', '#3e6f86'];
  for (let y = -r, i = 0; y <= r; i++) {
    const h = 3 + Math.floor(rnd() * 5);
    for (let k = 0; k < h && y <= r; k++, y++) {
      const w = Math.sqrt(Math.max(0, r * r - y * y));
      px(ctx, cx - w, cy + y, w * 2, 1, bands[i % bands.length]);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * r * 0.85;
    px(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1, '#ffd65c');
  }
  // Night side.
  for (let y = -r; y <= r; y++) {
    const w = Math.sqrt(Math.max(0, r * r - y * y));
    px(ctx, cx + w * 0.25, cy + y, w * 0.75, 1, 'rgba(7,6,13,0.55)');
  }
  if (eye) {
    disc(ctx, cx - r * 0.25, cy, r * 0.32, '#e8e6f5');
    disc(ctx, cx - r * 0.25, cy, r * 0.2, '#ff4fa8');
    disc(ctx, cx - r * 0.25, cy, r * 0.1, '#140a24');
  }
}

function dhruva(ctx, x, y, s = 1) {
  const p = (dx, dy, w, h, c) => px(ctx, x + dx * s, y + dy * s, w * s, h * s, c);
  p(0, 4, 34, 6, '#8a93a8');
  p(4, 2, 22, 2, '#b8bfd0');
  p(26, 3, 10, 8, '#6b7388');
  p(34, 5, 6, 3, '#4a5068');
  p(-6, 5, 6, 4, '#4a5068');
  p(-9, 6, 3, 2, '#7fd6ff');
  for (let i = 0; i < 6; i++) p(6 + i * 4, 6, 2, 1, '#ffd65c');
  p(12, 10, 10, 2, '#5a6278');
  p(30, 4, 3, 2, '#7fd6ff');
}

function tank(ctx, x, base) {
  px(ctx, x, base - 50, 26, 50, '#1d2b2e');
  px(ctx, x + 2, base - 46, 22, 42, '#1f5a4f');
  px(ctx, x + 3, base - 45, 2, 40, '#3e8f7d');
  px(ctx, x - 1, base - 52, 28, 4, '#3a4a4f');
  px(ctx, x - 1, base - 4, 28, 4, '#3a4a4f');
  // A figure floating inside.
  px(ctx, x + 11, base - 38, 4, 4, '#2c3a36');
  px(ctx, x + 10, base - 34, 6, 14, '#2c3a36');
  px(ctx, x + 10, base - 20, 2, 10, '#2c3a36');
  px(ctx, x + 14, base - 20, 2, 10, '#2c3a36');
  for (let i = 0; i < 4; i++) px(ctx, x + 6 + i * 4, base - 10 - i * 9, 1, 1, '#9fffe0');
}

function wreck(ctx, x, y) {
  // A broken hull, nose down in the crystal, with a torn-off fin.
  for (let i = 0; i < 40; i++) px(ctx, x + i, y - 14 + i * 0.25, 1, 14 - i * 0.12, i % 7 ? '#5f6578' : '#4a5064');
  px(ctx, x + 6, y - 12, 26, 2, '#7a8196');
  px(ctx, x + 40, y - 6, 10, 6, '#3c4152');
  px(ctx, x + 46, y - 18, 3, 12, '#5f6578');
  for (let i = 0; i < 5; i++) px(ctx, x + 10 + i * 6, y - 9, 3, 2, i === 2 ? '#ffd65c' : '#1a1c26');
  px(ctx, x - 6, y - 2, 4, 2, '#4a5064');
  px(ctx, x + 54, y - 1, 5, 1, '#4a5064');
}

function fire(ctx, x, y, rnd) {
  px(ctx, x - 6, y - 1, 12, 2, '#3b2a1e');
  for (let i = 0; i < 10; i++) px(ctx, x - 3 + rnd() * 6, y - 3 - rnd() * 8, 2, 2, ['#ffd65c', '#ff9a3d', '#ff4a4a'][i % 3]);
  ring(ctx, x, y - 3, 22, 7, 'rgba(255,154,61,0.18)');
}

function core(ctx, x, y, rnd, colour = '#ff4fa8') {
  px(ctx, x - 14, y - 4, 28, 4, '#3a4359');
  px(ctx, x - 10, y - 30, 20, 26, '#232a3a');
  disc(ctx, x, y - 18, 8, colour);
  disc(ctx, x, y - 18, 4, '#ffffff');
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2;
    px(ctx, x + Math.cos(a) * (10 + rnd() * 14), y - 18 + Math.sin(a) * (8 + rnd() * 10), 1, 1, colour);
  }
}

function ruins(ctx, x, y) {
  // Prefab base buildings, broken and overgrown.
  [[0, 22, 30], [34, 16, 22], [60, 26, 28]].forEach(([dx, h, w]) => {
    px(ctx, x + dx, y - h, w, h, '#4b5161');
    px(ctx, x + dx, y - h, w, 2, '#6a7184');
    px(ctx, x + dx + 4, y - h + 6, 5, 4, '#1a1c26');
    px(ctx, x + dx + w - 10, y - h + 6, 5, 4, '#1a1c26');
    for (let i = 0; i < 4; i++) px(ctx, x + dx + i * 7, y - h - 2, 1, h * 0.8, '#2f6b3f');
  });
}

function stone(ctx, x, y) {
  px(ctx, x - 5, y - 20, 10, 20, '#5a6b8a');
  px(ctx, x - 4, y - 23, 8, 3, '#6d80a3');
  px(ctx, x - 1, y - 16, 2, 10, '#7fd6ff');
  ring(ctx, x, y - 10, 14, 6, 'rgba(127,214,255,0.4)');
}

function field(ctx, x, y, r = 34) {
  // The Anchor Field: a pale dome of steady ground.
  for (let dy = 0; dy < r * 0.55; dy++) {
    const w = Math.sqrt(Math.max(0, 1 - (dy / (r * 0.55)) ** 2)) * r;
    px(ctx, x - w, y - dy, w * 2, 1, 'rgba(127,214,255,0.07)');
  }
  ring(ctx, x, y, r, r * 0.3, 'rgba(127,214,255,0.6)');
}

function drawSprite(ctx, img, x, y, { flip = false, scale = 1 } = {}) {
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.save();
  if (flip) {
    ctx.translate(Math.round(x + w / 2), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, Math.round(y - h), w, h);
  } else {
    ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h), w, h);
  }
  ctx.restore();
}

const PROPS = {
  planet: (ctx, x, y, s = 40, rnd) => planet(ctx, x, y, s, rnd),
  eyePlanet: (ctx, x, y, s = 40, rnd) => planet(ctx, x, y, s, rnd, { eye: true }),
  dhruva: (ctx, x, y, s = 1) => dhruva(ctx, x, y, s),
  wreck: (ctx, x, y) => wreck(ctx, x, y),
  fire: (ctx, x, y, s, rnd) => fire(ctx, x, y, rnd),
  core: (ctx, x, y, s, rnd) => core(ctx, x, y, rnd),
  coreRed: (ctx, x, y, s, rnd) => core(ctx, x, y, rnd, '#ff4a4a'),
  ruins: (ctx, x, y) => ruins(ctx, x, y),
  stone: (ctx, x, y) => stone(ctx, x, y),
  field: (ctx, x, y, s) => field(ctx, x, y, s),
  tank: (ctx, x, y) => tank(ctx, x, y),
  spire: (ctx, x, y, s = 0) => drawSprite(ctx, spireSprite(s % 3), x, y),
  afg: (ctx, x, y) => drawSprite(ctx, unitSprite({ side: 'afg', kind: 'afg' }), x, y),
  screen: (ctx, x, y) => {
    // A wall screen with the Consortium's man on it.
    px(ctx, x - 16, y - 24, 32, 22, '#34305a');
    px(ctx, x - 14, y - 22, 28, 18, '#0f2230');
    drawHuman(ctx, 'vale', x, y - 2, { bust: true });
  },
};

// ---------- People ----------

const SKIN = ['#f1c7a0', '#d9a47a', '#b07a52', '#8a5a3a', '#5e3a24'];
const HAIR = ['#1b1420', '#3a2418', '#6b4226', '#c9a050', '#b8b4c8', '#7a2a2a'];
// [skin, hair, style] per person; style: s(hort), l(ong), b(ald), u(p, a bun).
const LOOKS = {
  rohan: [2, 0, 's'], asha: [1, 0, 'l'], priya: [2, 0, 'u'], elena: [1, 1, 'l'], leo: [0, 3, 's'], ilsa: [0, 4, 'l'],
  chidi: [4, 0, 'b'], tomas: [0, 2, 's'], diego: [2, 0, 's'], meera: [2, 4, 'u'], arjun: [2, 0, 's'], echoSubject: [1, 5, 'l'],
  hale: [0, 4, 'b'], kofi: [4, 0, 's'], lena: [0, 3, 'l'], seven: [1, 0, 'b'], kade: [3, 0, 's'], rosa: [2, 5, 'l'],
  baba: [3, 4, 's'], gregor: [0, 3, 's'], yuna: [1, 0, 'l'], marta: [0, 4, 'u'], sofia: [0, 3, 'l'], amara: [4, 0, 'u'],
  wren: [1, 5, 's'], nell: [3, 0, 'u'], ravi: [2, 0, 's'], mei: [1, 0, 'l'], kenji: [1, 0, 's'], ibrahim: [3, 0, 's'],
  vale: [0, 4, 's'], scientist: [1, 2, 's'], soldier: [2, 0, 's'],
};
const COATS = { vale: '#5a6278', scientist: '#d8dce6', soldier: '#5d6b4a' };

// A small pixel person, 9 x 18: hair, face, coat in their colour, dark trousers, boots.
function drawHuman(ctx, who, x, y, { flip = false, hollow = false, bust = false } = {}) {
  const [skinI, hairI, style] = LOOKS[who] ?? [1, 1, 's'];
  let skin = SKIN[skinI];
  let hair = HAIR[hairI];
  let coat = COATS[who] ?? PEOPLE[who]?.accent ?? '#8a93a8';
  let legs = '#2b2e3d';
  if (hollow) [skin, hair, coat, legs] = ['#8a6fb0', '#3a2d52', '#5a3d7a', '#2a2140'];
  const dark = shade(coat, 0.65);
  const ox = Math.round(x - 4);
  const oy = Math.round(y - 18);
  const p = (dx, dy, w, h, c) => px(ctx, flip ? ox + 9 - dx - w : ox + dx, oy + dy, w, h, c);
  if (style !== 'b') p(3, 0, 3, 1, hair);
  p(2, 1, 5, 1, style === 'b' ? skin : hair);
  p(2, 2, 5, 3, skin);
  if (style !== 'b') p(2, 2, 5, 1, hair);
  if (style === 'l') {
    p(1, 2, 1, 5, hair);
    p(7, 2, 1, 5, hair);
  }
  if (style === 'u') p(3, -1, 3, 1, hair);
  p(3, 3, 1, 1, hollow ? '#ff4fff' : '#1b1420');
  p(5, 3, 1, 1, hollow ? '#ff4fff' : '#1b1420');
  p(4, 5, 1, 1, skin);
  p(2, 6, 5, 6, coat);
  p(2, 11, 5, 1, dark);
  p(1, 6, 1, 5, dark);
  p(7, 6, 1, 5, dark);
  p(1, 11, 1, 1, skin);
  p(7, 11, 1, 1, skin);
  if (bust) return;
  p(3, 12, 1, 5, legs);
  p(5, 12, 1, 5, legs);
  p(2, 17, 2, 1, '#14121e');
  p(5, 17, 2, 1, '#14121e');
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
  return `rgb(${c.join(',')})`;
}

// A person as a sprite, so it can be scaled up crisply like the game's own sprites.
const humanCache = new Map();
function humanSprite(id, hollow) {
  const key = `${id}|${hollow}`;
  if (!humanCache.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = 9;
    canvas.height = 19;
    drawHuman(canvas.getContext('2d'), id, 4, 19, { hollow });
    humanCache.set(key, canvas);
  }
  return humanCache.get(key);
}

function drawCast(ctx, [who, x, y, opts = {}]) {
  const [kind, id] = who.includes(':') ? who.split(':') : ['human', who];
  if (kind === 'human' || kind === 'hollow') drawSprite(ctx, humanSprite(id, kind === 'hollow'), x, y, { flip: opts.flip, scale: opts.s ?? 2 });
  else if (kind === 'mech') drawSprite(ctx, unitSprite({ side: 'clone', kind: PEOPLE[id].classId, person: id }), x, y, opts);
  else if (kind === 'enemy') drawSprite(ctx, unitSprite({ side: 'enemy', kind: id }), x, y, opts);
  else if (kind === 'object') drawSprite(ctx, unitSprite({ side: 'neutral', kind: id }), x, y, opts);
}

// ---------- Effects ----------

function rifts(ctx, rnd, n) {
  for (let i = 0; i < n; i++) {
    let x = rnd() * SCENE_W;
    let y = 70 + rnd() * 34;
    for (let k = 0; k < 10; k++) {
      px(ctx, x, y, 3, 1, '#ff4a4a');
      px(ctx, x, y - 1, 3, 1, 'rgba(255,74,74,0.3)');
      x += 2 + rnd() * 3;
      y += rnd() * 2 - 1;
    }
  }
}

const FX = {
  stars: (ctx, rnd) => stars(ctx, rnd, 40),
  fog: (ctx, rnd) => {
    for (let i = 0; i < 18; i++) px(ctx, rnd() * SCENE_W - 20, 72 + rnd() * 34, 30 + rnd() * 40, 2, 'rgba(201,155,255,0.12)');
  },
  embers: (ctx, rnd) => {
    for (let i = 0; i < 30; i++) px(ctx, rnd() * SCENE_W, rnd() * SCENE_H, 1, 1, i % 2 ? '#ff9a3d' : '#ff4a4a');
  },
  spores: (ctx, rnd) => {
    for (let i = 0; i < 26; i++) px(ctx, rnd() * SCENE_W, rnd() * SCENE_H, 1, 1, i % 2 ? '#a7ff83' : '#e8ffb0');
  },
  rifts: (ctx, rnd) => rifts(ctx, rnd, 5),
  glitch: (ctx, rnd) => {
    for (let i = 0; i < 10; i++) px(ctx, rnd() * SCENE_W, rnd() * SCENE_H, 10 + rnd() * 30, 1, i % 2 ? 'rgba(127,214,255,0.35)' : 'rgba(255,79,168,0.3)');
  },
  pulse: (ctx) => {
    for (let r = 20; r < 120; r += 18) ring(ctx, SCENE_W / 2, 70, r, r * 0.35, 'rgba(255,79,168,0.35)');
  },
  beams: (ctx) => {
    for (let i = 0; i < 3; i++) for (let x = 0; x < SCENE_W; x++) px(ctx, x, 40 + i * 14 + Math.sin(x * 0.1 + i) * 2, 1, 1, 'rgba(159,216,255,0.7)');
  },
  dust: (ctx, rnd) => {
    for (let i = 0; i < 40; i++) px(ctx, rnd() * SCENE_W, 50 + rnd() * 58, 1, 1, 'rgba(232,230,245,0.5)');
  },
  flash: (ctx) => px(ctx, 0, 0, SCENE_W, SCENE_H, 'rgba(255,255,255,0.16)'),
  redwash: (ctx) => px(ctx, 0, 0, SCENE_W, SCENE_H, 'rgba(255,40,60,0.15)'),
  memory: (ctx) => {
    // Flashbacks: washed out, with scanlines.
    px(ctx, 0, 0, SCENE_W, SCENE_H, 'rgba(255,214,150,0.1)');
    for (let y = 0; y < SCENE_H; y += 3) px(ctx, 0, y, SCENE_W, 1, 'rgba(0,0,0,0.1)');
  },
  vignette: (ctx) => {
    for (let i = 0; i < 10; i++) {
      const a = 0.05 + i * 0.012;
      px(ctx, 0, 0, SCENE_W, 10 - i, `rgba(0,0,0,${a})`);
      px(ctx, 0, SCENE_H - 10 + i, SCENE_W, 10 - i, `rgba(0,0,0,${a})`);
    }
  },
};

// ---------- Rendering ----------

const cache = new Map();

// Draws a scene and returns a data URL for an <img>, cached by its description.
export function renderScene(scene) {
  const key = JSON.stringify(scene);
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const rnd = seeded(key);
  (BACKDROPS[scene.bg] ?? BACKDROPS.dark)(ctx, rnd);
  for (const [name, x, y, s] of scene.props ?? []) PROPS[name]?.(ctx, x, y, s, rnd);
  for (const f of (scene.fx ?? []).filter((f) => f === 'fog' || f === 'rifts')) FX[f](ctx, rnd);
  // Figures further back (higher up) are drawn first.
  for (const c of [...(scene.cast ?? [])].sort((a, b) => a[2] - b[2])) drawCast(ctx, c);
  for (const f of (scene.fx ?? []).filter((f) => f !== 'fog' && f !== 'rifts')) FX[f]?.(ctx, rnd);
  FX.vignette(ctx);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

// A speaker's face for the caption box: a person's head and shoulders, VEDA's core, or a screen.
export function portrait(speaker) {
  const key = `portrait|${speaker}`;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = 14;
  canvas.height = 14;
  const ctx = canvas.getContext('2d');
  px(ctx, 0, 0, 14, 14, '#1b1830');
  if (speaker === 'VEDA') {
    disc(ctx, 7, 7, 5, '#7fd6ff');
    disc(ctx, 7, 7, 2, '#e8ffff');
  } else if (speaker === 'Below' || speaker === 'Māyā') {
    disc(ctx, 7, 7, 5, '#e8e6f5');
    disc(ctx, 7, 7, 3, '#ff4fa8');
    disc(ctx, 7, 7, 1, '#140a24');
  } else {
    const id = Object.keys(LOOKS).find((k) => k === speaker.toLowerCase()) ?? Object.keys(PEOPLE).find((k) => PEOPLE[k].name.replace(/["']/g, '').split(' ').includes(speaker));
    drawHuman(ctx, id ?? 'scientist', 7, 19, { bust: true });
  }
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}
