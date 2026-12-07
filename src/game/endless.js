// Endless mode: "The planet keeps dreaming." A run is a string of waves that grow harder
// until the squad falls (docs/06_missions_and_modes.md). Waves are a mix of generated
// missions and echoes of handwritten ones, in the same data format as the campaign.
//
// A run is campaign-shaped (roster, ore, mutations, stats), so the campaign's own rules
// for reprints, upgrades, the Med Bay and the planet learning all work on it unchanged.
// Every wave's mission is rebuilt from the run's seed and the wave number, so a saved run
// stores no mission data, only numbers.
import { createCampaign, planetLearns } from './campaign.js';
import { ENEMIES } from './data/enemies.js';
import { MISSIONS } from './data/missions/index.js';
import { PEOPLE, STARTING_ROSTER } from './data/people.js';
import { TERRAIN } from './data/terrain.js';
import { DIRS, distance, neighbors } from './hex.js';

const SIZE = 9;
export const WAVES_PER_BIOME = 4; // the fourth wave in each biome is its boss
const BIOMES = ['flats', 'overgrowth', 'lab', 'epicentre'];
const BIOME_NAMES = { flats: 'Crystal Flats', overgrowth: 'The Overgrowth', lab: 'The Fractured Lab', epicentre: 'The Epicentre' };
const BOSS_MISSION = { flats: 'a1m10', overgrowth: 'a2m10', lab: 'a3m10', epicentre: 'a4m10' };

// ---------- Randomness ----------

// A small seeded generator (mulberry32), so a wave is the same every time it is rebuilt.
function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const pick = (list) => list[Math.floor(next() * list.length)];
  const shuffle = (list) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return { next, int, pick, shuffle, chance: (p) => next() < p };
}

// ---------- The shape of a run ----------

// Where a wave sits: its biome, whether it is the biome's boss, and how deep the dream is
// (each full lap of the four biomes makes everything tougher).
export function waveInfo(wave) {
  const lap = Math.floor((wave - 1) / (WAVES_PER_BIOME * BIOMES.length));
  const inLap = (wave - 1) % (WAVES_PER_BIOME * BIOMES.length);
  const biome = BIOMES[Math.floor(inLap / WAVES_PER_BIOME)];
  const boss = inLap % WAVES_PER_BIOME === WAVES_PER_BIOME - 1;
  // Every third wave that isn't a boss replays a handwritten mission from that biome.
  const echo = !boss && wave % 3 === 0;
  return { lap, biome, biomeName: BIOME_NAMES[biome], boss, echo, act: lap > 0 ? 4 : BIOMES.indexOf(biome) + 1 };
}

// A new run: every template ever unlocked in a campaign, all ready, and the usual starting ore.
export function createRun(templates, difficulty = 'normal', seed = Date.now()) {
  const ids = templates.filter((id) => PEOPLE[id]);
  const roster = Object.fromEntries((ids.length ? ids : STARTING_ROSTER).map((id) => [id, { status: 'ready', medbay: 0, deaths: 0, memories: [], upgrades: [] }]));
  return { ...createCampaign(difficulty), mode: 'endless', seed: seed >>> 0, wave: 1, cleared: 0, roster, quota: { target: 0, delivered: 0 }, available: [] };
}

// After a wave: count it if the squad came home, and every third wave the planet learns.
// (The campaign's finishMission has already updated the roster, ore and stats.)
export function afterWave(run, squadLost) {
  if (squadLost) return { run: { ...run, over: true }, learned: null };
  let next = { ...run, wave: run.wave + 1, cleared: run.cleared + 1, act: waveInfo(run.wave + 1).act };
  let learned = null;
  if (next.cleared % 3 === 0) {
    const res = planetLearns(next);
    next = res.campaign;
    learned = res.learned;
  }
  return { run: next, learned };
}

// Nobody can deploy but some are resting: wait out a wave's worth of Med Bay time.
export function restRun(run) {
  const roster = structuredClone(run.roster);
  for (const rec of Object.values(roster)) {
    if (rec.status === 'medbay' && --rec.medbay <= 0) rec.status = 'ready';
  }
  return { ...run, roster };
}

// ---------- Building a wave ----------

