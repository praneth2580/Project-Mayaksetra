// What an enemy's announced attack will do, computed from where the enemy
// stands *now*. Moving an enemy moves its attack, which is the core of the
// displacement puzzle. Used both to draw intents and to resolve them.
import { ENEMIES } from '../data/enemies.js';
import { step } from '../hex.js';
import { inBounds, inField, terrainAt, unitAt } from './core.js';

export function intentEffect(s, enemy, intent) {
  const fromFog = !inField(s, enemy);

  switch (intent.type) {
    case 'melee':
    case 'crush': {
      const p = step(enemy, intent.dir);
      const unit = inBounds(s, p) ? unitAt(s, p) : null;
      return { tiles: [p], hits: unit ? [{ unit, damage: intent.damage }] : [] };
    }

    case 'charge': {
      const path = [];
      let end = { col: enemy.col, row: enemy.row };
      for (let i = 1; i <= 12; i++) {
        const p = step(enemy, intent.dir, i);
        if (!inBounds(s, p)) return { tiles: path, hits: [], end, blocker: 'edge' };
        const t = terrainAt(s, p);
        if (t.blocks) return { tiles: path, hits: [], end, blocker: terrainAtName(s, p) };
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
        if (!inBounds(s, p) || terrainAt(s, p).blocks) break;
        path.push(p);
        if (inField(s, p)) return { tiles: path, hits: [], fizzle: p };
        const unit = unitAt(s, p);
        if (unit) return { tiles: path, hits: [{ unit, damage: intent.damage }] };
      }
      return { tiles: path, hits: [] };
    }

    case 'beam': {
      if (!fromFog) return { tiles: [], hits: [], powerless: true };
      const path = [];
      const hits = [];
      for (let i = 1; i <= 20; i++) {
        const p = step(enemy, intent.dir, i);
        if (!inBounds(s, p) || terrainAt(s, p).blocks) break;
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
