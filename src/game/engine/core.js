// Board queries and the basic effects every rule is built from:
// damage, death, push/pull and plain movement.
import { BUMP_DAMAGE, FALLEN_REFUND_RATE, FIELD_RADIUS } from '../constants.js';
import { ENEMIES } from '../data/enemies.js';
import { DIFFICULTIES } from '../difficulty.js';
import { PEOPLE } from '../data/people.js';
import { TERRAIN } from '../data/terrain.js';
import { distance, neighbors, samePos, step } from '../hex.js';

export { step };

// ---------- Board queries ----------

export const inBounds = (s, p) => p.col >= 0 && p.row >= 0 && p.col < s.w && p.row < s.h;
export const tileAt = (s, p) => s.tiles[p.row * s.w + p.col];
export const terrainAt = (s, p) => TERRAIN[tileAt(s, p).t];
export const unitAt = (s, p) =>
  s.units.find((u) => (u.col === p.col && u.row === p.row) || u.footprint?.some((f) => f.col === p.col && f.row === p.row));
export const unitById = (s, uid) => s.units.find((u) => u.uid === uid);
export const afgOf = (s) => s.units.find((u) => u.side === 'afg');
export const clonesOf = (s) => s.units.filter((u) => u.side === 'clone');
export const enemiesOf = (s) => s.units.filter((u) => u.side === 'enemy');

export function fieldActive(s) {
  const afg = afgOf(s);
  return Boolean(afg && !s.collapsed && afg.hp > 0);
}

// Inside the field: no shifts, no spawns, no distortion powers.
// Meera's Stretch moves the field 2 tiles one way for a turn (Stretch II keeps the old area too).
export function inField(s, p) {
  if (!fieldActive(s)) return false;
  const afg = afgOf(s);
  // Lena's Contract shrinks the field; her Linger keeps the old area steady for a turn.
  const radius = s.contract ? 1 : s.fieldRadius ?? FIELD_RADIUS;
  if (s.linger && distance(s.linger, p) <= radius) return true;
  if (s.stretch) {
    if (distance(step(afg, s.stretch.dir, 2), p) <= radius) return true;
    if (!s.stretch.keep) return false;
  }
  return distance(afg, p) <= radius;
}

// Stabilised against shifts and spawns: in the field or next to an Anchor Pylon.
// Rifts are never stable, not even inside the field. A Personal Anchor steadies the ground around Meera.
export function isStabilised(s, p) {
  if (inBounds(s, p) && tileAt(s, p).t === 'rift') return false;
  if (inField(s, p)) return true;
  return s.units.some((u) => (u.kind === 'pylon' && distance(u, p) <= 1) || (u.anchor && distance(u, p) <= u.anchor));
}

export function blocksMovement(s, p) {
  if (!inBounds(s, p)) return true;
  return blocksAt(s, p);
}

// Blocking terrain, including blast doors while they are shut.
export const blocksAt = (s, p) => Boolean(terrainAt(s, p).blocks || tileAt(s, p).closed);

export const hasMutation = (s, id) => s.mutations.includes(id);

export function isFlying(u) {
  return Boolean(u.flying);
}

export function log(s, text) {
  s.log.push({ turn: s.turn, text });
}

// ---------- Statuses ----------

// Rooted units can't move on their next turn (or, with `now`, this turn).
export function root(s, unit, now = false) {
  if (!unit || unit.side === 'afg' || unit.static) return;
  unit.rootedUntil = Math.max(unit.rootedUntil ?? 0, now ? s.turn : s.turn + 1);
}
export const isRooted = (s, unit) => (unit.rootedUntil ?? 0) >= s.turn;

// Poison: 1 damage at the end of each turn, for `turns` turns.
export function poison(s, unit, turns = 2) {
  if (!unit || unit.side === 'afg' || unit.static) return;
  unit.poison = Math.max(unit.poison ?? 0, turns);
}

// A spore pod bursts: it becomes ground and poisons everything next to it.
export function burstSpore(s, p) {
  tileAt(s, p).t = 'ground';
  log(s, 'A spore pod bursts!');
  for (const n of neighbors(p)) if (inBounds(s, n)) poison(s, unitAt(s, n));
}

