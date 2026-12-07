// Mission setup, enemy planning, end-of-turn resolution and objectives.
// Resolution order (docs/02_core_rules.md): bombs, enemy attacks, reality
// shifts, spawns, fuel, corruption; then the enemy phase for the next turn.
import { AFG_MAX_HP, CORRUPTION_DRIFTED, CORRUPTION_HOLLOWED, FIELD_RADIUS, ORE_VEIN_AMOUNT } from '../constants.js';
import { CLONE_SLOT_COST } from '../data/upgrades.js';
import { DIFFICULTIES, scaledHp } from '../difficulty.js';
import { MUTATIONS } from '../data/mutations.js';
import { ENEMIES, OBJECTS } from '../data/enemies.js';
import { PEOPLE } from '../data/people.js';
import { CHAR_TO_TERRAIN } from '../data/terrain.js';
import { DIRS, distance, neighbors, opposite, step } from '../hex.js';
import {
  afgOf,
  blocksAt,
  bossStat,
  onBossPhase,
  isRooted,
  poison,
  root,
  clonesOf,
  damage,
  enemiesOf,
  fieldActive,
  hasMutation,
  inBounds,
  inField,
  isStabilised,
  kill,
  log,
  moveUnit,
  nameOf,
  push,
  reachable,
  idxToPos,
  terrainAt,
  tileAt,
  unitAt,
} from './core.js';
import { attackFor, intentEffect } from './intents.js';

const DIR_BY_NAME = Object.fromEntries(DIRS.map((d, i) => [d.name, i]));

// ---------- Script parsing ----------

const parsePos = (txt) => {
  const [col, row] = txt.split(',').map(Number);
  return { col, row };
};

// "c 3,4; u 5,1 E; r 7,7; w 1,1 6,6; m 2,2"
export function parseShifts(line) {
  const TYPES = { c: 'collapse', u: 'upheaval', r: 'corrode', w: 'warp', m: 'mend' };
  return line
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .filter((p) => p[0])
    .map(([code, at, extra]) => {
      const f = { type: TYPES[code], ...parsePos(at) };
      if (f.type === 'upheaval') f.dir = DIR_BY_NAME[extra ?? 'E'];
      if (f.type === 'warp') f.link = parsePos(extra);
      return f;
    });
}

// "stalk 0,3; leech 8,1"
export function parseSpawns(line) {
  return line
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .filter((p) => p[0])
    .map(([enemy, at]) => ({ enemy, ...parsePos(at) }));
}

// ---------- Mission creation ----------

export function createMission(mission, { squad, fuel, mutations = [], wound = 0, favourite = null, flags = {}, loadout = {}, afgUpgrades = [], difficulty = 'normal' }) {
  const h = mission.map.length;
  const w = mission.map[0].length;
  const tiles = [];
  for (const row of mission.map) {
    for (const ch of row) {
      const t = CHAR_TO_TERRAIN[ch] ?? 'ground';
      tiles.push(t === 'ore' ? { t, ore: ORE_VEIN_AMOUNT } : { t });
    }
  }

  const s = {
    missionId: mission.id,
    biome: mission.biome ?? 'flats',
    difficulty,
    w,
    h,
    tiles,
    turn: 1,
    endTurn: mission.endTurn,
    fuel,
    objective: mission.objective,
    phase: 'player',
    over: null,
    units: [],
    nextUid: 1,
    collapsed: false,
    rebuild: 0,
    forecasts: [],
    spawnMarkers: [],
    bombs: [],
    traps: [],
    deposits: [],
    mutations: [...mutations],
    favourite,
    log: [],
    stats: { pushes: 0, pulls: 0, shiftKills: 0, chasmKills: 0, fieldKills: 0, spawnCancels: 0, kills: 0, actions: {}, skills: {} },
    track: { oreMined: 0, wound: 0, rescued: [], killed: [], lost: [], recovered: [], deaths: [], hollowed: [], cloneDamaged: false, shiftKills: 0, seen: [] },
    script: { shifts: {}, spawns: {} },
  };

  for (const [turn, line] of Object.entries(mission.shifts ?? {})) s.script.shifts[turn] = parseShifts(line);
  s.doorCycle = mission.doorCycle ?? 0; // blast doors toggle at the end of every Nth turn
  s.livingGround = Boolean(mission.livingGround); // finale: the ground itself attacks
  s.enemyHpBonus = mission.enemyHpBonus ?? 0; // Endless: enemies toughen as the run goes deeper
  if (mission.allMutations) s.mutations = Object.keys(MUTATIONS); // finale: everything the planet ever learned
  const spawnLines = { ...(mission.spawns ?? {}) };
  if (mission.woundSpawns && wound >= mission.woundSpawns.minWound) {
    for (const [turn, line] of Object.entries(mission.woundSpawns.spawns)) {
      spawnLines[turn] = spawnLines[turn] ? `${spawnLines[turn]}; ${line}` : line;
    }
  }
  for (const [turn, line] of Object.entries(spawnLines)) s.script.spawns[turn] = parseSpawns(line);

  const [ac, ar] = mission.afg;
  const afgHp = AFG_MAX_HP + afgUpgrades.filter((id) => id.startsWith('plating')).length;
  s.units.push({ uid: s.nextUid++, side: 'afg', kind: 'afg', col: ac, row: ar, hp: afgHp, maxHp: afgHp, static: true });
  s.afgUpgrades = [...afgUpgrades];
  s.fieldRadius = afgUpgrades.includes('amplifier') ? 3 : FIELD_RADIUS;
  s.repulsorLeft = afgUpgrades.includes('repulsor') ? 1 : 0;

  squad.forEach((personId, i) => {
    const [col, row] = mission.deploy[i];
    const p = PEOPLE[personId];
    const upgrades = [...(loadout[personId] ?? [])];
    const hp = p.hp + (upgrades.includes('frame') ? 1 : 0);
    const spent = CLONE_SLOT_COST.slice(0, upgrades.length).reduce((a, b) => a + b, 0);
    s.units.push({
      uid: s.nextUid++,
      side: 'clone',
      kind: p.classId,
      person: personId,
      col,
      row,
      hp,
      maxHp: hp,
      move: p.move + (upgrades.includes('legs') ? 1 : 0),
      moved: false,
      acted: false,
      corruption: 0,
      upgrades,
      spent,
      filterLeft: upgrades.includes('filter') ? 1 : 0,
    });
  });

  for (const def of mission.units ?? []) {
    if (def.ifFlag && !flags[def.ifFlag]) continue;
    const [col, row] = def.at;
    if (def.enemy) {
      const e = spawnEnemy(s, def.enemy, { col, row }, def.id);
      if (def.hp) e.hp = e.maxHp = def.hp;
      if (def.person) {
        e.person = def.person;
        e.recoverable = true;
      }
    }
    else if (def.object) {
      const o = OBJECTS[def.object];
      s.units.push({ uid: s.nextUid++, side: 'neutral', kind: def.object, objId: def.id, person: def.person, name: def.name ?? o.name, col, row, hp: def.hp ?? o.hp, maxHp: def.hp ?? o.hp, static: true });
    } else if (def.deposit) {
      s.deposits.push({ col, row, kind: def.deposit, person: def.person, value: def.value ?? 0 });
    }
  }

  addExtraSpawns(s);
  enemyPhase(s);
  s.afgStart = { col: ac, row: ar };
  return s;
}

