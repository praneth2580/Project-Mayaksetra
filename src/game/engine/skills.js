// Clone skills. Each skill lists valid target tiles and applies its effect.
// All effects are deterministic, so the UI can preview them by simulation.
import { AFG_REBUILD_ACTIONS } from '../constants.js';
import { PEOPLE } from '../data/people.js';
import { has } from '../data/upgrades.js';
import { dirTo, distance, neighbors, opposite, step, DIRS } from '../hex.js';
import { ENEMIES } from '../data/enemies.js';
import {
  afgOf,
  blocksAt,
  enterTile,
  isStabilised,
  clonesOf,
  damage,
  fieldActive,
  root,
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
import { resolveShift } from './turn.js';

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
    if (!inBounds(s, p) || blocksAt(s, p)) return null;
    const unit = unitAt(s, p);
    if (unit) return { unit, dist: i, pos: p };
  }
  return null;
}

const isFree = (s, p) => inBounds(s, p) && !blocksAt(s, p) && !unitAt(s, p);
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
      for (const e of enemiesOf(s)) {
        if (distance(e, t) > radius) continue;
        e.disoriented = true;
        e.revealed = true;
      }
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

  // ---------- Act 2 people ----------
  grapple: {
    name: 'Grapple',
    text: 'Straight line, range 2-4 (crosses chasms): pull a small unit to you, or pull yourself up to a wall or a big enemy.',
    targets: (s, u) => DIRS.map((_, dir) => grappleLine(s, u, dir)).filter(Boolean).map((g) => g.pos),
    apply(s, u, t) {
      const g = DIRS.map((_, dir) => grappleLine(s, u, dir)).find((x) => x && x.pos.col === t.col && x.pos.row === t.row);
      if (g.pullUnit) pull(s, g.pullUnit, opposite(g.dir), u, u);
      else moveUnit(s, u, step(u, g.dir, g.dist - 1));
    },
  },
  snareMine: {
    name: 'Snare Mine',
    text: 'Range 2: hide a mine on an empty tile. The first enemy to step on it is Rooted and Disoriented.',
    targets: (s, u) => tilesWithin(s, u, has(u, 'snareMine2') ? 3 : 2).filter((p) => isStandable(s, p) && !s.traps.some((t) => t.col === p.col && t.row === p.row)),
    apply(s, u, t) {
      s.traps.push({ col: t.col, row: t.row, kind: 'snare' });
    },
  },
  hammer: {
    name: 'Hammer',
    text: 'Adjacent unit: 3 damage. No push.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p) && unitAt(s, p).side !== 'afg'),
    apply(s, u, t) {
      damage(s, unitAt(s, t), has(u, 'hammer2') ? 4 : 3);
    },
  },
  taunt: {
    name: 'Taunt',
    text: 'Adjacent enemies turn their attacks on you.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      const reach = has(u, 'taunt2') ? 2 : 1;
      for (const e of enemiesOf(s)) {
        const d = distance(e, u);
        const dir = dirTo(e, u);
        if (d > reach || dir < 0) continue;
        for (const intent of e.intents ?? []) {
          if (intent.type === 'spores') intent.at = { col: u.col, row: u.row };
          else if (intent.dir !== undefined && !intent.from && (d === 1 || intent.type !== 'melee')) intent.dir = dir;
        }
        log(s, `${nameOf(e)} turns on ${nameOf(u)}.`);
      }
    },
  },
  barricade: {
    name: 'Barricade',
    text: 'Straight line, range 2: raise a 2-tile rock wall across the line.',
    targets: (s, u) => tilesWithin(s, u, 2).filter((p) => dirTo(u, p) >= 0 && isStandable(s, p)),
    apply(s, u, t) {
      const d = dirTo(u, t);
      const wall = [t, step(t, (d + 2) % 6), ...(has(u, 'barricade2') ? [step(t, (d + 5) % 6)] : [])];
      for (const p of wall) if (isStandable(s, p)) tileAt(s, p).t = 'rock';
    },
  },
  turret: {
    name: 'Turret',
    text: 'Range 2: build a 2 HP turret. It hits the nearest enemy within 3 for 1 damage at the end of each turn. One at a time.',
    targets: (s, u) => tilesWithin(s, u, 2).filter((p) => isStandable(s, p)),
    apply(s, u, t) {
      s.units = s.units.filter((x) => !(x.kind === 'turret' && x.builder === u.uid));
      const hp = has(u, 'turret2') ? 3 : 2;
      s.units.push({ uid: s.nextUid++, side: 'neutral', kind: 'turret', name: 'Turret', builder: u.uid, col: t.col, row: t.row, hp, maxHp: hp, static: true });
    },
  },
  overclock: {
    name: 'Overclock',
    text: 'The AFG may move one more tile this turn. Costs 1 fuel.',
    targets: (s, u) => (fieldActive(s) && (has(u, 'overclock2') || s.fuel > 1) ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      s.afgExtra = (s.afgExtra ?? 0) + 1;
      if (!has(u, 'overclock2')) s.fuel -= 1;
      log(s, 'The AFG\'s motors scream. It can move again.');
    },
  },
  repulse: {
    name: 'Repulse',
    text: 'The AFG pushes every adjacent enemy away by 1, from anywhere on the map.',
    targets: (s, u) => (afgOf(s)?.hp > 0 ? [{ col: afgOf(s).col, row: afgOf(s).row }] : []),
    apply(s, u) {
      for (const n of neighbors(afgOf(s))) {
        const e = inBounds(s, n) ? unitAt(s, n) : null;
        if (e?.side !== 'enemy') continue;
        if (has(u, 'repulse2')) damage(s, e, 1);
        if (s.units.includes(e)) push(s, e, n.dir, 1, u);
      }
      log(s, 'The AFG\'s repulsor fires.');
    },
  },
  cleanseWave: {
    name: 'Cleanse Wave',
    text: 'You and allies within 2: -1 corruption, poison cured.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      for (const c of clonesOf(s).filter((x) => distance(x, u) <= 2)) {
        c.corruption = Math.max(0, c.corruption - (has(u, 'cleanseWave2') ? 2 : 1));
        c.poison = 0;
      }
    },
  },
  stabilise: {
    name: 'Stabilise',
    text: 'Range 3: cancel one forecast shift.',
    targets: (s, u) => s.forecasts.filter((f) => distance(f, u) <= (has(u, 'stabilise2') ? 5 : 3)).map((f) => ({ col: f.col, row: f.row })),
    apply(s, u, t) {
      s.forecasts = s.forecasts.filter((f) => !(f.col === t.col && f.row === t.row));
      log(s, 'Amara steadies the ground. The shift is cancelled.');
    },
  },
  salvage: {
    name: 'Salvage',
    text: 'Strip a wreck or scrap pile on or next to you for its full value, even in the fog.',
    targets: (s, u) => s.deposits.filter((d) => d.kind !== 'remains' && distance(d, u) <= (has(u, 'salvage2') ? 2 : 1)).map((d) => ({ col: d.col, row: d.row })),
    apply(s, u, t) {
      const d = s.deposits.find((x) => x.col === t.col && x.row === t.row && x.kind !== 'remains');
      s.deposits = s.deposits.filter((x) => x !== d);
      const value = d.full ?? d.value;
      s.track.oreMined += value;
      log(s, `Nell salvages ${value} ore.`);
    },
  },
  refuel: {
    name: 'Refuel',
    text: 'Next to the AFG: feed it 2 ore mined this mission for +1 fuel. Restarts a field that ran dry.',
    targets: (s, u) => (s.track.oreMined >= 2 && afgOf(s)?.hp > 0 ? adjacent(s, u).filter((p) => unitAt(s, p)?.side === 'afg') : []),
    apply(s, u) {
      s.track.oreMined -= 2;
      s.fuel += has(u, 'refuel2') ? 2 : 1;
      if (s.collapsed && afgOf(s).hp > 0) {
        s.collapsed = false;
        log(s, 'Fresh ore in the tanks. The field returns!');
      } else log(s, 'Nell feeds ore into the AFG.');
    },
  },
  stretch: {
    name: 'Stretch',
    text: 'Pick a direction: until the end of the turn, the field reaches 2 tiles further that way and pulls back on the other side.',
    targets: (s, u) => (fieldActive(s) && !s.stretch ? neighbors(afgOf(s)).filter((p) => inBounds(s, p)).map(({ col, row }) => ({ col, row })) : []),
    apply(s, u, t) {
      s.stretch = { dir: dirTo(afgOf(s), t), keep: has(u, 'stretch2') };
      log(s, 'Meera bends the field.');
    },
  },
  personalAnchor: {
    name: 'Personal Anchor',
    text: 'Until the end of the turn, the ground within 1 of you is stable, even in the fog: no shifts, no spawns, no corruption.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      u.anchor = has(u, 'personalAnchor2') ? 2 : 1;
    },
  },
  cleave: {
    name: 'Cleave',
    text: 'Sweep the three tiles in front of you: 1 damage each, pushed away.',
    targets: (s, u) => adjacent(s, u).filter((p) => cleaveArc(s, u, p.dir).some((q) => unitAt(s, q) && unitAt(s, q).side !== 'afg')).map(({ col, row }) => ({ col, row })),
    apply(s, u, t) {
      const d = dirTo(u, t);
      const hits = [-1, 0, 1].map((k) => ({ dir: (d + k + 6) % 6 })).map((h) => ({ ...h, unit: unitAt(s, step(u, h.dir)) })).filter((h) => h.unit && h.unit.side !== 'afg' && h.unit !== u);
      for (const h of hits) {
        damage(s, h.unit, has(u, 'cleave2') ? 2 : 1);
        if (s.units.includes(h.unit)) push(s, h.unit, h.dir, 1, u);
      }
    },
  },
  bulwark: {
    name: 'Bulwark',
    text: 'You and adjacent allies take 1 less damage until your next turn.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      u.braced = has(u, 'bulwark2') ? 2 : 1;
      for (const c of clonesOf(s)) if (c !== u && distance(c, u) === 1) c.braced = Math.max(c.braced || 0, 1);
    },
  },
  pinShot: {
    name: 'Pin Shot',
    text: 'Straight line, range 2-5: 1 damage, and the target is Rooted.',
    targets: (s, u) =>
      DIRS.map((_, dir) => firstInLine(s, u, dir, 5))
        .filter((hit) => hit && hit.dist >= 2 && hit.unit.side !== 'afg')
        .map((hit) => hit.pos),
    apply(s, u, t) {
      const target = unitAt(s, t);
      damage(s, target, has(u, 'pinShot2') ? 2 : 1);
      if (s.units.includes(target)) root(s, target);
    },
  },
  kickOff: {
    name: 'Kick-off',
    text: 'Kick an adjacent unit 1 tile away and spring up to 2 tiles back the other way.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p) && isPushable(s, unitAt(s, p))),
    apply(s, u, t) {
      const d = dirTo(u, t);
      push(s, unitAt(s, t), d, has(u, 'kickOff2') ? 2 : 1, u);
      let land = null;
      for (const n of [1, 2]) {
        const p = step(u, opposite(d), n);
        if (!isStandable(s, p)) break;
        land = p;
      }
      if (land) moveUnit(s, u, land);
    },
  },

  // ---------- Act 3 people ----------
  faultLine: {
    name: 'Fault Line',
    text: 'Pick a direction: every unit in the 3-tile line that way is shoved 1 tile sideways.',
    targets: (s, u) => adjacent(s, u).map(({ col, row }) => ({ col, row })),
    apply(s, u, t) {
      const d = dirTo(u, t);
      const side = (d + 1) % 6;
      const hit = [1, 2, 3].map((n) => unitAt(s, step(u, d, n))).filter((x) => x && x !== u && x.side !== 'afg');
      for (const x of hit) {
        if (has(u, 'faultLine2')) damage(s, x, 1);
        if (s.units.includes(x)) push(s, x, side, 1, u);
      }
    },
  },
  tremor: {
    name: 'Tremor',
    text: 'A forecast shift within 2 happens right now.',
    targets: (s, u) => s.forecasts.filter((f) => distance(f, u) <= (has(u, 'tremor2') ? 3 : 2)).map((f) => ({ col: f.col, row: f.row })),
    apply(s, u, t) {
      const f = s.forecasts.find((x) => x.col === t.col && x.row === t.row);
      s.forecasts = s.forecasts.filter((x) => x !== f);
      log(s, 'Kenji sets the fault off early.');
      resolveShift(s, f);
    },
  },
  mark: {
    name: 'Mark',
    text: 'An enemy within 3 takes 1 extra damage from every hit this turn.',
    targets: (s, u) => enemiesOf(s).filter((e) => distance(e, u) <= (has(u, 'mark2') ? 5 : 3)).map((e) => ({ col: e.col, row: e.row })),
    apply(s, u, t) {
      unitAt(s, t).marked = true;
    },
  },
  deepForecast: {
    name: 'Deep Forecast',
    text: 'See next turn\'s shifts and spawns now, and reveal invisible enemies within 4.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      s.deepForecast = true;
      for (const e of enemiesOf(s)) if (has(u, 'deepForecast2') || distance(e, u) <= 4) e.revealed = true;
    },
  },
  revive: {
    name: 'Revive',
    text: 'Bring a Downed ally next to you back at 1 HP.',
    targets: (s, u) => clonesOf(s).filter((c) => c.hp <= 0 && distance(c, u) === 1).map((c) => ({ col: c.col, row: c.row })),
    apply(s, u, t) {
      const ally = unitAt(s, t);
      ally.hp = has(u, 'revive2') ? 2 : 1;
      ally.downed = false;
      log(s, `${nameOf(ally)} is back on their feet.`);
    },
  },
  adrenaline: {
    name: 'Adrenaline',
    text: 'An ally within 2 who has already moved may move again.',
    targets: (s, u) => clonesOf(s).filter((c) => c !== u && c.moved && c.hp > 0 && distance(c, u) <= (has(u, 'adrenaline2') ? 3 : 2)).map((c) => ({ col: c.col, row: c.row })),
    apply(s, u, t) {
      unitAt(s, t).moved = false;
    },
  },
  edgePulse: {
    name: 'Edge Pulse',
    text: 'Every enemy standing on the field\'s edge is pushed 1 tile out.',
    targets: (s, u) => (fieldActive(s) ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      const afg = afgOf(s);
      for (const e of enemiesOf(s)) {
        if (!inField(s, e) || neighbors(e).every((n) => !inBounds(s, n) || inField(s, n))) continue;
        const out = neighbors(e).filter((n) => inBounds(s, n) && !inField(s, n)).sort((a, b) => distance(b, afg) - distance(a, afg))[0];
        if (!out) continue;
        if (has(u, 'edgePulse2')) damage(s, e, 1);
        if (s.units.includes(e)) push(s, e, out.dir, 1, u);
      }
    },
  },
  seal: {
    name: 'Seal',
    text: 'Until your next turn, no enemy can walk or blink into the field.',
    targets: (s, u) => (fieldActive(s) ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      s.sealUntil = s.turn + (has(u, 'seal2') ? 2 : 1);
      log(s, 'Kofi seals the field.');
    },
  },
  linger: {
    name: 'Linger',
    text: 'Until the end of the turn, the ground where the field started this turn stays stable, wherever the AFG goes.',
    targets: (s, u) => (fieldActive(s) && s.afgStart ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      s.linger = { ...s.afgStart };
      if (has(u, 'linger2')) for (const c of clonesOf(s)) if (distance(c, s.linger) <= (s.fieldRadius ?? 2)) c.braced = Math.max(c.braced || 0, 1);
    },
  },
  contract: {
    name: 'Contract',
    text: 'Until the end of the turn, the field shrinks to 1 tile around the AFG, but nothing can damage the AFG.',
    targets: (s, u) => (fieldActive(s) ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      s.contract = true;
      if (has(u, 'contract2')) afgOf(s).hp = Math.min(afgOf(s).maxHp, afgOf(s).hp + 1);
      log(s, 'Lena pulls the field in tight.');
    },
  },
  blink: {
    name: 'Blink',
    text: 'Fog only: teleport to a fog tile within 4.',
    fogOnly: true,
    targets: (s, u) => (inField(s, u) ? [] : tilesWithin(s, u, has(u, 'blink2') ? 5 : 4).filter((p) => isStandable(s, p) && !inField(s, p))),
    apply(s, u, t) {
      moveUnit(s, u, t);
    },
  },
  riftStrike: {
    name: 'Rift Strike',
    text: 'Fog only: an enemy in the fog within 3 takes 2 damage.',
    fogOnly: true,
    targets: (s, u) => (inField(s, u) ? [] : enemiesOf(s).filter((e) => !inField(s, e) && distance(e, u) <= 3).map((e) => ({ col: e.col, row: e.row }))),
    apply(s, u, t) {
      damage(s, unitAt(s, t), has(u, 'riftStrike2') ? 3 : 2);
    },
  },
  callShift: {
    name: 'Call Shift',
    text: 'Call a collapse onto an unstable tile within 3. It happens at the end of this turn.',
    targets: (s, u) => tilesWithin(s, u, has(u, 'callShift2') ? 4 : 3).filter((p) => !isStabilised(s, p) && !terrainAt(s, p).chasm && !s.forecasts.some((f) => f.col === p.col && f.row === p.row)),
    apply(s, u, t) {
      s.forecasts.push({ type: 'collapse', col: t.col, row: t.row });
      log(s, 'Arjun calls a shift.');
    },
  },
  redirect: {
    name: 'Redirect',
    text: 'Change a forecast shift within 4: collapse → corrode → upheaval → mend → collapse.',
    targets: (s, u) => s.forecasts.filter((f) => f.type !== 'warp' && distance(f, u) <= (has(u, 'redirect2') ? 6 : 4)).map((f) => ({ col: f.col, row: f.row })),
    apply(s, u, t) {
      const f = s.forecasts.find((x) => x.col === t.col && x.row === t.row && x.type !== 'warp');
      const order = ['collapse', 'corrode', 'upheaval', 'mend'];
      f.type = order[(order.indexOf(f.type) + 1) % order.length];
      if (f.type === 'upheaval') f.dir = f.dir ?? 0;
    },
  },
  cloak: {
    name: 'Cloak',
    text: 'Until your next turn, enemies won\'t aim at you.',
    targets: (s, u) => [{ col: u.col, row: u.row }],
    apply(s, u) {
      u.cloakUntil = s.turn + 1;
      if (has(u, 'cloak2')) u.moved = false;
    },
  },
  sabotage: {
    name: 'Sabotage',
    text: 'An adjacent machine, nest or structure takes 3 damage.',
    targets: (s, u) => adjacent(s, u).filter((p) => {
      const x = unitAt(s, p);
      return x && x.side === 'enemy' && (x.static || ENEMIES[x.kind]?.tier === 'machine');
    }),
    apply(s, u, t) {
      damage(s, unitAt(s, t), has(u, 'sabotage2') ? 4 : 3);
    },
  },
  plantLure: {
    name: 'Plant Lure',
    text: 'Range 3: plant a decoy. Enemies would rather hit it than anything else. One at a time.',
    targets: (s, u) => tilesWithin(s, u, 3).filter((p) => isStandable(s, p)),
    apply(s, u, t) {
      s.units = s.units.filter((x) => !(x.kind === 'lure' && x.builder === u.uid));
      const hp = has(u, 'plantLure2') ? 2 : 1;
      s.units.push({ uid: s.nextUid++, side: 'neutral', kind: 'lure', name: 'Lure', builder: u.uid, col: t.col, row: t.row, hp, maxHp: hp, static: true });
    },
  },
  cut: {
    name: 'Cut',
    text: 'Adjacent: 2 damage, or 4 if the target is Disoriented.',
    targets: (s, u) => adjacent(s, u).filter((p) => unitAt(s, p) && unitAt(s, p).side !== 'afg'),
    apply(s, u, t) {
      const x = unitAt(s, t);
      damage(s, x, (x.disoriented ? 4 : 2) + (has(u, 'cut2') ? 1 : 0));
    },
  },
  survey: {
    name: 'Survey',
    text: 'Once per mission: find a small ore vein (1 ore) in a plain tile within 2.',
    targets: (s, u) => (u.surveyed ? [] : tilesWithin(s, u, 2).filter((p) => tileAt(s, p).t === 'ground' && !unitAt(s, p))),
    apply(s, u, t) {
      u.surveyed = true;
      Object.assign(tileAt(s, t), { t: 'ore', ore: has(u, 'survey2') ? 2 : 1 });
      log(s, 'Baba finds a seam nobody else would have seen.');
    },
  },
  cleanCut: {
    name: 'Clean Cut',
    text: 'Mine the ore under you without wounding the planet. Must be inside the field.',
    targets: (s, u) => (inField(s, u) && tileAt(s, u).t === 'ore' ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      mineOre(s, tileAt(s, u), has(u, 'cleanCut2') ? 2 : 1, 0);
      log(s, 'A clean cut. The ground barely notices.');
    },
  },
  deepDrill: {
    name: 'Deep Drill',
    text: 'Drill out the vein under you for 3 ore. Planet Wound +2. Must be inside the field.',
    targets: (s, u) => (inField(s, u) && tileAt(s, u).t === 'ore' ? [{ col: u.col, row: u.row }] : []),
    apply(s, u) {
      mineOre(s, tileAt(s, u), has(u, 'deepDrill2') ? 4 : 3, 2, true);
      log(s, 'The deep drill screams. So does something below.');
    },
  },
  blastMine: {
    name: 'Blast Mine',
    text: 'Blow up an adjacent vein: 2 ore, Planet Wound +1, and 2 damage to everything next to it.',
    targets: (s, u) => adjacent(s, u).filter((p) => tileAt(s, p).t === 'ore'),
    apply(s, u, t) {
      mineOre(s, tileAt(s, t), 2, 1, true);
      log(s, 'The vein goes up in a shower of ore.');
      for (const n of neighbors(t)) if (inBounds(s, n) && unitAt(s, n) !== u) damage(s, unitAt(s, n), has(u, 'blastMine2') ? 3 : 2, 'blast');
    },
  },

  // ---------- Act 4 ----------
  decoy: {
    name: 'Decoy',
    text: 'Fog only: leave a copy of yourself on a fog tile within 3. Enemies aim at it until it fades next turn.',
    fogOnly: true,
    targets: (s, u) => (inField(s, u) ? [] : tilesWithin(s, u, 3).filter((p) => isStandable(s, p) && !inField(s, p))),
    apply(s, u, t) {
      const hp = has(u, 'decoy2') ? 2 : 1;
      s.units.push({ uid: s.nextUid++, side: 'neutral', kind: 'lure', name: 'Decoy', col: t.col, row: t.row, hp, maxHp: hp, static: true, expires: s.turn + 1 });
    },
  },
  realitySwap: {
    name: 'Reality Swap',
    text: 'Fog only: trade places with any unit in the fog within 4.',
    fogOnly: true,
    targets: (s, u) =>
      inField(s, u)
        ? []
        : s.units.filter((x) => x !== u && !x.static && !x.footprint && x.side !== 'afg' && !inField(s, x) && distance(x, u) <= (has(u, 'realitySwap2') ? 6 : 4)).map((x) => ({ col: x.col, row: x.row })),
    apply(s, u, t) {
      const other = unitAt(s, t);
      swapUnits(u, other);
      enterTile(s, u, u);
      enterTile(s, other, other);
      if (other.side === 'enemy') other.disoriented = true;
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
          log(s, `Recovered ${deposit.value} ore from ${deposit.person ? `${PEOPLE[deposit.person].name}'s remains` : 'the scrap'}.`);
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

// Take ore out of a vein: `amount` ore and `wound` Planet Wound. `all` empties the vein.
function mineOre(s, tile, amount, wound, all = false) {
  tile.ore = all ? 0 : tile.ore - 1;
  if (tile.ore <= 0) {
    tile.t = 'ground';
    tile.mined = true;
  }
  s.track.oreMined += amount;
  s.track.wound += wound;
}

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

// Grapple: the first thing along a line, 2-4 tiles away (chasms don't stop the line).
function grappleLine(s, u, dir) {
  const range = has(u, 'grapple2') ? 5 : 4;
  for (let i = 1; i <= range; i++) {
    const p = step(u, dir, i);
    if (!inBounds(s, p)) return null;
    const unit = unitAt(s, p);
    const wall = blocksAt(s, p);
    if (!unit && !wall) continue;
    if (i < 2) return null;
    if (unit && unit.side === 'afg') return null;
    const small = unit && isPushable(s, unit) && !unit.footprint;
    if (!small && terrainAt(s, step(u, dir, i - 1)).chasm) return null;
    return { dir, dist: i, pos: { col: p.col, row: p.row }, pullUnit: small ? unit : null };
  }
  return null;
}

const cleaveArc = (s, u, d) => [-1, 0, 1].map((k) => step(u, (d + k + 6) % 6)).filter((p) => inBounds(s, p));

function chargeEnd(s, u, dir) {
  let end = { col: u.col, row: u.row };
  let moved = 0;
  for (let i = 1; i <= 6; i++) {
    const p = step(u, dir, i);
    if (!inBounds(s, p) || blocksAt(s, p) || terrainAt(s, p).chasm) return { end, moved, hit: null };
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