// What each biome throws at you, with a rough threat cost per creature.
const POOLS = {
  flats: { stalk: 2, leech: 2, shardback: 3, spitter: 2 },
  overgrowth: { thornwolf: 3, rootmind: 2, trapper: 2, bloomer: 2, stalk: 2, leech: 2 },
  lab: { glitch: 2, echo: 2, lurker: 3, drone: 2, spitter: 2, shardback: 3 },
  epicentre: { hound: 3, weaver: 2, maw: 4, hollowed: 3, thornwolf: 3, drone: 2 },
};
// Creatures that can't move are placed at the start, never spawned mid-wave.
const STATIC = (kind) => Boolean(ENEMIES[kind].static);

const TYPES = ['mine', 'rescue', 'protect', 'relocate', 'kill', 'survive'];
const TYPE_LABEL = { mine: 'Harvest', rescue: 'Rescue', protect: 'Defend', relocate: 'Relocate', kill: 'Purge', survive: 'Survive' };
const END_TURN = { mine: 8, rescue: 7, protect: 6, relocate: 9, kill: 7, survive: 6 };

const PLACES = {
  flats: ['Glass Hollow', 'The Singing Ridge', 'Shard Basin', 'Prism Steps', 'The White Teeth', 'Echo Dunes'],
  overgrowth: ['The Green Throat', 'Rootfall', 'Bloom Hollow', 'The Strangling Vale', 'Sporewood', 'Thorn Basin'],
  lab: ['Sublevel Nine', 'The Cold Ward', 'Ring Corridor', 'Specimen Hall', 'The Server Crypt', 'Dead Annex'],
  epicentre: ['The Torn Mile', 'Rift Garden', 'The Pulse Fields', 'Unground', 'The Wound', 'Zero Rise'],
};

// What each biome's ground is made of: [map character, how many].
const TERRAIN_MIX = {
  flats: [[',', [5, 8]], ['^', [3, 5]], ['#', [1, 3]], ['O', [1, 3]], ['~', [0, 2]]],
  overgrowth: [[',', [3, 5]], ['v', [5, 8]], ['*', [2, 4]], ['#', [1, 2]], ['O', [1, 2]]],
  lab: [[',', [1, 3]], ['#', [3, 5]], ['~', [1, 3]], ['O', [1, 2]]],
  epicentre: [[',', [3, 5]], ['R', [3, 5]], ['#', [1, 2]], ['O', [2, 3]], ['^', [1, 2]]],
};

const BRIEF = {
  mine: (n) => `Mine ${n} units of ore. The dream remembers where the veins were.`,
  rescue: (n) => `${n} echoes of the lost are out in the fog. Bring the field over them to lift them out.`,
  protect: () => 'A forward pod has landed in the dream. Keep it standing until evac.',
  relocate: () => 'A beacon pulses somewhere ahead. Carry the AFG onto it.',
  kill: (n) => `${n} Spitter Nests are seeding the dream. Destroy them.`,
  survive: () => 'Nothing to take, nothing to save. Hold until evac.',
};

const inside = (p) => p.col >= 0 && p.row >= 0 && p.col < SIZE && p.row < SIZE;
const key = (p) => p.row * SIZE + p.col;
const at = (c, r) => ({ col: c, row: r });

function allTiles() {
  const out = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) out.push(at(c, r));
  return out;
}

const passable = (ch) => {
  const t = TERRAIN[Object.keys(TERRAIN).find((id) => TERRAIN[id].char === ch)] ?? TERRAIN.ground;
  return !t.blocks && !t.chasm;
};

// Tiles a ground unit can reach from `from` (doors and units ignored).
function reach(grid, from) {
  const seen = new Set([key(from)]);
  const queue = [from];
  while (queue.length) {
    const p = queue.shift();
    for (const n of neighbors(p)) {
      if (!inside(n) || seen.has(key(n)) || !passable(grid[n.row][n.col])) continue;
      seen.add(key(n));
      queue.push(n);
    }
  }
  return seen;
}