// Hard difficulty: every other wave of scripted reinforcements brings one more of its kind,
// on a free tile next to the first.
function addExtraSpawns(s) {
  const every = (DIFFICULTIES[s.difficulty] ?? DIFFICULTIES.normal).extraSpawns;
  if (!every) return;
  const turns = Object.keys(s.script.spawns).sort((a, b) => a - b);
  turns.forEach((turn, k) => {
    const list = s.script.spawns[turn];
    if (k % every || !list.length) return;
    const first = list[0];
    const spot = neighbors(first).find((n) => inBounds(s, n) && !blocksAt(s, n) && !terrainAt(s, n).chasm && !unitAt(s, n) && !list.some((m) => m.col === n.col && m.row === n.row));
    if (spot) list.push({ enemy: first.enemy, col: spot.col, row: spot.row, extra: true });
  });
}

function spawnEnemy(s, kind, pos, objId) {
  const def = ENEMIES[kind];
  const d = DIFFICULTIES[s.difficulty] ?? DIFFICULTIES.normal;
  const hp = Math.max(1, scaledHp(d, def)) + (hasMutation(s, 'hardenedHide') && !def.static ? 1 : 0) + (s.enemyHpBonus ?? 0);
  const unit = {
    uid: s.nextUid++,
    side: 'enemy',
    kind,
    objId,
    col: pos.col,
    row: pos.row,
    hp,
    maxHp: hp,
    move: def.move,
    armor: def.armor ?? 0,
    unpushable: def.unpushable,
    static: def.static,
    intents: [],
  };
  if (def.boss && d.bossHp !== 1) unit.bossScale = d.bossHp;
  if (def.footprint === 'ring') unit.footprint = neighbors(pos).map(({ col, row }) => ({ col, row }));
  else if (def.footprint) unit.footprint = def.footprint.map(([dc, dr]) => ({ col: pos.col + dc, row: pos.row + dr }));
  s.units.push(unit);
  if (!s.track.seen.includes(kind)) s.track.seen.push(kind);
  return unit;
}

// ---------- Boss phases ----------

const ERUPT_TEXT = { spire: 'Crystal spires erupt from the ground!', spore: 'Spore pods burst out of the ground!', rift: 'Rifts tear the ground open!' };

// When a boss breaks into a new phase (see core.js), the battlefield changes around it:
// new terrain erupts in a ring around it, or reinforcements arrive.
onBossPhase((s, boss, phase) => {
  if (phase.erupt) {
    const spots = spreadAround(s, boss, phase.erupt.count);
    for (const p of spots) {
      const tile = tileAt(s, p);
      tile.t = phase.erupt.t;
      delete tile.ore;
    }
    if (spots.length) log(s, ERUPT_TEXT[phase.erupt.t] ?? 'The ground changes!');
  }
  if (phase.summon) {
    const spots = spreadAround(s, boss, phase.summon.count, { fogOnly: true });
    for (const p of spots) spawnEnemy(s, phase.summon.kind, p);
    if (spots.length) log(s, `${spots.length} ${ENEMIES[phase.summon.kind].name}${spots.length > 1 ? 's' : ''} answer the call.`);
  }
});

// Free, plain tiles two steps out from a boss's body, spread evenly around it.
// The fog comes first, so new terrain and summons stay out of the field where possible.
function spreadAround(s, boss, count, { fogOnly = false } = {}) {
  const body = [{ col: boss.col, row: boss.row }, ...(boss.footprint ?? [])];
  const fog = [];
  const field = [];
  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const p = { col, row };
      if (Math.min(...body.map((b) => distance(b, p))) !== 2) continue;
      if (!['ground', 'rough'].includes(tileAt(s, p).t) || unitAt(s, p)) continue;
      if (s.deposits.some((d) => d.col === col && d.row === row) || s.forecasts.some((f) => f.col === col && f.row === row)) continue;
      (inField(s, p) ? field : fog).push(p);
    }
  }
  // Order each set by angle around the boss, then take evenly spaced picks.
  const angle = (p) => Math.atan2(p.row - boss.row, p.col + (p.row & 1) / 2 - (boss.col + (boss.row & 1) / 2));
  const spread = (list, n) => {
    const sorted = [...list].sort((a, b) => angle(a) - angle(b));
    if (sorted.length <= n) return sorted;
    return Array.from({ length: n }, (_, i) => sorted[Math.floor((i * sorted.length) / n)]);
  };
  const picks = spread(fog, count);
  return fogOnly || picks.length >= count ? picks : [...picks, ...spread(field, count - picks.length)];
}

// ---------- Enemy planning ----------

const TARGET_VALUE = { afg: 10, clone: 7, neutral: 8, pylon: 2, lure: 12 };

// Targets already claimed by an earlier enemy this phase are worth less, so
// threats spread out instead of every enemy focusing one objective.
let claims = new Map();
const CLAIM_PENALTY = 5;

function hitValue(s, hit, enemy) {
  const u = hit.unit;
  if (u.side === 'enemy') return -8;
  return Math.max(0.5, baseHitValue(s, hit) - CLAIM_PENALTY * (claims.get(u.uid) ?? 0));
}