// Whatever happens when a unit arrives on a tile, however it got there.
export function enterTile(s, unit, p) {
  if (unit.hp <= 0 || !s.units.includes(unit)) return;
  if (tileAt(s, p).t === 'vines' && !isFlying(unit)) {
    root(s, unit);
    log(s, `${nameOf(unit)} is caught in the vines.`);
  }
  const trap = (s.traps ?? []).find((t) => t.col === p.col && t.row === p.row);
  if (trap && unit.side === 'enemy') {
    s.traps = s.traps.filter((t) => t !== trap);
    root(s, unit);
    unit.disoriented = true;
    log(s, `${nameOf(unit)} springs a snare mine.`);
  }
}

// ---------- Damage and death ----------

export function damage(s, unit, amount, cause = 'attack', { fromEnemy = false } = {}) {
  if (!unit || unit.hp <= 0) return;
  if (unit.shielded) {
    unit.shielded = false;
    log(s, `${nameOf(unit)}'s shield absorbs the hit.`);
    return;
  }
  if (unit.side === 'afg' && s.contract) {
    log(s, 'The contracted field shields the AFG.');
    return;
  }
  const guard = ENEMIES[unit.kind]?.shieldedBy;
  if (unit.side === 'enemy' && guard && s.units.some((u) => u.kind === guard)) {
    log(s, `The firewall absorbs the hit on ${nameOf(unit)}.`);
    return;
  }
  let dmg = amount;
  // Story difficulty: enemy attacks on the squad's side hit 1 softer, never below 1.
  if (fromEnemy && unit.side !== 'enemy') dmg = Math.max(1, dmg + (DIFFICULTIES[s.difficulty]?.enemyDamage ?? 0));
  if (unit.marked) dmg += 1;
  dmg += bossStat(unit, 'cracked', 0); // a boss whose shell broke in its last phase
  if (unit.braced && !(fromEnemy && hasMutation(s, 'braceBreaker'))) dmg -= unit.braced === 2 ? 2 : 1;
  if (unit.armor) dmg -= unit.armor;
  // The Heart is only vulnerable once the field reaches its centre.
  if (ENEMIES[unit.kind]?.fieldArmor && !inField(s, unit)) dmg -= ENEMIES[unit.kind].fieldArmor;
  if (unit.side === 'enemy' && hasMutation(s, 'fieldHardened') && inField(s, unit)) dmg -= 1;
  if (dmg <= 0) return;

  unit.hp -= dmg;
  unit.disoriented = true;
  unit.revealed = true;
  log(s, `${nameOf(unit)} takes ${dmg} damage${cause === 'attack' ? '' : ` (${cause})`}.`);
  if (unit.side === 'clone') s.track.cloneDamaged = true;
  if (unit.side === 'enemy' && ENEMIES[unit.kind]?.sporesWhenHit) {
    log(s, `${nameOf(unit)} bursts with spores.`);
    for (const n of neighbors(unit)) if (inBounds(s, n)) poison(s, unitAt(s, n));
  }
  if (unit.hp <= 0) kill(s, unit, cause);
  else checkBossPhase(s, unit);
}

// Bosses break into a new phase at set HP (ENEMIES[kind].bossPhases). Breaking one makes the
// boss reel, so the attacks it was about to make this turn are lost. The battlefield
// changes are applied by turn.js, which registers itself here because it can spawn units.
let phaseHandler = () => {};
export const onBossPhase = (fn) => {
  phaseHandler = fn;
};

function checkBossPhase(s, unit) {
  const phases = ENEMIES[unit.kind]?.bossPhases;
  if (!phases || unit.side !== 'enemy') return;
  let reached = 0;
  phases.forEach((p, i) => {
    if (unit.hp <= phaseHp(unit, p)) reached = i + 1;
  });
  if (reached <= (unit.phase ?? 0)) return;
  unit.phase = reached;
  unit.intents = [];
  const p = phases[reached - 1];
  log(s, `${nameOf(unit)} reels! ${p.name}: ${p.text}`);
  phaseHandler(s, unit, p);
}

// The HP a boss phase starts at. Difficulty scales a boss's health, and its phases with it.
export const phaseHp = (unit, p) => Math.round(p.at * (unit.bossScale ?? 1));

// A boss's current value for a phase-dependent stat (beams, drags, lasers...).
export const bossStat = (unit, key, base) => ENEMIES[unit.kind]?.bossPhases?.[(unit.phase ?? 0) - 1]?.[key] ?? base;