// Lay out a fresh map with its objective. Returns null if the layout doesn't work, so the caller rerolls.
function layout(R, biome, type, wave) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const set = (p, ch) => (grid[p.row][p.col] = ch);
  const free = (p, taken) => inside(p) && grid[p.row][p.col] === '.' && !taken.has(key(p));

  // The AFG starts low and central, or at one end when it has a beacon to reach.
  const afg = type === 'relocate' ? at(R.int(1, 7), R.pick([7, 8])) : at(R.int(3, 5), R.int(5, 6));
  const clear = (p) => distance(p, afg) <= 1;

  // The biome's ground, kept off the AFG's own tiles.
  const spots = R.shuffle(allTiles().filter((p) => !clear(p)));
  let i = 0;
  for (const [ch, [lo, hi]] of TERRAIN_MIX[biome]) {
    for (let n = R.int(lo, hi); n > 0 && i < spots.length; n--) set(spots[i++], ch);
  }
  // The lab's conveyor belts: short runs along a row.
  if (biome === 'lab') {
    for (let belt = 0; belt < 2; belt++) {
      const row = R.int(0, SIZE - 1);
      const start = R.int(0, SIZE - 4);
      const ch = R.pick(['>', '<']);
      for (let c = start; c < start + 3; c++) if (!clear(at(c, row))) set(at(c, row), ch);
    }
  }

  const taken = new Set([key(afg)]);
  const take = (p) => (taken.add(key(p)), p);
  const ring = (lo, hi) => R.shuffle(allTiles().filter((p) => free(p, taken) && distance(p, afg) >= lo && distance(p, afg) <= hi));

  const deploy = ring(1, 2).slice(0, 4).map(take);
  if (deploy.length < 4) return null;

  const units = [];
  const objective = {};
  let count = 0;
  if (type === 'mine') {
    const near = ring(1, 2)[0];
    const far = ring(3, 4).slice(0, 2);
    if (!near || far.length < 2) return null;
    for (const p of [near, ...far]) set(take(p), '$');
    count = wave >= 9 ? 4 : 3;
    Object.assign(objective, { type: 'mine', amount: count });
  } else if (type === 'rescue') {
    count = wave >= 9 ? 3 : 2;
    const where = ring(3, 6).slice(0, count);
    if (where.length < count) return null;
    where.forEach((p, k) => units.push({ object: 'survivor', id: `echo${k + 1}`, name: 'Lost echo', hp: 2, at: [take(p).col, p.row] }));
    Object.assign(objective, { type: 'rescue', count });
  } else if (type === 'protect') {
    const p = ring(1, 1).find((x) => free(x, taken));
    if (!p) return null;
    units.push({ object: 'pod', id: 'pod', at: [take(p).col, p.row] });
    Object.assign(objective, { type: 'protect', target: 'pod', label: 'pod' });
  } else if (type === 'relocate') {
    const p = ring(4, 6)[0];
    if (!p) return null;
    set(take(p), 'B');
    Object.assign(objective, { type: 'relocate', to: [p.col, p.row] });
  } else if (type === 'kill') {
    count = 2;
    const where = ring(4, 7).slice(0, count);
    if (where.length < count) return null;
    where.forEach((p, k) => units.push({ enemy: 'nest', id: `n${k + 1}`, at: [take(p).col, p.row] }));
    Object.assign(objective, { type: 'kill', targets: where.map((_, k) => `n${k + 1}`), label: 'Destroy the nests' });
  } else {
    Object.assign(objective, { type: 'survive' });
  }

  // Everything that matters has to be reachable on foot from the AFG.
  const reachable = reach(grid, afg);
  const mustReach = [...deploy, ...units.map((u) => at(u.at[0], u.at[1]))];
  grid.forEach((row, r) => row.forEach((ch, c) => ['$', 'B'].includes(ch) && mustReach.push(at(c, r))));
  const ok = mustReach.every((p) => reachable.has(key(p)) || (units.some((u) => u.enemy && u.at[0] === p.col && u.at[1] === p.row) && neighbors(p).some((n) => reachable.has(key(n)))));
  if (!ok) return null;

  return { grid, afg, deploy, units, objective, count, taken, reachable };
}

// How much the dream throws at a wave: a threat budget for the starting creatures, and
// how many arrive each turn. Both grow with the wave.
function pressure(wave, lap) {
  return {
    budget: Math.min(16, 4 + Math.floor(wave * 0.7)) + lap * 2,
    perTurn: wave >= 12 ? 2 : 1,
    everyTurn: wave >= 6,
    hpBonus: lap,
  };
}