function baseHitValue(s, hit) {
  const u = hit.unit;
  if (u.side === 'afg') return u.hp > 0 ? TARGET_VALUE.afg : 0;
  if (u.kind === 'pylon' || u.kind === 'turret') return hasMutation(s, 'pylonHunters') ? 9 : TARGET_VALUE.pylon;
  if (u.kind === 'lure') return hasMutation(s, 'cloakPiercers') ? 0.5 : TARGET_VALUE.lure;
  if (u.side === 'clone' && (u.cloakUntil ?? 0) >= s.turn && !hasMutation(s, 'cloakPiercers')) return 0.5;
  if (u.side === 'clone' && u.hp <= 0) return 0.5; // Downed
  if (u.side === 'neutral') return TARGET_VALUE.neutral;
  let v = TARGET_VALUE.clone + (u.hp <= hit.damage ? 3 : 0);
  if (hasMutation(s, 'grudge') && u.person === s.favourite) v += 4;
  return v;
}

function scoreAttack(s, enemy, intent) {
  const eff = intentEffect(s, enemy, intent);
  return eff.hits.reduce((sum, h) => sum + (h.poison && !h.damage ? (h.unit.side === 'enemy' ? -4 : 4) : hitValue(s, h, enemy)), 0);
}

function isForecast(s, p) {
  return s.forecasts.some((f) => f.col === p.col && f.row === p.row);
}

function planEnemy(s, enemy) {
  const def = ENEMIES[enemy.kind];
  enemy.intents = [];
  if (enemy.stunned) {
    enemy.stunned = false;
    log(s, `${nameOf(enemy)} is stunned.`);
    return;
  }
  if (def.plan === 'spores') return planSpores(s, enemy);
  if (def.plan === 'canopy') return planCanopy(s, enemy);
  if (def.plan === 'overseer') return planOverseer(s, enemy);
  if (def.plan === 'heart') return planHeart(s, enemy);
  if (def.plan === 'maya') return planMaya(s, enemy);
  if (def.static || !def.attack) return;

  // Bosses stay put and fire two beams (or crush something adjacent).
  if (def.boss) {
    planBoss(s, enemy);
    return;
  }

  const origin = { col: enemy.col, row: enemy.row };
  const rooted = isRooted(s, enemy);
  // Hyperactive while the field is down; Field Hunters move further inside the field.
  const move =
    def.move +
    (s.collapsed ? 1 : 0) +
    (hasMutation(s, 'fieldHunters') && inField(s, origin) ? 1 : 0) +
    ((def.ridesShifts || (hasMutation(s, 'shiftRiders') && def.tier === 'mid')) && isForecast(s, origin) ? def.ridesShifts ?? 2 : 0); // riding the shifts
  const options = [{ ...origin, cost: 0 }];
  if (!rooted) for (const [idx, cost] of reachable(s, enemy, move)) options.push({ ...idxToPos(s, idx), cost });
  // Pack leap: from the fog, a Thornwolf can jump next to a packmate.
  if (def.packLeap && !rooted && !inField(s, origin)) {
    for (const mate of enemiesOf(s).filter((o) => o !== enemy && o.kind === enemy.kind)) {
      for (const n of neighbors(mate)) {
        if (!inBounds(s, n) || inField(s, n) || unitAt(s, n) || blocksAt(s, n) || terrainAt(s, n).chasm) continue;
        if (!options.some((o) => o.col === n.col && o.row === n.row)) options.push({ col: n.col, row: n.row, cost: 4 });
      }
    }
  }
  if (def.teleports && !rooted && !inField(s, origin) && !sealed(s)) {
    for (let row = 0; row < s.h; row++) {
      for (let col = 0; col < s.w; col++) {
        const p = { col, row };
        if (inField(s, p) || unitAt(s, p) || blocksAt(s, p) || terrainAt(s, p).chasm) continue;
        if (!options.some((o) => o.col === col && o.row === row)) options.push({ ...p, cost: 6 });
      }
    }
  }

  // Kofi's Seal: nothing new walks into the field this turn.
  if (sealed(s) && !inField(s, origin)) {
    for (let i = options.length - 1; i > 0; i--) if (inField(s, options[i])) options.splice(i, 1);
  }

  let best = null;
  for (const pos of options) {
    enemy.col = pos.col;
    enemy.row = pos.row;
    const attack = attackFor(s, enemy, pos);
    let posScore = -0.05 * pos.cost;
    if (isForecast(s, pos)) posScore -= 2;
    if (terrainAt(s, pos).damage) posScore -= 2;
    if (tileAt(s, pos).t === 'vines' && pos.cost > 0) posScore -= 1;
    if (def.attack.type === 'bolt' && !inField(s, pos)) posScore += 0.5;
    if (def.drainsAFG && fieldActive(s) && distance(pos, afgOf(s)) === 1) posScore += 3;
    for (let dir = 0; dir < 6; dir++) {
      const intent = { ...attack, dir };
      const score = scoreAttack(s, enemy, intent) + posScore;
      if (!best || score > best.score) best = { score, pos, intent, attackScore: score - posScore };
    }
  }

  if (best && best.attackScore > 0) {
    enemy.col = origin.col;
    enemy.row = origin.row;
    moveUnit(s, enemy, best.pos);
    if (enemy.hp > 0) {
      enemy.intents = [best.intent];
      claim(s, enemy, best.intent);
    }
    return;
  }

  // Nothing to hit: close in on the AFG or the nearest clone.
  const targets = [afgOf(s), ...clonesOf(s)].filter(Boolean);
  let approach = null;
  for (const pos of options) {
    if (isForecast(s, pos) || terrainAt(s, pos).damage) continue;
    const d = Math.min(...targets.map((t) => distance(pos, t)));
    // Casters (keepsAway) hang back in the fog at a set distance instead of closing in.
    const score = def.keepsAway ? -Math.abs(d - def.keepsAway) - (inField(s, pos) ? 5 : 0) - 0.05 * pos.cost : -d - 0.05 * pos.cost;
    if (!approach || score > approach.score) approach = { score, pos };
  }
  enemy.col = origin.col;
  enemy.row = origin.row;
  if (approach) moveUnit(s, enemy, approach.pos);
}

