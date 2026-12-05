// What an enemy's announced attack will do, computed from where the enemy
// stands *now*. Moving an enemy moves its attack, which is the core of the
// displacement puzzle. Used both to draw intents and to resolve them.
import { ENEMIES } from '../data/enemies.js';
import { distance, neighbors, step } from '../hex.js';
import { inBounds, inField, terrainAt, unitAt } from './core.js';

// Blocking terrain, including shut blast doors.
const wall = (s, p) => Boolean(terrainAt(s, p).blocks || s.tiles[p.row * s.w + p.col].closed);

export function intentEffect(s, enemy, intent) {
  const fromFog = !inField(s, enemy);

  switch (intent.type) {
    case 'melee':
    case 'crush': {
      const p = step(intent.from ?? enemy, intent.dir);
      const unit = inBounds(s, p) ? unitAt(s, p) : null;
      if (unit === enemy) return { tiles: [], hits: [] };
      // Pack hunters bite harder when a packmate is next to the target.
      const pack = intent.pack && unit && s.units.some((o) => o !== enemy && o.kind === enemy.kind && distance(o, p) === 1) ? 1 : 0;
      return { tiles: [p], hits: unit ? [{ unit, damage: intent.damage + pack }] : [] };
    }

    case 'spores': {
      // Distortion power: a cloud lobbed onto a tile. It can't come down inside the field.
      if (!fromFog) return { tiles: [], hits: [], powerless: true };
      const at = intent.at;
      if (inField(s, at)) return { tiles: [at], hits: [], fizzle: at };
      const tiles = [at, ...neighbors(at).filter((n) => inBounds(s, n)).map(({ col, row }) => ({ col, row }))];
      const hits = tiles.map((t) => unitAt(s, t)).filter((u) => u && u.side !== 'afg' && !u.static).map((unit) => ({ unit, damage: 0, poison: 2 }));
      return { tiles, hits, area: true };
    }

    case 'drag': {
      // Vines from a huge rooted enemy: the first unit in the line is dragged back to it.
      if (!fromFog) return { tiles: [], hits: [], powerless: true };
      const path = [];
      for (let i = 2; i <= intent.range; i++) {
        const p = step(enemy, intent.dir, i);
        if (!inBounds(s, p) || wall(s, p)) break;
        path.push(p);
        if (inField(s, p)) return { tiles: path, hits: [], fizzle: p };
        const unit = unitAt(s, p);
        if (unit && unit !== enemy) return unit.side === 'enemy' ? { tiles: path, hits: [] } : { tiles: path, hits: [{ unit, damage: intent.damage, drag: i - 2 }] };
      }
      return { tiles: path, hits: [] };
    }

    case 'charge': {
      const path = [];
      let end = { col: enemy.col, row: enemy.row };
      for (let i = 1; i <= 12; i++) {
        const p = step(enemy, intent.dir, i);
        if (!inBounds(s, p)) return { tiles: path, hits: [], end, blocker: 'edge' };
        const t = terrainAt(s, p);
        if (wall(s, p)) return { tiles: path, hits: [], end, blocker: terrainAtName(s, p) };
        if (t.chasm) return { tiles: path, hits: [], end, blocker: null };
        const unit = unitAt(s, p);
        if (unit) {
          path.push(p);
          return { tiles: path, hits: [{ unit, damage: intent.damage }], end };
        }
        path.push(p);
        end = p;
      }
      return { tiles: path, hits: [], end };
    }

    case 'bolt': {
      // Distortion power: only from the fog, and it fizzles at the field edge.
      if (!fromFog) return { tiles: [], hits: [], powerless: true };
      const path = [];
      for (let i = 1; i <= intent.range; i++) {
        const p = step(enemy, intent.dir, i);
        if (!inBounds(s, p) || wall(s, p)) break;
        path.push(p);
        if (inField(s, p)) return { tiles: path, hits: [], fizzle: p };
        const unit = unitAt(s, p);
        if (unit) return { tiles: path, hits: [{ unit, damage: intent.damage }] };
      }
      return { tiles: path, hits: [] };
    }

    case 'laser': {
      // Old human tech: a physical beam that stops at the first thing it hits, field or not.
      const path = [];
      for (let i = 1; i <= intent.range; i++) {
        const p = step(intent.from ?? enemy, intent.dir, i);
        if (!inBounds(s, p) || wall(s, p)) break;
        path.push(p);
        const unit = unitAt(s, p);
        if (unit && unit !== enemy) return { tiles: path, hits: [{ unit, damage: intent.damage }] };
      }
      return { tiles: path, hits: [] };
    }

    case 'beam': {
      if (!fromFog) return { tiles: [], hits: [], powerless: true };
      const path = [];
      const hits = [];
      for (let i = 1; i <= 20; i++) {
        const p = step(enemy, intent.dir, i);
        if (!inBounds(s, p) || wall(s, p)) break;
        if (inField(s, p)) return { tiles: path, hits, fizzle: p };
        path.push(p);
        const unit = unitAt(s, p);
        if (unit && unit.side !== 'enemy') hits.push({ unit, damage: intent.damage });
      }
      return { tiles: path, hits };
    }

    default:
      return { tiles: [], hits: [] };
  }
}

function terrainAtName(s, p) {
  return s.tiles[p.row * s.w + p.col].t;
}

// Which attack an enemy uses from a given position.
export function attackFor(s, enemy, pos = enemy) {
  const def = ENEMIES[enemy.kind].attack;
  if (!def) return null;
  if (def.type === 'bolt' && inField(s, pos)) return def.fallback;
  return def;
}
