// Visual effects for the board, worked out by comparing each new state with the one
// before it: sliding movement, hit flashes, damage numbers, particles, rings and shakes.
// Like the sound, this means effects always match what actually happened.
import { ENEMIES } from '../game/data/enemies.js';
import { PEOPLE } from '../game/data/people.js';
import { drawEllipse, drawNumber, TW, unitCenter, unitSprite } from './board.js';

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const MOVE_MS = 170;
const FLASH_MS = 180;
const FLOAT_MS = 750;
const FALL_MS = 380;
const FADE_IN_MS = 260;

const ease = (t) => 1 - (1 - t) ** 3;

export function createVfx() {
  let tweens = new Map(); // uid -> { from, to, start, dur }
  let flashes = new Map(); // uid -> until
  let fadeIns = new Map(); // uid -> start
  let particles = [];
  let floats = [];
  let rings = [];
  let ghosts = []; // removed units still being drawn (falling into a chasm)
  let shake = { until: 0, mag: 0 };
  let screenFlash = null; // { start, dur, colour }: the whole board flashes

  const still = reducedMotion();

  function burst(now, x, y, colours, { count = 10, speed = 60, up = 40, gravity = 160, life = 450, size = 2 } = {}) {
    const n = still ? Math.ceil(count / 2) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.6 - up * (0.5 + Math.random()),
        g: gravity,
        colour: colours[i % colours.length],
        size: Math.random() < 0.3 ? size + 1 : size,
        start: now,
        life: life * (0.7 + Math.random() * 0.6),
      });
    }
  }

  function quake(now, ms, mag) {
    if (still) return;
    if (now + ms > shake.until) shake = { until: now + ms, mag: Math.max(mag, now < shake.until ? shake.mag : 0) };
  }

  const colourOf = (u) => {
    if (u.side === 'clone') return [PEOPLE[u.person]?.accent ?? '#e8eef8', '#e8eef8', '#9aa3b5'];
    if (u.side === 'enemy') return ['#ff5a5a', '#7a6596', '#4a3b63'];
    if (u.side === 'afg') return ['#7fd6ff', '#e8eef8'];
    return ['#ffd65c', '#9aa3b5'];
  };

  // Compare two states and start the effects for whatever changed.
  function diff(prev, next, now) {
    if (!prev || !next || prev.missionId !== next.missionId) return;
    const before = new Map(prev.units.map((u) => [u.uid, u]));
    const after = new Map(next.units.map((u) => [u.uid, u]));

    for (const [uid, u] of after) {
      const p = before.get(uid);
      const to = unitCenter(next, u);
      if (!p) {
        // Arrived: spawned enemies rise out of purple wisps.
        if (u.side === 'enemy') {
          fadeIns.set(uid, now);
          burst(now, to.x, to.y - 6, ['#c99bff', '#ff4fa8', '#6b3fa0'], { count: 14, speed: 30, up: 70, gravity: -20, life: 600 });
        }
        continue;
      }
      const from = unitCenter(prev, p);
      if (p.col !== u.col || p.row !== u.row) {
        const far = Math.hypot(to.x - from.x, to.y - from.y) > TW * 3.2;
        if (far || still) {
          // Teleports and warps: a puff at each end instead of a slide.
          burst(now, from.x, from.y - 6, ['#c99bff', '#e8eef8'], { count: 8, speed: 35, up: 30, life: 350 });
          burst(now, to.x, to.y - 6, ['#c99bff', '#e8eef8'], { count: 8, speed: 35, up: 30, life: 350 });
        } else {
          tweens.set(uid, { from, to, start: now, dur: MOVE_MS });
          burst(now + MOVE_MS, to.x, to.y + 3, ['#8e8aa8', '#6b6688'], { count: 5, speed: 25, up: 10, gravity: 60, life: 300 });
        }
      }
      if (u.hp < p.hp) {
        const dmg = p.hp - u.hp;
        flashes.set(uid, now + FLASH_MS);
        floats.push({ text: `-${dmg}`, x: to.x, y: to.y - 30, start: now, colour: '#ff5a5a' });
        burst(now, to.x, to.y - 8, ['#ffffff', '#ff9a3d', '#9aa3b5'], { count: 8, speed: 70, up: 30, life: 380 });
        if (dmg >= 2 || u.side === 'afg') quake(now, 160, dmg >= 3 ? 3 : 2);
      } else if (u.hp > p.hp) {
        floats.push({ text: `+${u.hp - p.hp}`, x: to.x, y: to.y - 30, start: now, colour: '#6be3a4' });
        burst(now, to.x, to.y - 8, ['#6be3a4', '#e8eef8'], { count: 8, speed: 25, up: 50, gravity: -30, life: 500 });
      }
      if ((u.phase ?? 0) > (p.phase ?? 0)) {
        // A boss breaking into a new phase: a red shockwave and a heavy shake.
        rings.push({ x: to.x, y: to.y, start: now, dur: 700, r0: 10, r1: 90, colour: '#ff4a4a' });
        rings.push({ x: to.x, y: to.y, start: now + 150, dur: 600, r0: 6, r1: 60, colour: '#ffd65c' });
        burst(now, to.x, to.y - 16, ['#ff4a4a', '#ff9a3d', '#ffffff', '#6b1f2e'], { count: 40, speed: 120, up: 60, life: 900, size: 3 });
        screenFlash = { start: now, dur: 350, colour: '#ff3b3b' };
        quake(now, 700, 5);
      }
      if (p.side === 'clone' && u.side === 'enemy') {
        burst(now, to.x, to.y - 8, ['#b06cff', '#ff4fff', '#3a2d52'], { count: 22, speed: 60, up: 40, life: 700 });
        quake(now, 220, 2);
      }
    }

    for (const [uid, p] of before) {
      if (after.has(uid)) continue;
      const at = unitCenter(prev, p);
      const tile = next.tiles[p.row * next.w + p.col];
      if (ENEMIES[p.kind]?.boss) {
        const body = [p, ...(p.footprint ?? [])];
        body.forEach((b, i) => {
          const c = unitCenter(prev, b);
          const when = now + i * 140;
          burst(when, c.x, c.y - 10, ['#ffffff', '#fff3b8', '#ff9a3d', '#ff4a4a', '#47425f'], { count: 26, speed: 110, up: 70, life: 800, size: 3 });
          rings.push({ x: c.x, y: c.y, start: when, dur: 500, r0: 4, r1: 34, colour: '#ff9a3d' });
        });
        rings.push({ x: at.x, y: at.y, start: now + body.length * 140, dur: 900, r0: 10, r1: 130, colour: '#ffffff' });
        burst(now + body.length * 140, at.x, at.y - 20, ['#ffffff', '#ffd65c', '#c99bff'], { count: 60, speed: 150, up: 90, gravity: 60, life: 1400, size: 3 });
        screenFlash = { start: now + body.length * 140, dur: 600, colour: '#ffffff' };
        quake(now, 1400, 6);
      } else if (tile?.t === 'chasm' && !p.flying) {
        ghosts.push({ unit: p, x: at.x, y: at.y, start: now });
        burst(now, at.x, at.y, ['#6b6688', '#3e3a55'], { count: 8, speed: 30, up: 10, gravity: 120, life: 400 });
      } else {
        burst(now, at.x, at.y - 8, colourOf(p), { count: 18, speed: 85, up: 50, life: 600, size: 2 });
        rings.push({ x: at.x, y: at.y + 2, start: now, dur: 320, r0: 4, r1: 18, colour: colourOf(p)[0] });
        quake(now, 180, 2);
      }
    }

    // Terrain changes.
    for (let i = 0; i < next.tiles.length; i++) {
      const a = prev.tiles[i];
      const b = next.tiles[i];
      if (!a || !b) continue;
      const pos = { col: i % next.w, row: Math.floor(i / next.w) };
      if (a.t === b.t && (a.ore ?? 0) === (b.ore ?? 0)) continue;
      const c = unitCenter(next, pos);
      if (b.t === 'chasm' && a.t !== 'chasm') {
        burst(now, c.x, c.y, ['#8e8aa8', '#6b6688', '#47425f'], { count: 16, speed: 50, up: 30, gravity: 140, life: 550 });
        quake(now, 300, 2);
      } else if (b.t === 'rock' && a.t !== 'rock') {
        burst(now, c.x, c.y - 4, ['#9893b5', '#6b6688'], { count: 12, speed: 45, up: 80, gravity: 220, life: 500 });
        quake(now, 150, 1);
      } else if (b.t === 'sludge' && a.t !== 'sludge') {
        burst(now, c.x, c.y, ['#8d6bbb', '#c9a0f0', '#4a3368'], { count: 10, speed: 35, up: 50, gravity: 200, life: 450 });
      } else if (a.t === 'spire' && b.t !== 'spire') {
        burst(now, c.x, c.y - 14, ['#d9f7ff', '#6fd0f5', '#2f78b0'], { count: 18, speed: 80, up: 60, gravity: 200, life: 600 });
      } else if ((a.t === 'ore' && b.t !== 'ore') || (a.t === 'ore' && (b.ore ?? 0) < (a.ore ?? 0))) {
        burst(now, c.x, c.y - 4, ['#fff3b8', '#ffd65c', '#ff9f2a'], { count: 12, speed: 40, up: 60, gravity: 90, life: 550 });
        floats.push({ text: '+1', x: c.x, y: c.y - 22, start: now, colour: '#ffd65c' });
      }
    }

    // Bombs that went off.
    for (const b of prev.bombs) {
      if (next.bombs.some((x) => x.col === b.col && x.row === b.row)) continue;
      const c = unitCenter(next, b);
      rings.push({ x: c.x, y: c.y, start: now, dur: 380, r0: 4, r1: 30, colour: '#ff9a3d' });
      burst(now, c.x, c.y - 4, ['#fff3b8', '#ff9a3d', '#ff4a4a', '#47425f'], { count: 24, speed: 110, up: 50, life: 600 });
      quake(now, 300, 3);
    }

    // The field going down.
    if (!prev.collapsed && next.collapsed) {
      const afg = next.units.find((u) => u.side === 'afg');
      if (afg) {
        const c = unitCenter(next, afg);
        rings.push({ x: c.x, y: c.y, start: now, dur: 600, r0: 10, r1: 70, colour: '#7fd6ff' });
      }
      quake(now, 450, 3);
    }
  }

  // Per-unit drawing adjustments for the board renderer.
  function anim(now) {
    const offsets = new Map();
    for (const [uid, t] of tweens) {
      const k = Math.min(1, (now - t.start) / t.dur);
      if (k >= 1) {
        tweens.delete(uid);
        continue;
      }
      const e = ease(k);
      offsets.set(uid, { dx: (t.from.x - t.to.x) * (1 - e), dy: (t.from.y - t.to.y) * (1 - e) - Math.sin(e * Math.PI) * 3 });
    }
    const flash = new Set();
    for (const [uid, until] of flashes) {
      if (now > until) flashes.delete(uid);
      else if (Math.floor((until - now) / 60) % 2 === 0) flash.add(uid);
    }
    const alpha = new Map();
    for (const [uid, start] of fadeIns) {
      const k = (now - start) / FADE_IN_MS;
      if (k >= 1) fadeIns.delete(uid);
      else alpha.set(uid, Math.max(0.05, k));
    }
    return { offsets, flash, alpha };
  }

  function shakeOffset(now) {
    if (now >= shake.until) return { x: 0, y: 0 };
    return { x: Math.round((Math.random() * 2 - 1) * shake.mag), y: Math.round((Math.random() * 2 - 1) * shake.mag) };
  }

  // Particles, rings, falling units and floating numbers, drawn over the board.
  function draw(ctx, now) {
    ghosts = ghosts.filter((g) => now - g.start < FALL_MS);
    for (const g of ghosts) {
      const k = (now - g.start) / FALL_MS;
      const img = unitSprite(g.unit);
      const scale = 1 - k * 0.8;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      ctx.globalAlpha = 1 - k * 0.6;
      ctx.drawImage(img, Math.round(g.x - w / 2), Math.round(g.y + 6 - h + k * 10), w, h);
      ctx.globalAlpha = 1;
    }

    rings = rings.filter((r) => now - r.start < r.dur);
    for (const r of rings) {
      if (now < r.start) continue;
      const k = (now - r.start) / r.dur;
      const radius = Math.round(r.r0 + (r.r1 - r.r0) * ease(k));
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = r.colour;
      drawEllipse(ctx, r.x, r.y, radius, Math.max(2, Math.round(radius * 0.55)), false);
      ctx.globalAlpha = 1;
    }

    particles = particles.filter((p) => now - p.start < p.life);
    for (const p of particles) {
      const t = (now - p.start) / 1000;
      if (t < 0) continue;
      const x = p.x + p.vx * t;
      const y = p.y + p.vy * t + 0.5 * p.g * t * t;
      ctx.globalAlpha = Math.min(1, 1.4 - (now - p.start) / p.life);
      ctx.fillStyle = p.colour;
      ctx.fillRect(Math.round(x), Math.round(y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    floats = floats.filter((f) => now - f.start < FLOAT_MS);
    for (const f of floats) {
      const k = (now - f.start) / FLOAT_MS;
      const pop = k < 0.15 ? -4 * (k / 0.15) : -4 - 16 * ease((k - 0.15) / 0.85);
      ctx.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
      drawNumber(ctx, f.text, f.x, f.y + pop, f.colour);
      ctx.globalAlpha = 1;
    }

    if (screenFlash && now >= screenFlash.start) {
      const k = (now - screenFlash.start) / screenFlash.dur;
      if (k >= 1) screenFlash = null;
      else if (!still) {
        ctx.globalAlpha = 0.55 * (1 - k);
        ctx.fillStyle = screenFlash.colour;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.globalAlpha = 1;
      }
    }
  }

  function active(now) {
    return tweens.size > 0 || flashes.size > 0 || fadeIns.size > 0 || particles.length > 0 || floats.length > 0 || rings.length > 0 || ghosts.length > 0 || Boolean(screenFlash) || now < shake.until;
  }

  return { diff, anim, draw, shakeOffset, active };
}