const sealed = (s) => (s.sealUntil ?? 0) >= s.turn;

// The Overseer: two lasers down its best lines, from whichever of its tiles sees most.
function planOverseer(s, enemy) {
  const def = ENEMIES[enemy.kind];
  const lines = [];
  for (const from of [{ col: enemy.col, row: enemy.row }, ...(enemy.footprint ?? [])]) {
    for (let dir = 0; dir < 6; dir++) {
      const intent = { type: 'laser', dir, damage: def.attack.damage, range: def.attack.range, from };
      lines.push({ intent, score: scoreAttack(s, enemy, intent) });
    }
  }
  lines.sort((a, b) => b.score - a.score);
  const picks = [];
  for (const l of lines) {
    if (l.score <= 0 || picks.length >= bossStat(enemy, 'lasers', 2)) break;
    const hit = intentEffect(s, enemy, l.intent).hits[0]?.unit;
    if (picks.some((p) => intentEffect(s, enemy, p).hits[0]?.unit === hit)) continue;
    picks.push(l.intent);
  }
  enemy.intents = picks;
  for (const intent of picks) claim(s, enemy, intent);
}

// The Heart of Māyā: three beams down its best lines.
function planHeart(s, enemy) {
  const def = ENEMIES[enemy.kind];
  const beams = [];
  for (let dir = 0; dir < 6; dir++) {
    const intent = { type: 'beam', dir, damage: def.attack.damage };
    beams.push({ intent, score: scoreAttack(s, enemy, intent) });
  }
  beams.sort((a, b) => b.score - a.score);
  enemy.intents = beams.slice(0, bossStat(enemy, 'beams', def.attack.beams)).filter((b) => b.score > 0).map((b) => b.intent);
  for (const intent of enemy.intents) claim(s, enemy, intent);
}

// Māyā cycles through every biome's attack, one a turn, and crushes whatever touches it.
function planMaya(s, enemy) {
  const options = [];
  // One biome a turn; once its eye opens, two or three at once (see its phases).
  const biomes = bossStat(enemy, 'biomes', 1);
  for (let k = 0; k < biomes; k++) {
    const biome = (s.turn + k) % 4;
    if (biome === 0) {
      for (let dir = 0; dir < 6; dir++) options.push({ type: 'beam', dir, damage: 2 });
    } else if (biome === 1) {
      for (let dir = 0; dir < 6; dir++) options.push({ type: 'drag', dir, damage: 1, range: 6 });
    } else if (biome === 2) {
      for (const from of enemy.footprint ?? []) for (let dir = 0; dir < 6; dir++) options.push({ type: 'laser', dir, damage: 2, range: 6, from });
    } else {
      for (const c of clonesOf(s)) options.push({ type: 'spores', at: { col: c.col, row: c.row } });
    }
  }
  const most = bossStat(enemy, 'picks', 2);
  const scored = options.map((intent) => ({ intent, score: scoreAttack(s, enemy, intent) })).sort((a, b) => b.score - a.score);
  const picks = [];
  for (const o of scored) {
    if (o.score <= 0 || picks.length >= most) break;
    const first = intentEffect(s, enemy, o.intent).hits[0]?.unit;
    if (picks.some((p) => intentEffect(s, enemy, p).hits[0]?.unit === first)) continue;
    picks.push(o.intent);
  }
  // Crush first, if anything is pressed against it.
  for (const f of enemy.footprint ?? []) {
    for (const n of neighbors(f)) {
      if (!inBounds(s, n) || distance(n, enemy) < 2) continue;
      const u = unitAt(s, n);
      if (!u || u.side === 'enemy') continue;
      picks.unshift({ type: 'crush', dir: n.dir, damage: 3, from: { col: f.col, row: f.row } });
      break;
    }
    if (picks[0]?.type === 'crush') break;
  }
  enemy.intents = picks.slice(0, most);
  for (const intent of enemy.intents) claim(s, enemy, intent);
}

// Spore Bloomer: lob a cloud where it poisons the most (it never moves).
function planSpores(s, enemy) {
  const def = ENEMIES[enemy.kind];
  if (inField(s, enemy)) return;
  let best = null;
  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const at = { col, row };
      const d = distance(enemy, at);
      if (d < 1 || d > def.attack.range || inField(s, at)) continue;
      const intent = { type: 'spores', at };
      const score = intentEffect(s, enemy, intent).hits.reduce((sum, h) => sum + (h.unit.side === 'enemy' ? -4 : h.unit.side === 'clone' ? 5 - CLAIM_PENALTY * 0.4 * (claims.get(h.unit.uid) ?? 0) : 2), 0);
      if (!best || score > best.score) best = { score, intent };
    }
  }
  if (best && best.score > 0) {
    enemy.intents = [best.intent];
    claim(s, enemy, best.intent);
  }
}

// The Hungry Canopy: crush something pressed against it, and send vines down the two best lines.
function planCanopy(s, enemy) {
  const def = ENEMIES[enemy.kind];
  const drags = [];
  for (let dir = 0; dir < 6; dir++) {
    const intent = { type: 'drag', dir, damage: def.attack.damage, range: def.attack.range };
    drags.push({ intent, score: scoreAttack(s, enemy, intent) });
  }
  drags.sort((a, b) => b.score - a.score);
  let crush = null;
  for (const f of enemy.footprint ?? []) {
    for (const n of neighbors(f)) {
      if (!inBounds(s, n) || distance(n, enemy) < 2) continue;
      const u = unitAt(s, n);
      if (!u || u.side === 'enemy') continue;
      const intent = { type: 'crush', dir: n.dir, damage: 3, from: { col: f.col, row: f.row } };
      const score = scoreAttack(s, enemy, intent);
      if (!crush || score > crush.score) crush = { intent, score };
    }
  }
  const vines = bossStat(enemy, 'drags', 2);
  const picks = crush ? [crush, ...drags.slice(0, vines - 1)] : drags.slice(0, vines);
  enemy.intents = picks.filter((p) => p.score > 0).map((p) => p.intent);
  for (const intent of enemy.intents) claim(s, enemy, intent);
}

