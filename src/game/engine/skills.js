// Clone skills. Each skill lists valid target tiles and applies its effect.
// All effects are deterministic, so the UI can preview them by simulation.
import { AFG_REBUILD_ACTIONS } from '../constants.js';
import { PEOPLE } from '../data/people.js';
import { has } from '../data/upgrades.js';
import { dirTo, distance, neighbors, opposite, step, DIRS } from '../hex.js';
import {
  afgOf,
  clonesOf,
  damage,
  enemiesOf,
  inBounds,
  inField,
  isPushable,
  kill,
  log,
  moveUnit,
  nameOf,
  pull,
  push,
  swapUnits,
  terrainAt,
  tileAt,
  unitAt,
} from './core.js';

// ---------- Targeting helpers ----------

function tilesWithin(s, u, range, { min = 1 } = {}) {
  const out = [];
  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const d = distance(u, { col, row });
      if (d >= min && d <= range) out.push({ col, row });
    }
  }
  return out;
}

const adjacent = (s, u) => neighbors(u).filter((p) => inBounds(s, p));

// First unit along a straight line, stopping at blocking terrain.
function firstInLine(s, from, dir, maxRange) {
  for (let i = 1; i <= maxRange; i++) {
    const p = step(from, dir, i);
    if (!inBounds(s, p) || terrainAt(s, p).blocks) return null;
    const unit = unitAt(s, p);
    if (unit) return { unit, dist: i, pos: p };
  }
  return null;
}

const isFree = (s, p) => inBounds(s, p) && !terrainAt(s, p).blocks && !unitAt(s, p);
const isStandable = (s, p) => isFree(s, p) && !terrainAt(s, p).chasm;

// ---------- Skills ----------