export function kill(s, unit, cause) {
  if (unit.side === 'afg') {
    unit.hp = 0;
    if (!s.collapsed) {
      s.collapsed = true;
      s.rebuild = 0;
      log(s, 'The AFG is destroyed. The field collapses!');
    }
    return;
  }

  const wasInField = inField(s, unit);
  // With Dr. Hale deployed, a clone at 0 HP is Downed for a turn instead of dying (falls and shifts still kill).
  const hale = s.units.some((u) => u.side === 'clone' && u !== unit && u.hp > 0 && PEOPLE[u.person].passive === 'downed');
  if (unit.side === 'clone' && hale && !unit.downed && cause !== 'chasm' && cause !== 'shift') {
    unit.hp = 0;
    unit.downed = s.turn + 1;
    log(s, `${PEOPLE[unit.person].name} is Downed. Revive them by the end of next turn.`);
    return;
  }
  s.units = s.units.filter((u) => u !== unit);

  if (unit.side === 'clone') {
    const person = PEOPLE[unit.person];
    const full = person.reprint + (unit.spent ?? 0);
    s.deposits.push({ col: unit.col, row: unit.row, kind: 'fallen', person: unit.person, value: Math.floor(full * FALLEN_REFUND_RATE), full });
    s.track.deaths.push({ person: unit.person, cause });
    log(s, `${person.name} is dead (${cause}).`);
    return;
  }

  if (unit.side === 'enemy') {
    if (unit.objId) s.track.killed.push(unit.objId);
    s.stats.kills = (s.stats.kills ?? 0) + 1;
    if (ENEMIES[unit.kind]?.boss) s.track.bossKills = [...(s.track.bossKills ?? []), { kind: unit.kind, phase: unit.phase ?? 0 }];
    if (unit.recoverable && unit.person) {
      if (cause === 'chasm' || terrainAt(s, unit).chasm) log(s, `${nameOf(unit)}'s remains are lost to the chasm.`);
      else s.deposits.push({ col: unit.col, row: unit.row, kind: 'remains', person: unit.person });
    }
    if (cause === 'shift') s.stats.shiftKills += 1;
    if (cause === 'chasm') s.stats.chasmKills += 1;
    if (cause === 'shift' || cause === 'chasm') s.track.shiftKills += 1;
    if (wasInField) s.stats.fieldKills += 1;
    log(s, ENEMIES[unit.kind]?.boss ? `${nameOf(unit)} falls!` : `${nameOf(unit)} destroyed.`);
    if (ENEMIES[unit.kind]?.shatters) {
      log(s, 'The Shardback shatters!');
      for (const n of neighbors(unit)) damage(s, unitAt(s, n), 1, 'shatter');
    }
    return;
  }

  if (unit.objId) s.track.lost.push(unit.objId);
  log(s, `${nameOf(unit)} destroyed.`);
}

export function nameOf(unit) {
  if (unit.side === 'clone') return PEOPLE[unit.person].name;
  if (unit.side === 'afg') return 'AFG';
  if (unit.kind === 'hollowed' && unit.person) return `Hollowed ${PEOPLE[unit.person]?.name ?? ''}`.trim();
  return unit.name ?? ENEMIES[unit.kind]?.name ?? unit.kind;
}

// ---------- Displacement ----------

export function isPushable(s, unit) {
  if (unit.side === 'afg' || unit.unpushable || unit.static) return false;
  if (unit.side === 'clone' && PEOPLE[unit.person].passive === 'unpushable') return false;
  return true;
}