function planBoss(s, enemy) {
  const def = ENEMIES[enemy.kind];
  const beams = [];
  for (let dir = 0; dir < 6; dir++) {
    const intent = { type: 'beam', dir, damage: def.attack.damage };
    beams.push({ intent, score: scoreAttack(s, enemy, intent) });
  }
  beams.sort((a, b) => b.score - a.score);
  const crush = neighbors(enemy)
    .filter((n) => inBounds(s, n) && unitAt(s, n) && unitAt(s, n).side !== 'enemy')
    .map((n) => ({ intent: { type: 'crush', dir: n.dir, damage: 3 }, score: 9 }))[0];
  // Shattered, it fires a third beam.
  enemy.intents = [crush?.intent ?? beams[1].intent, beams[0].intent, ...beams.slice(2, bossStat(enemy, 'beams', 2)).map((b) => b.intent)];
  for (const intent of enemy.intents) claim(s, enemy, intent);
}

function claim(s, enemy, intent) {
  for (const h of intentEffect(s, enemy, intent).hits) claims.set(h.unit.uid, (claims.get(h.unit.uid) ?? 0) + 1);
}

export function enemyPhase(s) {
  claims = new Map();
  s.scrambles = [];
  // Regrowth: wounded enemies in the fog heal a little.
  if (hasMutation(s, 'regrowth')) {
    for (const e of enemiesOf(s)) if (!ENEMIES[e.kind].boss && e.hp < e.maxHp && !inField(s, e)) e.hp += 1;
  }
  // Vine Trappers root everything near them before anyone moves.
  for (const trapper of enemiesOf(s).filter((e) => ENEMIES[e.kind].roots)) {
    for (const u of s.units) if (u !== trapper && distance(u, trapper) <= ENEMIES[trapper.kind].roots) root(s, u, true);
  }
  for (const enemy of enemiesOf(s).sort((a, b) => a.uid - b.uid)) {
    if (enemy.hp > 0) planEnemy(s, enemy);
  }
  // Rootminds grow vines across the fog near the squad.
  for (const mind of enemiesOf(s).filter((e) => ENEMIES[e.kind].growsVines && !inField(s, e))) {
    const squad = [afgOf(s), ...clonesOf(s)].filter(Boolean);
    const spots = [];
    for (let row = 0; row < s.h; row++) {
      for (let col = 0; col < s.w; col++) {
        const p = { col, row };
        if (distance(mind, p) > 2 || inField(s, p) || unitAt(s, p) || tileAt(s, p).t !== 'ground') continue;
        spots.push({ p, d: Math.min(99, ...squad.map((u) => distance(u, p))) });
      }
    }
    spots.sort((a, b) => a.d - b.d || a.p.row - b.p.row || a.p.col - b.p.col);
    const grown = spots.slice(0, ENEMIES[mind.kind].growsVines);
    for (const { p } of grown) tileAt(s, p).t = 'vines';
    if (grown.length) log(s, 'Vines creep across the fog.');
  }
  s.forecasts = (s.script.shifts[s.turn] ?? []).filter((f) => inBounds(s, f) && tileAt(s, f).t !== 'beacon');
  // The Overseer rewrites the forecast: collapses under squad members standing on unstable ground.
  for (const boss of enemiesOf(s).filter((e) => ENEMIES[e.kind].rewrites)) {
    const marks = clonesOf(s).filter((c) => !isStabilised(s, c) && !s.forecasts.some((f) => f.col === c.col && f.row === c.row)).slice(0, bossStat(boss, 'rewrites', ENEMIES[boss.kind].rewrites));
    for (const c of marks) s.forecasts.push({ type: 'collapse', col: c.col, row: c.row, rewritten: true });
    if (marks.length) log(s, `${nameOf(boss)} rewrites the forecast.`);
  }
  // The living ground: in the finale, shifts rise up right next to the squad.
  if (s.livingGround) {
    const types = ['corrode', 'upheaval', 'collapse'];
    clonesOf(s)
      .sort((a, b) => a.uid - b.uid)
      .slice(0, 3)
      .forEach((c, i) => {
        const ring = neighbors(c);
        for (let k = 0; k < 6; k++) {
          const n = ring[(s.turn + c.uid + k) % 6];
          if (!inBounds(s, n) || isStabilised(s, n) || unitAt(s, n) || blocksAt(s, n) || terrainAt(s, n).chasm || isForecast(s, n) || tileAt(s, n).t === 'beacon') continue;
          const type = types[(s.turn + i) % 3];
          s.forecasts.push({ type, col: n.col, row: n.row, ...(type === 'upheaval' ? { dir: (n.dir + 3) % 6 } : {}) });
          break;
        }
      });
    log(s, 'The ground itself moves against you.');
  }
  // Rift Weavers tear the field's edge nearest the squad into a rift and forecast a collapse there.
  for (const wv of enemiesOf(s).filter((e) => ENEMIES[e.kind].weaves && !inField(s, e))) {
    let best = null;
    for (let row = 0; row < s.h; row++) {
      for (let col = 0; col < s.w; col++) {
        const p = { col, row };
        const t = tileAt(s, p).t;
        if (t === 'beacon' || t === 'rift' || blocksAt(s, p) || terrainAt(s, p).chasm || unitAt(s, p)) continue;
        const edge = fieldActive(s) ? inField(s, p) && neighbors(p).some((n) => inBounds(s, n) && !inField(s, n)) : true;
        if (!edge || s.forecasts.some((f) => f.col === col && f.row === row)) continue;
        const d = Math.min(99, ...clonesOf(s).map((c) => distance(c, p)));
        if (!best || d < best.d) best = { p, d };
      }
    }
    if (best) {
      tileAt(s, best.p).t = 'rift';
      s.forecasts.push({ type: 'collapse', ...best.p });
      log(s, 'A Rift Weaver tears the ground open.');
    }
  }
  // Glitches scramble the ground around a squad member in the fog.
  for (const g of enemiesOf(s).filter((e) => ENEMIES[e.kind].scrambles && !inField(s, e))) {
    const target = clonesOf(s)
      .filter((c) => !inField(s, c) && distance(c, g) <= 4)
      .sort((a, b) => distance(a, g) - distance(b, g) || a.uid - b.uid)[0];
    if (target) s.scrambles.push({ col: target.col, row: target.row });
  }
  // Distorted Echoes copy themselves in the fog.
  const echoes = enemiesOf(s).filter((e) => ENEMIES[e.kind].duplicates);
  let count = echoes.length;
  for (const e of echoes) {
    if (count >= 6 || inField(s, e)) continue;
    const spot = neighbors(e).find((n) => inBounds(s, n) && !inField(s, n) && !unitAt(s, n) && !blocksAt(s, n) && !terrainAt(s, n).chasm);
    if (!spot) continue;
    spawnEnemy(s, e.kind, spot);
    count += 1;
    log(s, 'A Distorted Echo splits in two.');
  }
  s.spawnMarkers = [...(s.script.spawns[s.turn] ?? [])];
  // Null Maws swallow spawns about to appear next to them.
  for (const maw of enemiesOf(s).filter((e) => ENEMIES[e.kind].swallows)) {
    const eaten = s.spawnMarkers.filter((m) => distance(m, maw) <= 1);
    if (!eaten.length) continue;
    s.spawnMarkers = s.spawnMarkers.filter((m) => !eaten.includes(m));
    maw.maxHp += eaten.length;
    maw.hp += eaten.length;
    log(s, 'A Null Maw swallows a spawn and grows.');
  }
  for (const nest of enemiesOf(s).filter((e) => ENEMIES[e.kind].spawns)) {
    const every = bossStat(nest, 'spawnEvery', 2); // the Heart births every other turn, every turn once its rhythm breaks
    if (s.turn % every !== 1 % every) continue;
    // Big spawners birth from any tile next to their whole body.
    const around = nest.footprint ? nest.footprint.flatMap((f) => neighbors(f)) : neighbors(nest);
    const spot = around.find((n) => inBounds(s, n) && !unitAt(s, n) && !blocksAt(s, n) && !terrainAt(s, n).chasm && !(nest.footprint && inField(s, n)));
    if (spot) s.spawnMarkers.push({ enemy: ENEMIES[nest.kind].spawns, col: spot.col, row: spot.row });
  }
}