// The enemies, spawns and shifts for a map.
function populate(R, biome, base, wave, lap) {
  const { grid, afg, taken, reachable } = base;
  const pool = Object.entries(POOLS[biome]);
  const p = pressure(wave, lap);
  const units = [];
  const placeable = R.shuffle(allTiles().filter((t) => !taken.has(key(t)) && reachable.has(key(t)) && grid[t.row][t.col] !== '$' && grid[t.row][t.col] !== 'B' && distance(t, afg) >= 4));
  let budget = p.budget;
  for (const t of placeable) {
    if (budget <= 1) break;
    const options = pool.filter(([, cost]) => cost <= budget);
    if (!options.length) break;
    const [kind, cost] = R.pick(options);
    units.push({ enemy: kind, at: [t.col, t.row] });
    taken.add(key(t));
    budget -= cost;
  }

  const endTurn = base.endTurn;
  const edge = allTiles().filter((t) => (t.col === 0 || t.row === 0 || t.col === SIZE - 1 || t.row === SIZE - 1) && reachable.has(key(t)) && distance(t, afg) >= 3 && !['$', 'B'].includes(grid[t.row][t.col]));
  const movers = pool.filter(([kind]) => !STATIC(kind)).map(([kind]) => kind);
  const spawns = {};
  for (let turn = 2; turn < endTurn; turn++) {
    if (!p.everyTurn && turn % 2) continue;
    const line = R.shuffle(edge)
      .slice(0, p.perTurn)
      .map((t) => `${R.pick(movers)} ${t.col},${t.row}`);
    if (line.length) spawns[turn] = line.join('; ');
  }

  // Shifts: one or two a turn on open ground away from the AFG, never on the objective,
  // and never across the road to a beacon (that would make a wave unwinnable).
  const beacon = base.objective.type === 'relocate' ? at(...base.objective.to) : null;
  const onRoad = (t) => beacon && distance(t, afg) + distance(t, beacon) <= distance(afg, beacon) + 1;
  const ground = allTiles().filter((t) => ['.', ','].includes(grid[t.row][t.col]) && distance(t, afg) >= 3 && !taken.has(key(t)));
  const shifts = {};
  for (let turn = 1; turn < endTurn; turn++) {
    const n = wave >= 10 ? 2 : R.int(1, 2);
    const parts = R.shuffle(ground)
      .slice(0, n)
      .map((t) => {
        const roll = R.next();
        if (onRoad(t)) return `r ${t.col},${t.row}`;
        if (roll < 0.5) return `c ${t.col},${t.row}`;
        if (roll < 0.7) return `r ${t.col},${t.row}`;
        if (roll < 0.9) return `u ${t.col},${t.row} ${R.pick(DIRS).name}`;
        const other = R.pick(ground);
        return other && (other.col !== t.col || other.row !== t.row) ? `w ${t.col},${t.row} ${other.col},${other.row}` : `c ${t.col},${t.row}`;
      });
    shifts[turn] = parts.join('; ');
  }
  return { units, spawns, shifts, hpBonus: p.hpBonus };
}

const reward = (wave) => 2 + Math.floor(wave / 4);

// Outcomes and bonus goals shared by every wave. Rebuilt with the mission, never saved.
function outcomes(wave) {
  return [
    { when: (r) => r.success, title: 'Wave cleared', text: ['The dream folds shut behind the squad.', `VEDA: "Wave ${wave} cleared. ${reward(wave)} ore recovered from the field."`], effects: { ore: reward(wave) }, next: [] },
    { when: (r) => !r.squadLost, title: 'Survived', text: ['The squad makes it out, empty-handed. The dream goes on.'], next: [] },
    { when: () => true, title: 'Squad lost', text: ['The dream closes over the squad. This is where the run ends.'], next: [] },
  ];
}
const BONUS = [{ text: 'No clone takes damage', check: (r) => !r.cloneDamaged, reward: { ore: 2 } }];

