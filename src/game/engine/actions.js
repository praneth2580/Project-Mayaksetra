// Player actions during the player phase, plus outcome previews.
import { neighbors } from '../hex.js';
import { afgOf, blocksAt, enterTile, fieldActive, inBounds, isRooted, log, nameOf, posToIdx, push, reachable, terrainAt, unitAt, unitById } from './core.js';
import { SKILLS, skillsFor } from './skills.js';
import { checkOver } from './turn.js';

export function moveTargets(s, unit) {
  if (unit.side !== 'clone' || unit.moved || s.phase !== 'player' || isRooted(s, unit) || unit.hp <= 0) return new Map();
  return reachable(s, unit, unit.move);
}

export function skillTargets(s, unit, skillId) {
  if (unit.side !== 'clone' || unit.acted || s.phase !== 'player' || unit.hp <= 0) return [];
  if ((unit.jammedUntil ?? 0) >= s.turn && !SKILLS[skillId].universal) return []; // jammed by a Glitch
  if (!skillsFor(unit).includes(skillId)) return [];
  return SKILLS[skillId].targets(s, unit);
}

export function afgTargets(s) {
  if ((s.afgMoved && !(s.afgExtra > 0)) || !fieldActive(s) || s.phase !== 'player') return [];
  const afg = afgOf(s);
  const ok = (p) => inBounds(s, p) && !unitAt(s, p) && !blocksAt(s, p) && !terrainAt(s, p).chasm;
  const near = neighbors(afg).filter(ok).map(({ col, row }) => ({ col, row }));
  if (!s.afgUpgrades?.includes('treads')) return near;
  // Overdrive Treads: a second step from any free first step.
  const out = [...near];
  for (const p of near) {
    for (const q of neighbors(p)) {
      if (!ok(q) || (q.col === afg.col && q.row === afg.row) || out.some((o) => o.col === q.col && o.row === q.row)) continue;
      out.push({ col: q.col, row: q.row });
    }
  }
  return out;
}

// Repulsor Coil: once per mission, push every adjacent enemy away from the AFG.
export function canRepulse(s) {
  return s.phase === 'player' && s.repulsorLeft > 0 && fieldActive(s);
}

const has = (list, p) => list.some((t) => t.col === p.col && t.row === p.row);

// Each action returns a new state, or null if the action isn't allowed.
export function applyAction(state, action) {
  const s = structuredClone(state);
  if (s.phase !== 'player') return null;

  if (action.type === 'move') {
    const unit = unitById(s, action.uid);
    if (!unit || !moveTargets(s, unit).has(posToIdx(s, action.to))) return null;
    unit.col = action.to.col;
    unit.row = action.to.row;
    unit.moved = true;
    const t = terrainAt(s, unit);
    if (t.damage) {
      unit.hp -= t.damage;
      if (unit.hp <= 0) {
        unit.hp = 1; // can't walk to your own death; sludge leaves you at 1 HP
      }
    }
    enterTile(s, unit, unit);
  } else if (action.type === 'skill') {
    const unit = unitById(s, action.uid);
    if (!unit || !has(skillTargets(s, unit, action.skill), action.target)) return null;
    SKILLS[action.skill].apply(s, unit, action.target);
    unit.acted = true;
    if (unit.person) s.stats.actions[unit.person] = (s.stats.actions[unit.person] ?? 0) + 1;
    s.stats.skills = s.stats.skills ?? {};
    s.stats.skills[action.skill] = (s.stats.skills[action.skill] ?? 0) + 1;
  } else if (action.type === 'afg') {
    if (!has(afgTargets(s), action.to)) return null;
    const afg = afgOf(s);
    afg.col = action.to.col;
    afg.row = action.to.row;
    if (s.afgMoved) s.afgExtra -= 1; // an Overclocked extra move
    s.afgMoved = true;
  } else if (action.type === 'repulse') {
    if (!canRepulse(s)) return null;
    s.repulsorLeft = 0;
    const afg = afgOf(s);
    for (const n of neighbors(afg)) {
      const e = inBounds(s, n) ? unitAt(s, n) : null;
      if (e?.side === 'enemy') push(s, e, n.dir, 1, null);
    }
    log(s, 'The AFG repulsor fires.');
  } else {
    return null;
  }

  checkOver(s);
  return s;
}

// Simulate an action and describe what changes: moves, damage, deaths.
export function previewAction(state, action) {
  const after = applyAction(state, action);
  if (!after) return null;
  const changes = [];
  for (const before of state.units) {
    const now = after.units.find((u) => u.uid === before.uid);
    if (!now) {
      changes.push({ uid: before.uid, from: before, died: true, label: nameOf(before) });
      continue;
    }
    if (now.col !== before.col || now.row !== before.row) changes.push({ uid: before.uid, from: before, to: now, moved: true });
    if (now.hp < before.hp) changes.push({ uid: before.uid, at: now, damage: before.hp - now.hp, dies: now.hp <= 0 });
    if (now.hp > before.hp) changes.push({ uid: before.uid, at: now, heal: now.hp - before.hp });
  }
  return { after, changes };
}