// ---------- Resolution ----------

function snapshot(frames, s, caption) {
  frames.push({ caption, state: structuredClone(s) });
}

function executeIntent(s, enemy, intent) {
  const eff = intentEffect(s, enemy, intent);
  if (eff.powerless) {
    log(s, `${nameOf(enemy)}'s distortion fails inside the field.`);
    return;
  }
  if (eff.fizzle) log(s, `${nameOf(enemy)}'s ${intent.type} fizzles at the field's edge.`);

  if (intent.type === 'charge') {
    moveUnit(s, enemy, eff.end);
    if (enemy.hp <= 0) return;
    if (eff.blocker === 'spire') {
      const p = step(eff.end, intent.dir);
      tileAt(s, p).t = 'ground';
      enemy.stunned = true;
      log(s, `${nameOf(enemy)} smashes into a crystal spire and is stunned.`);
      damage(s, enemy, 1, 'bump');
    } else if (eff.blocker === 'rock' || eff.blocker === 'edge') {
      damage(s, enemy, 1, 'bump');
    }
  }

  for (const hit of eff.hits) {
    if (hit.unit.hp <= 0 || !s.units.includes(hit.unit)) continue;
    if (hit.damage) damage(s, hit.unit, hit.damage, nameOf(enemy), { fromEnemy: true });
    if (intent.jam && hit.unit.side === 'clone' && s.units.includes(hit.unit)) {
      hit.unit.jammedUntil = s.turn + 1;
      log(s, `${nameOf(hit.unit)}'s systems are jammed.`);
    }
    if (hit.poison && s.units.includes(hit.unit)) {
      poison(s, hit.unit, hit.poison);
      log(s, `${nameOf(hit.unit)} is Poisoned.`);
    }
    if (hit.drag && s.units.includes(hit.unit)) {
      log(s, `Vines drag ${nameOf(hit.unit)} toward ${nameOf(enemy)}.`);
      push(s, hit.unit, opposite(intent.dir), hit.drag, null);
    }
  }
}

function dodges(s, unit) {
  if (unit.side !== 'enemy' || unit.static) return false;
  const def = ENEMIES[unit.kind];
  if (def.shiftImmune) return true;
  if (def.tier === 'machine') return false;
  if (def.tier === 'low') return hasMutation(s, 'shiftSense') || !unit.disoriented;
  return true; // mid tier and bosses
}

export function resolveShift(s, f) {
  const unit = unitAt(s, f);
  if (unit?.side === 'afg' || unit?.footprint) return;
  const tile = tileAt(s, f);

  if (f.type === 'warp') {
    if (isStabilised(s, f.link)) return;
    const other = unitAt(s, f.link);
    if (other?.side === 'afg' || other?.footprint) return;
    const warpable = (u) => u && !dodges(s, u) && !(u.side === 'clone' && PEOPLE[u.person].classId === 'riftwalker');
    if (warpable(unit)) moveUnit(s, unit, f.link);
    if (warpable(other)) moveUnit(s, other, f);
    return;
  }

  if (unit && f.type !== 'mend' && dodges(s, unit)) {
    const spot = neighbors(unit).find((n) => inBounds(s, n) && !unitAt(s, n) && !blocksAt(s, n) && !terrainAt(s, n).chasm && !isForecast(s, n));
    if (spot) {
      unit.col = spot.col;
      unit.row = spot.row;
      log(s, `${nameOf(unit)} senses the shift and steps aside.`);
    }
  }
  const victim = unitAt(s, f);

  switch (f.type) {
    case 'collapse':
      tile.t = 'chasm';
      if (victim && !victim.flying) {
        log(s, `The ground collapses under ${nameOf(victim)}.`);
        kill(s, victim, 'shift');
      }
      break;
    case 'upheaval':
      if (victim) {
        push(s, victim, f.dir, 1, null);
        if (s.units.includes(victim) && victim.col === f.col && victim.row === f.row) {
          damage(s, victim, 1, 'shift');
          break;
        }
      }
      tile.t = 'rock';
      break;
    case 'corrode':
      tile.t = 'sludge';
      if (victim) damage(s, victim, 1, 'shift');
      break;
    case 'mend':
      tile.t = 'ground';
      break;
    default:
      break;
  }
}