// Push a unit up to `dist` tiles in `dir`. Obstacles, map edges and other units
// stop it and deal bump damage; chasms swallow ground units.
export function push(s, unit, dir, dist = 1, by = null) {
  if (!unit || !isPushable(s, unit)) return;
  // A Glitch's scramble zone sends pushes the other way.
  if ((s.scrambles ?? []).some((z) => distance(z, unit) <= 1)) {
    dir = (dir + 3) % 6;
    log(s, `The scramble field reverses the push on ${nameOf(unit)}.`);
  }
  if (unit.side === 'enemy' && hasMutation(s, 'rootedClaws') && !unit.rootedUsed) {
    unit.rootedUsed = true;
    log(s, `${nameOf(unit)} digs in its rooted claws.`);
    return;
  }
  if (by?.side === 'clone' && unit.side === 'enemy') s.stats.pushes += 1;
  unit.disoriented = true;

  for (let i = 0; i < dist; i++) {
    const next = step(unit, dir);
    if (!inBounds(s, next) || blocksAt(s, next)) {
      if (inBounds(s, next) && tileAt(s, next).t === 'spire') {
        tileAt(s, next).t = 'ground';
        log(s, 'A crystal spire shatters.');
      }
      if (inBounds(s, next) && tileAt(s, next).t === 'spore') burstSpore(s, next);
      damage(s, unit, BUMP_DAMAGE, 'bump');
      return;
    }
    const other = unitAt(s, next);
    if (other) {
      damage(s, unit, BUMP_DAMAGE, 'bump');
      damage(s, other, BUMP_DAMAGE, 'bump');
      return;
    }
    if (terrainAt(s, next).chasm && !isFlying(unit)) {
      if (unit.side === 'enemy' && hasMutation(s, 'sureFooted') && !unit.clung) {
        unit.clung = true;
        log(s, `${nameOf(unit)} clings to the chasm's edge.`);
        return;
      }
      unit.col = next.col;
      unit.row = next.row;
      log(s, `${nameOf(unit)} falls into a chasm.`);
      kill(s, unit, 'chasm');
      return;
    }
    unit.col = next.col;
    unit.row = next.row;
    if (terrainAt(s, next).damage) damage(s, unit, terrainAt(s, next).damage, 'sludge');
    if (unit.hp <= 0) return;
    enterTile(s, unit, next);
    if (tileAt(s, next).t === 'vines' && !isFlying(unit)) return; // vines stop the slide
  }
}

// Pull a unit along `dir` (toward the puller) until it is adjacent to `anchor` or blocked.
export function pull(s, unit, dir, anchor, by = null) {
  if (!unit || !isPushable(s, unit)) return;
  const dist = distance(unit, anchor) - 1;
  if (dist <= 0) return;
  if (by?.side === 'clone' && unit.side === 'enemy') {
    s.stats.pulls += 1;
    if (hasMutation(s, 'barbed')) damage(s, by, 1, 'barbs');
  }
  push(s, unit, dir, dist, null);
}

// Voluntary movement: no bump effects, just end-of-move hazards.
export function moveUnit(s, unit, to) {
  unit.col = to.col;
  unit.row = to.row;
  const t = terrainAt(s, to);
  if (t.chasm && !isFlying(unit)) kill(s, unit, 'chasm');
  else if (t.damage) damage(s, unit, t.damage, 'sludge');
  enterTile(s, unit, to);
}

export function swapUnits(a, b) {
  const pos = { col: a.col, row: a.row };
  a.col = b.col;
  a.row = b.row;
  b.col = pos.col;
  b.row = pos.row;
}

// ---------- Pathfinding ----------

// Movement costs for a unit: Map of tile index -> cost, for tiles it can end on.
export function reachable(s, unit, maxCost) {
  const surefoot = unit.side === 'clone' && PEOPLE[unit.person].passive === 'surefoot';
  const startIdx = unit.row * s.w + unit.col;
  const best = new Map([[startIdx, 0]]);
  const queue = [{ col: unit.col, row: unit.row, cost: 0 }];

  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const n of neighbors(cur)) {
      if (!inBounds(s, n)) continue;
      const t = terrainAt(s, n);
      // Phasing enemies pass through walls and units while they are in the fog.
      const phase = unit.side === 'enemy' && ENEMIES[unit.kind]?.phases && !inField(s, n);
      if ((blocksAt(s, n) && !phase) || (t.chasm && !isFlying(unit))) continue;
      const occupant = unitAt(s, n);
      if (occupant && occupant.side !== unit.side && !phase) continue;
      const cost = cur.cost + (t.cost === 2 && !surefoot ? 2 : 1);
      if (cost > maxCost) continue;
      const idx = n.row * s.w + n.col;
      if (best.has(idx) && best.get(idx) <= cost) continue;
      best.set(idx, cost);
      queue.push({ col: n.col, row: n.row, cost });
    }
  }

  best.delete(startIdx);
  for (const idx of [...best.keys()]) {
    const p = { col: idx % s.w, row: Math.floor(idx / s.w) };
    if (unitAt(s, p) || blocksAt(s, p)) best.delete(idx);
  }
  return best;
}

export const idxToPos = (s, idx) => ({ col: idx % s.w, row: Math.floor(idx / s.w) });
export const posToIdx = (s, p) => p.row * s.w + p.col;
export { samePos };