export const SKILLS = {
  slam: {
    name: 'Slam',
    text: 'Adjacent unit: 2 damage, push 1.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p) && unitAt(s, p).side !== 'afg'),
    apply(s, u, t) {
      const target = unitAt(s, t);
      const dir = dirTo(u, t);
      damage(s, target, 2);
      if (target.hp > 0) push(s, target, dir, has(u, 'slam2') ? 2 : 1, u);
    },
  },
  brace: {
    name: 'Brace',
    text: 'Take 1 less damage until your next turn.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      u.braced = has(u, 'brace2') ? 2 : 1;
    },
  },
  tether: {
    name: 'Tether',
    text: 'Straight line, range 2-4: 1 damage and pull the target to you.',
    targets: (s, u) =>
      DIRS.map((_, dir) => firstInLine(s, u, dir, has(u, 'tether2') ? 5 : 4))
        .filter((hit) => hit && hit.dist >= 2 && hit.unit.side !== 'afg')
        .map((hit) => hit.pos),
    apply(s, u, t) {
      const target = unitAt(s, t);
      const dir = opposite(dirTo(u, t));
      damage(s, target, 1);
      if (target.hp > 0) pull(s, target, dir, u, u);
    },
  },
  flare: {
    name: 'Flare',
    text: 'Range 3: enemies on and around the tile become Disoriented (they can\'t dodge shifts).',
    targets: (s, u) => tilesWithin(s, u, 3, { min: 0 }),
    apply(s, u, t) {
      const radius = has(u, 'flare2') ? 2 : 1;
      for (const e of enemiesOf(s)) if (distance(e, t) <= radius) e.disoriented = true;
      log(s, 'A flare bursts. Nearby enemies are Disoriented.');
    },
  },
  anchorSpike: {
    name: 'Anchor Spike',
    text: 'Range 2: place a pylon. It stops shifts and spawns on its tile and next to it for 2 turns.',
    targets: (s, u) => tilesWithin(s, u, 2).filter((p) => isStandable(s, p)),
    apply(s, u, t) {
      s.units.push({ uid: s.nextUid++, side: 'neutral', kind: 'pylon', name: 'Anchor Pylon', col: t.col, row: t.row, hp: 1, maxHp: 1, static: true, pylonTurns: has(u, 'anchorSpike2') ? 3 : 2 });
    },
  },
  repair: {
    name: 'Repair',
    text: 'Adjacent AFG: +1 HP. Rebuilds a destroyed AFG twice as fast.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p)?.side === 'afg' && (s.collapsed ? s.fuel > 0 : unitAt(s, p).hp < unitAt(s, p).maxHp)),
    apply(s, u) {
      if (s.collapsed) rebuildAFG(s, AFG_REBUILD_ACTIONS);
      else afgOf(s).hp = Math.min(afgOf(s).maxHp, afgOf(s).hp + (has(u, 'repair2') ? 2 : 1));
    },
  },
  patch: {
    name: 'Patch',
    text: 'Self or adjacent ally: +2 HP, remove 2 corruption.',
    targets: (s, u) => clonesOf(s).filter((c) => distance(c, u) <= 1).map((c) => ({ col: c.col, row: c.row })),
    apply(s, u, t) {
      const ally = unitAt(s, t);
      const better = has(u, 'patch2');
      ally.hp = Math.min(ally.maxHp, ally.hp + (better ? 3 : 2));
      ally.corruption = better ? 0 : Math.max(0, ally.corruption - 2);
    },
  },
  swap: {
    name: 'Swap',
    text: 'Trade places with an ally within 3.',
    targets: (s, u) => clonesOf(s).filter((c) => c !== u && distance(c, u) <= (has(u, 'swap2') ? 4 : 3)).map((c) => ({ col: c.col, row: c.row })),
    apply(s, u, t) {
      swapUnits(u, unitAt(s, t));
    },
  },
  shockwave: {
    name: 'Shockwave',
    text: 'Every adjacent unit: 1 damage, pushed away.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      for (const n of neighbors(u)) {
        const target = inBounds(s, n) ? unitAt(s, n) : null;
        if (!target || target.side === 'afg') continue;
        damage(s, target, has(u, 'shockwave2') ? 2 : 1);
        if (target.hp > 0) push(s, target, n.dir, 1, u);
      }
    },
  },
  groundPound: {
    name: 'Ground Pound',
    text: 'An empty adjacent tile becomes rock.',
    targets: (s, u) => (has(u, 'groundPound2') ? tilesWithin(s, u, 2) : adjacent(s, u)).filter((p) => isFree(s, p)),
    apply(s, u, t) {
      tileAt(s, t).t = 'rock';
    },
  },
  hurl: {
    name: 'Hurl',
    text: 'Throw an adjacent unit 2 tiles further away.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p) && isPushable(s, unitAt(s, p))),
    apply(s, u, t) {
      const target = unitAt(s, t);
      const dir = dirTo(u, t);
      const landing = (has(u, 'hurl2') ? [3, 2, 1] : [2, 1]).map((n) => step(t, dir, n)).find((p) => isFree(s, p));
      if (u.side === 'clone' && target.side === 'enemy') s.stats.pushes += 1;
      target.disoriented = true;
      if (!landing) {
        damage(s, target, 1, 'bump');
        return;
      }
      if (terrainAt(s, landing).chasm && target.side === 'enemy' && s.mutations.includes('sureFooted') && !target.clung) {
        target.clung = true;
        return;
      }
      target.col = landing.col;
      target.row = landing.row;
      if (terrainAt(s, landing).chasm && !target.flying) kill(s, target, 'chasm');
      else if (terrainAt(s, landing).damage) damage(s, target, 1, 'sludge');
    },
  },
  shoulderCharge: {
    name: 'Shoulder Charge',
    text: 'Dash in a straight line. Whatever you hit takes 1 damage and is pushed 1.',
    targets: (s, u) =>
      DIRS.map((_, dir) => chargeEnd(s, u, dir))
        .filter((c) => c.moved > 0 || c.hit)
        .map((c) => c.hit ?? c.end),
    apply(s, u, t) {
      const dir = DIRS.map((_, d) => d).find((d) => {
        const c = chargeEnd(s, u, d);
        const p = c.hit ?? c.end;
        return p.col === t.col && p.row === t.row;
      });
      const c = chargeEnd(s, u, dir);
      moveUnit(s, u, c.end);
      if (c.hit) {
        const target = unitAt(s, c.hit);
        damage(s, target, has(u, 'shoulderCharge2') ? 2 : 1);
        if (target?.hp > 0) push(s, target, dir, 1, u);
      }
    },
  },
  ricochet: {
    name: 'Ricochet',
    text: 'Straight line, range 4: 1 damage + push, then bounces to the nearest other enemy within 2.',
    targets: (s, u) =>
      DIRS.map((_, dir) => firstInLine(s, u, dir, 4))
        .filter((hit) => hit && hit.unit.side !== 'afg')
        .map((hit) => hit.pos),
    apply(s, u, t) {
      const first = unitAt(s, t);
      const dir = dirTo(u, t);
      // Choose every bounce target before anything moves.
      const chain = [first];
      let from = { col: t.col, row: t.row };
      for (let b = 0; b < (has(u, 'ricochet2') ? 2 : 1); b++) {
        const next = enemiesOf(s)
          .filter((e) => !chain.includes(e) && distance(e, from) <= 2)
          .sort((a, c) => distance(a, from) - distance(c, from))[0];
        if (!next) break;
        chain.push(next);
        from = { col: next.col, row: next.row };
      }
      damage(s, first, 1);
      if (first.hp > 0) push(s, first, dir, 1, u);
      let prev = { col: t.col, row: t.row };
      for (const e of chain.slice(1)) {
        const bounceDir = dirTo(prev, e);
        prev = { col: e.col, row: e.row };
        if (!s.units.includes(e)) continue;
        damage(s, e, 1);
        if (e.hp > 0 && bounceDir >= 0) push(s, e, bounceDir, 1, u);
      }
    },
  },
  vault: {
    name: 'Vault',
    text: 'Leap over an adjacent unit to the tile behind it.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p) && isStandable(s, step(p, dirTo(u, p)))).map((p) => step(p, dirTo(u, p))),
    apply(s, u, t) {
      const dir = dirTo(u, t);
      const over = dir >= 0 ? unitAt(s, step(u, dir)) : null;
      moveUnit(s, u, t);
      if (over?.side === 'enemy' && has(u, 'vault2')) damage(s, over, 1);
    },
  },
  charge: {
    name: 'Charge',
    text: 'Range 3: plant a bomb. Next turn it explodes before enemies attack: 2 damage, pushes neighbours away.',
    targets: (s, u) => tilesWithin(s, u, 3, { min: 0 }).filter((p) => !terrainAt(s, p).blocks && !s.bombs.some((b) => b.col === p.col && b.row === p.row)),
    apply(s, u, t) {
      s.bombs.push({ col: t.col, row: t.row, damage: has(u, 'charge2') ? 3 : 2 });
    },
  },
  demolish: {
    name: 'Demolish',
    text: 'Destroy an adjacent rock, spire or pylon.',
    targets: (s, u) => (has(u, 'demolish2') ? tilesWithin(s, u, 2) : adjacent(s, u)).filter((p) => ['rock', 'spire'].includes(tileAt(s, p).t) || unitAt(s, p)?.kind === 'pylon'),
    apply(s, u, t) {
      const pylon = unitAt(s, t);
      if (pylon?.kind === 'pylon') s.units = s.units.filter((x) => x !== pylon);
      else tileAt(s, t).t = 'ground';
    },
  },
  tow: {
    name: 'Tow',
    text: 'Pull an ally in a straight line within 3 to your side.',
    targets: (s, u) =>
      DIRS.map((_, dir) => firstInLine(s, u, dir, has(u, 'tow2') ? 4 : 3))
        .filter((hit) => hit && hit.dist >= 2 && hit.unit.side === 'clone')
        .map((hit) => hit.pos),
    apply(s, u, t) {
      pull(s, unitAt(s, t), opposite(dirTo(u, t)), u);
    },
  },
  shield: {
    name: 'Shield',
    text: 'Ally within 2 ignores the next damage.',
    targets: (s, u) => clonesOf(s).filter((c) => distance(c, u) <= 2).map((c) => ({ col: c.col, row: c.row })),
    apply(s, u, t) {
      unitAt(s, t).shielded = true;
      if (has(u, 'shield2')) unitAt(s, t).braced = 1;
    },
  },

  // Distortion power gained by Drifted clones. Fog only.
  riftBlink: {
    name: 'Rift Blink',
    text: 'Drifted power: move to a fog tile within 3. Only works in the fog.',
    fogOnly: true,
    targets: (s, u) => (inField(s, u) ? [] : tilesWithin(s, u, 3).filter((p) => isStandable(s, p) && !inField(s, p))),
    apply(s, u, t) {
      moveUnit(s, u, t);
    },
  },

  // ---------- Actions every clone has ----------
  mine: {
    name: 'Mine',
    text: 'Mine the ore or remains under you. Must be inside the field.',
    universal: true,
    targets(s, u) {
      if (!inField(s, u)) return [];
      const onOre = tileAt(s, u).t === 'ore';
      const onDeposit = s.deposits.some((d) => d.col === u.col && d.row === u.row);
      return onOre || onDeposit ? [{ col: u.col, row: u.row }] : [];
    },
    apply(s, u) {
      const deposit = s.deposits.find((d) => d.col === u.col && d.row === u.row);
      if (deposit) {
        s.deposits = s.deposits.filter((d) => d !== deposit);
        if (deposit.kind === 'remains') {
          s.track.recovered.push(deposit.person);
          log(s, `${PEOPLE[deposit.person].name}'s genetic template recovered.`);
        } else {
          s.track.oreMined += deposit.value;
          log(s, `Recovered ${deposit.value} ore from ${PEOPLE[deposit.person].name}'s remains.`);
        }
        return;
      }
      const tile = tileAt(s, u);
      tile.ore -= 1;
      if (tile.ore <= 0) {
        tile.t = 'ground';
        tile.mined = true;
      }
      s.track.oreMined += 1;
      s.track.wound += 1;
      log(s, 'Mined 1 ore. Somewhere beneath you, the planet flinches.');
    },
  },
  rebuild: {
    name: 'Rebuild AFG',
    text: 'Help rebuild the destroyed AFG (2 actions in total, Engineers count double). Needs fuel.',
    universal: true,
    targets: (s, u) => (s.collapsed && s.fuel > 0 ? adjacent(s, u).filter((p) => unitAt(s, p)?.side === 'afg') : []),
    apply(s, u) {
      rebuildAFG(s, PEOPLE[u.person].classId === 'engineer' ? AFG_REBUILD_ACTIONS : 1);
    },
  },
};

function rebuildAFG(s, amount) {
  s.rebuild += amount;
  if (s.rebuild >= AFG_REBUILD_ACTIONS) {
    s.collapsed = false;
    s.rebuild = 0;
    afgOf(s).hp = 1;
    log(s, 'The AFG hums back to life. The field returns!');
  } else {
    log(s, 'AFG rebuild in progress.');
  }
}

function chargeEnd(s, u, dir) {
  let end = { col: u.col, row: u.row };
  let moved = 0;
  for (let i = 1; i <= 6; i++) {
    const p = step(u, dir, i);
    if (!inBounds(s, p) || terrainAt(s, p).blocks || terrainAt(s, p).chasm) return { end, moved, hit: null };
    if (unitAt(s, p)) return { end, moved, hit: p };
    end = p;
    moved = i;
  }
  return { end, moved, hit: null };
}

// The skills a clone can use right now (its kit, Drifted power, universal actions).
export function skillsFor(unit) {
  const kit = [...PEOPLE[unit.person].skills];
  if (unit.drift) kit.push(unit.drift);
  return [...kit, 'mine', 'rebuild'];
}

export { nameOf };