function nearestFogTile(s, from) {
  let best = null;
  for (let row = 0; row < s.h; row++) {
    for (let col = 0; col < s.w; col++) {
      const p = { col, row };
      if (inField(s, p) || unitAt(s, p) || blocksAt(s, p) || terrainAt(s, p).chasm) continue;
      const d = distance(from, p);
      if (!best || d < best.d) best = { p, d };
    }
  }
  return best?.p;
}

export function endTurn(s) {
  const frames = [];
  s.phase = 'resolving';

  if (s.bombs.length && hasMutation(s, 'bombSense')) {
    // Bomb-sense: enemies step away from a bomb just before it goes off.
    const nearBomb = (p) => s.bombs.some((b) => distance(b, p) <= 1);
    for (const e of enemiesOf(s)) {
      if (e.static || e.unpushable || !nearBomb(e) || isRooted(s, e)) continue;
      const spot = neighbors(e).find((n) => inBounds(s, n) && !nearBomb(n) && !unitAt(s, n) && !blocksAt(s, n) && !terrainAt(s, n).chasm);
      if (spot) {
        moveUnit(s, e, spot);
        log(s, `${nameOf(e)} senses the bomb and backs away.`);
      }
    }
  }

  if (s.bombs.length) {
    for (const bomb of s.bombs) {
      log(s, 'A bomb explodes!');
      damage(s, unitAt(s, bomb), bomb.damage ?? 2, 'bomb');
      for (const n of neighbors(bomb)) {
        const u = inBounds(s, n) ? unitAt(s, n) : null;
        if (u) push(s, u, n.dir, 1, null);
      }
    }
    s.bombs = [];
    snapshot(frames, s, 'Bombs explode');
  }

  const turrets = s.units.filter((u) => u.kind === 'turret');
  if (turrets.length) {
    let fired = false;
    for (const t of turrets) {
      const target = enemiesOf(s)
        .filter((e) => distance(e, t) <= 3)
        .sort((a, b) => distance(a, t) - distance(b, t) || a.uid - b.uid)[0];
      if (!target) continue;
      log(s, `The turret fires at ${nameOf(target)}.`);
      damage(s, target, 1, 'turret');
      fired = true;
    }
    if (fired) snapshot(frames, s, 'Turrets fire');
  }

  for (const enemy of enemiesOf(s).sort((a, b) => a.uid - b.uid)) {
    if (!s.units.includes(enemy)) continue;
    let acted = false;
    for (const intent of enemy.intents ?? []) {
      if (!s.units.includes(enemy)) break;
      executeIntent(s, enemy, intent);
      acted = true;
    }
    if (ENEMIES[enemy.kind].drainsInField && s.units.includes(enemy) && fieldActive(s) && inField(s, enemy)) {
      log(s, `${nameOf(enemy)} feeds on the field.`);
      damage(s, afgOf(s), 1, 'drain');
      acted = true;
    }
    if (ENEMIES[enemy.kind].drainsAFG && s.units.includes(enemy) && fieldActive(s) && distance(enemy, afgOf(s)) === 1) {
      log(s, `${nameOf(enemy)} drains the AFG.`);
      damage(s, afgOf(s), 1, 'drain');
      acted = true;
    }
    if (acted) snapshot(frames, s, `${nameOf(enemy)} attacks`);
    if (!clonesOf(s).length) break;
  }

  const fed = enemiesOf(s).filter((e) => ENEMIES[e.kind].feeds);
  if (fed.length) {
    for (const boss of enemiesOf(s).filter((e) => ENEMIES[e.kind].boss && e.hp < e.maxHp)) {
      boss.hp = Math.min(boss.maxHp, boss.hp + ENEMIES[fed[0].kind].feeds);
      log(s, `The Root Hearts pulse. ${nameOf(boss)} regrows.`);
    }
  }

  if (s.forecasts.length) {
    let cancelled = 0;
    for (const f of s.forecasts) {
      if (isStabilised(s, f)) cancelled += 1;
      else resolveShift(s, f);
    }
    if (cancelled) log(s, `${cancelled} shift${cancelled > 1 ? 's' : ''} held back by stable ground.`);
    s.forecasts = [];
    snapshot(frames, s, 'Reality shifts');
  }

  if (s.spawnMarkers.length) {
    for (const m of s.spawnMarkers) {
      let at = { col: m.col, row: m.row };
      // Anchor-breakers: only the field itself smothers spawns.
      const stable = hasMutation(s, 'anchorBreakers') ? inField(s, at) && tileAt(s, at).t !== 'rift' : isStabilised(s, at);
      if (stable) {
        if (inField(s, at) && hasMutation(s, 'deepSpawn')) {
          at = nearestFogTile(s, at);
          if (!at) continue;
        } else {
          s.stats.spawnCancels += 1;
          log(s, 'A spawn is smothered by stable ground.');
          continue;
        }
      }
      // Hard's extra spawns need open ground: the map may have changed since the mission began.
      if (m.extra && (blocksAt(s, at) || terrainAt(s, at).chasm)) continue;
      const blocker = unitAt(s, at);
      if (blocker) {
        log(s, `A spawn is blocked by ${nameOf(blocker)}.`);
        damage(s, blocker, 1, 'spawn');
        continue;
      }
      spawnEnemy(s, m.enemy, at);
      log(s, `A ${ENEMIES[m.enemy].name} tears out of the fog.`);
    }
    s.spawnMarkers = [];
    snapshot(frames, s, 'Spawns');
  }

  // Conveyors carry whatever stands on them one tile along.
  let carried = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const u of [...s.units]) {
      if (u.static || u.footprint || u.side === 'afg' || u.moved === 'conveyed') continue;
      const dir = terrainAt(s, u).conveyor;
      if (dir === undefined) continue;
      const to = step(u, dir);
      if (!inBounds(s, to) || blocksAt(s, to) || unitAt(s, to)) continue;
      moveUnit(s, u, to);
      u.moved = 'conveyed';
      carried = true;
    }
  }
  if (carried) {
    log(s, 'The conveyors grind forward.');
    snapshot(frames, s, 'Conveyors');
  }

  if (fieldActive(s)) {
    s.fuel -= 1;
    if (s.fuel <= 0) {
      s.fuel = 0;
      s.collapsed = true;
      log(s, 'The AFG runs out of fuel. The field collapses!');
    }
  }

  for (const c of clonesOf(s)) {
    if (inField(s, c)) c.corruption = Math.max(0, c.corruption - 1);
    else if (isStabilised(s, c)) {
      /* steady ground (a Personal Anchor or a pylon) holds the fog off for a turn */
    }
    else if (c.filterLeft > 0) c.filterLeft -= 1; // Fog Filter soaks up the first point
    else c.corruption += PEOPLE[c.person].classId === 'riftwalker' ? 2 : 1; // Riftwalkers drink the fog
    if (c.corruption >= CORRUPTION_HOLLOWED) {
      c.side = 'enemy';
      c.kind = 'hollowed';
      c.intents = [];
      c.hp = Math.max(c.hp, 2);
      c.maxHp = Math.max(c.maxHp, 2);
      s.track.hollowed.push(c.person);
      if (!s.track.seen.includes('hollowed')) s.track.seen.push('hollowed');
      log(s, `${PEOPLE[c.person].name} is lost to the fog and turns Hollowed!`);
    } else if (c.corruption >= CORRUPTION_DRIFTED && !c.drift) {
      c.drift = 'riftBlink';
      log(s, `${PEOPLE[c.person].name} has Drifted and gains a distortion power.`);
    }
  }
  const poisoned = s.units.filter((u) => u.poison > 0);
  for (const u of poisoned) {
    u.poison -= 1;
    damage(s, u, 1, 'poison');
  }
  if (poisoned.length) snapshot(frames, s, 'Poison');

  for (const c of clonesOf(s).filter((u) => u.downed && s.turn >= u.downed && u.hp <= 0)) {
    c.downed = 'final';
    kill(s, c, 'bled out');
  }

  // Blast doors open and shut on their schedule (a door can't shut on a unit).
  if (s.doorCycle && s.turn % s.doorCycle === 0) {
    s.tiles.forEach((tile, i) => {
      if (tile.t !== 'door') return;
      if (!tile.closed && unitAt(s, { col: i % s.w, row: Math.floor(i / s.w) })) return;
      tile.closed = !tile.closed;
    });
    log(s, 'The blast doors cycle.');
  }

  for (const sv of s.units.filter((u) => u.kind === 'survivor')) {
    if (inField(s, sv)) {
      s.units = s.units.filter((u) => u !== sv);
      s.track.rescued.push(sv.person ?? sv.objId);
      log(s, `${sv.name} is stabilised and evacuated.`);
    }
  }
  for (const pylon of s.units.filter((u) => u.kind === 'pylon')) {
    pylon.pylonTurns -= 1;
    if (pylon.pylonTurns <= 0) s.units = s.units.filter((u) => u !== pylon);
  }
  s.units = s.units.filter((u) => !(u.expires && u.expires <= s.turn)); // Echo's decoys fade
  s.afgMoved = false;
  s.afgExtra = 0;
  s.stretch = null;
  s.linger = null;
  s.contract = false;
  s.deepForecast = false;
  for (const u of s.units) {
    u.disoriented = false;
    u.rootedUsed = false;
    u.braced = false;
    u.marked = false;
    u.anchor = 0;
    u.revealed = false;
    u.moved = false;
    u.acted = false;
  }

  checkOver(s, true);
  if (!s.over) {
    s.turn += 1;
    enemyPhase(s);
    if (s.collapsed) hyperactiveStrikes(s, frames);
  }
  if (!s.over) {
    s.phase = 'player';
    s.afgStart = afgOf(s) ? { col: afgOf(s).col, row: afgOf(s).row } : null;
    snapshot(frames, s, `Turn ${s.turn}`);
  } else {
    snapshot(frames, s, 'Mission over');
  }
  return frames;
}