// A wave built from scratch.
function generated(run, wave, info) {
  const R = rng(run.seed ^ Math.imul(wave, 0x9e3779b1));
  for (let attempt = 0; attempt < 40; attempt++) {
    const type = R.pick(TYPES);
    const base = layout(R, info.biome, type, wave);
    if (!base) continue;
    base.endTurn = END_TURN[type];
    const pop = populate(R, info.biome, base, wave, info.lap);
    const place = R.pick(PLACES[info.biome]);
    return {
      id: `endless-${wave}`,
      title: place,
      location: `${info.biomeName}, dreamt`,
      type: TYPE_LABEL[type],
      biome: info.biome,
      pitch: BRIEF[type](base.count),
      briefing: [['VEDA', `Wave ${wave}. ${BRIEF[type](base.count)}`], ...flavour(R, info)],
      map: base.grid.map((row) => row.join('')),
      afg: [base.afg.col, base.afg.row],
      deploy: base.deploy.map((p) => [p.col, p.row]),
      units: [...base.units, ...pop.units],
      spawns: pop.spawns,
      shifts: pop.shifts,
      endTurn: base.endTurn,
      fuel: base.endTurn + 1,
      enemyHpBonus: pop.hpBonus,
      objective: base.objective,
      bonus: BONUS,
      outcomes: outcomes(wave),
    };
  }
  throw new Error(`Endless: no layout for wave ${wave}`);
}

const FLAVOUR = [
  ['Priya', 'It is rebuilding places from memory. Not quite right. The edges keep moving.'],
  ['Rohan', 'Same ground, different day. Stay inside the field.'],
  ['Asha', 'Does it know we are dreaming too?'],
  ['Elena', 'Everything here is a copy of something it fought. Including us, maybe.'],
  ['VEDA', 'The planet is still learning. Every wave, a little more.'],
];
const flavour = (R, info) => [info.lap > 0 ? ['VEDA', `The dream has gone round ${info.lap + 1} times now. Everything in it is tougher.`] : R.pick(FLAVOUR)];

// A handwritten mission, replayed: its map, units and script, with the campaign's story
// stripped out (no flags, no people to unlock) and extra pressure for the run's depth.
function echo(run, wave, info, id) {
  const m = MISSIONS[id];
  const R = rng(run.seed ^ Math.imul(wave, 0x85ebca6b));
  const strip = (u) => {
    if (u.ifFlag) return null;
    const rest = { ...u };
    delete rest.person;
    return rest;
  };
  const units = (m.units ?? []).map(strip).filter(Boolean).filter((u) => u.deposit !== 'remains');
  // Extra creatures arrive as the run deepens: one more spawn every few waves.
  const spawns = { ...(m.spawns ?? {}) };
  const extra = Math.floor(wave / 5) + info.lap;
  if (extra > 0) {
    const kinds = Object.keys(POOLS[info.biome]).filter((k) => !STATIC(k));
    const w = m.map[0].length;
    const edge = [];
    m.map.forEach((row, r) => [0, w - 1].forEach((c) => passable(row[c]) && edge.push(at(c, r))));
    for (let k = 0; k < extra && edge.length; k++) {
      const turn = 2 + (k % Math.max(1, m.endTurn - 2));
      const t = R.pick(edge);
      spawns[turn] = [spawns[turn], `${R.pick(kinds)} ${t.col},${t.row}`].filter(Boolean).join('; ');
    }
  }
  return {
    ...m,
    id: `endless-${wave}`,
    location: `${m.location}, as the planet remembers it`,
    pitch: m.pitch,
    briefing: [['VEDA', `Wave ${wave}. The planet is replaying "${m.title}". It remembers how you won.`], ...m.briefing.slice(0, 2)],
    units,
    spawns,
    woundSpawns: undefined,
    enemyHpBonus: info.lap,
    bonus: m.bonus ?? BONUS,
    outcomes: outcomes(wave),
    echoOf: id,
  };
}

// Handwritten missions that replay well on their own: this biome's act, no bosses, no
// finale rules, and no objective that depends on a story character.
function echoChoices(info) {
  return Object.values(MISSIONS)
    .filter((m) => m.act === BIOMES.indexOf(info.biome) + 1 && m.type !== 'Boss' && !m.livingGround && !m.allMutations)
    .filter((m) => !(m.objective.type === 'rescue' && (m.units ?? []).some((u) => u.object === 'survivor' && u.ifFlag)))
    .map((m) => m.id)
    .sort();
}

// The mission for the run's current wave.
export function waveMission(run, wave = run.wave) {
  const info = waveInfo(wave);
  if (info.boss) return echo(run, wave, info, BOSS_MISSION[info.biome]);
  if (info.echo) {
    const choices = echoChoices(info);
    if (choices.length) return echo(run, wave, info, rng(run.seed + wave).pick(choices));
  }
  return generated(run, wave, info);
}