// With the field down, enemies are hyperactive: they strike as soon as they have moved,
// without announcing it first (on top of their +1 movement).
function hyperactiveStrikes(s, frames) {
  let struck = false;
  for (const enemy of enemiesOf(s).sort((a, b) => a.uid - b.uid)) {
    for (const intent of enemy.intents ?? []) {
      if (!s.units.includes(enemy)) break;
      executeIntent(s, enemy, intent);
      struck = true;
    }
    enemy.intents = [];
  }
  if (!struck) return;
  log(s, 'With the field down, enemies strike without warning!');
  checkOver(s);
  snapshot(frames, s, 'Hyperactive strikes');
}

// ---------- Objectives ----------

export function objectiveProgress(s) {
  const o = s.objective;
  switch (o.type) {
    case 'mine':
      return { done: s.track.oreMined >= o.amount, text: `Mine ore ${Math.min(s.track.oreMined, o.amount)}/${o.amount}`, immediate: true };
    case 'rescue':
      return { done: s.track.rescued.length >= o.count, text: `Rescue survivors ${s.track.rescued.length}/${o.count}`, immediate: true };
    case 'kill': {
      const n = o.targets.filter((id) => s.track.killed.includes(id)).length;
      const done = n >= o.targets.length;
      // untilEvac: the mission keeps going after the kill (e.g. to recover remains).
      return { done, text: `${o.label ?? 'Destroy targets'} ${n}/${o.targets.length}`, immediate: !o.untilEvac };
    }
    case 'relocate': {
      const afg = afgOf(s);
      const done = afg.col === o.to[0] && afg.row === o.to[1];
      return { done, text: 'Move the AFG onto the beacon', immediate: true };
    }
    case 'protect': {
      const alive = s.units.some((u) => u.objId === o.target);
      return { done: alive && s.turn >= s.endTurn, failed: !alive, text: `Protect the ${o.label ?? o.target} until evac`, immediate: false };
    }
    default:
      return { done: s.turn >= s.endTurn, text: 'Survive until evac', immediate: false };
  }
}

// Ends the mission if the squad is gone, the objective is done, or evac arrives.
export function checkOver(s, endOfTurn = false) {
  if (!clonesOf(s).length) {
    s.over = { reason: 'squadLost' };
  } else {
    const prog = objectiveProgress(s);
    if (prog.immediate && prog.done) s.over = { reason: 'complete' };
    else if (endOfTurn && s.turn >= s.endTurn) s.over = { reason: 'evac' };
  }
  if (s.over) s.phase = 'over';
  return s.over;
}
