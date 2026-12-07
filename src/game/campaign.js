// Campaign state between missions: ore, the Planet Wound, the company quota,
// the roster of templates, story flags, and the planet's learned mutations.
import { MEDBAY_MISSIONS, MISSIONS_PER_ACT, QUOTA_GRACE_MISSIONS, QUOTA_TOLERANCE, SANCTION_FUEL_CUT, START_ORE } from './constants.js';
import { ACTS } from './data/acts.js';
import { DIFFICULTIES, DIFFICULTY_ORDER, difficultyOf } from './difficulty.js';
import { MUTATIONS } from './data/mutations.js';
import { AFG_UPGRADES, CLONE_SLOT_COST, CLONE_SLOTS, GENERAL_UPGRADES, SKILL_UPGRADES } from './data/upgrades.js';
import { PEOPLE, STARTING_ROSTER } from './data/people.js';
import { MISSIONS } from './data/missions/index.js';
import { CONVERSATIONS } from './data/conversations/index.js';
import { createMission, objectiveProgress } from './engine/turn.js';

export function createCampaign(difficulty = 'normal') {
  return {
    version: 1,
    difficulty,
    lowestDifficulty: difficulty, // the easiest setting used at any point (for the summary and feats)
    act: 1,
    actStart: 0, // missions completed before this act began
    available: [ACTS[1].first],
    completed: [],
    ore: START_ORE,
    wound: 0,
    quota: { target: actQuota(difficulty, 1), delivered: 0 },
    afgUpgrades: [],
    seenEnemies: [],
    memorial: [],
    conversationsRead: [],
    strikes: 0, // company standing: 0 fine, 1 warning, 2 final warning, 3+ fuel cuts
    roster: Object.fromEntries(STARTING_ROSTER.map((id) => [id, newRecord()])),
    lostTemplates: [],
    flags: {},
    fragments: [],
    mutations: [],
    stats: { pushes: 0, pulls: 0, shiftKills: 0, chasmKills: 0, fieldKills: 0, spawnCancels: 0, kills: 0, actions: {}, skills: {} },
    planetNotes: [],
    actComplete: false,
  };
}

// An act's quota on a difficulty.
const actQuota = (difficulty, act) => Math.round(ACTS[act].quota * (DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal).quota);

// Change the difficulty mid-campaign: the current act's quota is recalculated (keeping
// anything added by emergency prints), and the rest applies from the next mission.
export function setDifficulty(c, difficulty) {
  const lowest = DIFFICULTY_ORDER.indexOf(difficulty) < DIFFICULTY_ORDER.indexOf(c.lowestDifficulty ?? 'normal') ? difficulty : c.lowestDifficulty ?? 'normal';
  const quota = c.mode === 'endless' ? c.quota : { ...c.quota, target: actQuota(difficulty, c.act ?? 1) + (c.quota.extra ?? 0) };
  return { ...c, difficulty, lowestDifficulty: lowest, quota };
}

const newRecord = () => ({ status: 'ready', medbay: 0, deaths: 0, memories: [], upgrades: [] });

// ---------- Save / load ----------

// Storage lives in src/save.js so the title screen can use it without the game code.
export { clearSave, loadCampaign, saveCampaign } from '../save.js';

// ---------- Company and fuel ----------

// Missions played so far in the current act.
export const missionsInAct = (c) => c.completed.length - (c.actStart ?? 0);

export function quotaExpected(c) {
  return Math.ceil((c.quota.target * missionsInAct(c)) / MISSIONS_PER_ACT);
}

// The grace period only covers the first missions of the campaign.
export const inGracePeriod = (c) => (c.act ?? 1) === 1 && c.completed.length < QUOTA_GRACE_MISSIONS;

// On track if no more than a couple of ore behind what's expected by now.
export function quotaOnTrack(c, delivered = c.quota.delivered) {
  return delivered >= quotaExpected(c) - QUOTA_TOLERANCE;
}

// What the company thinks of you after a delivery: one step worse if behind,
// one step better if on track, and nothing at all during the grace period.
export function strikesAfter(c, delivered = c.quota.delivered) {
  const strikes = c.strikes ?? 0;
  if (inGracePeriod(c)) return strikes; // still in the grace period
  if (quotaOnTrack(c, delivered)) return Math.max(0, strikes - 1);
  return Math.min(SANCTION_FUEL_CUT.length - 1, strikes + 1);
}

export const fuelCut = (strikes) => SANCTION_FUEL_CUT[Math.min(strikes ?? 0, SANCTION_FUEL_CUT.length - 1)];

// How the company's standing reads to the player.
export function standingText(strikes) {
  if (!strikes) return null;
  if (strikes === 1) return 'Consortium warning: you are behind on the quota.';
  if (strikes === 2) return 'Final warning: fall further behind and your fuel supply will be cut.';
  return `Sanctioned: the Consortium has cut your fuel supply by ${fuelCut(strikes)}.`;
}

export function fuelFor(c, missionId, m = MISSIONS[missionId]) {
  const cells = (c.afgUpgrades ?? []).includes('fuelCells') ? 1 : 0;
  return Math.max(2, m.fuel + cells + difficultyOf(c).fuel - fuelCut(c.strikes));
}

export function deliverOre(c, amount) {
  const n = Math.max(0, Math.min(amount, c.ore));
  const delivered = c.quota.delivered + n;
  return { ...c, ore: c.ore - n, quota: { ...c.quota, delivered }, strikes: strikesAfter(c, delivered) };
}

// ---------- Roster ----------

export const readyPeople = (c) => Object.keys(c.roster).filter((id) => c.roster[id].status === 'ready');

// The gene vault's cloning tanks halve every reprint.
// Difficulty makes them cheaper or dearer.
export const reprintCost = (c, personId) => Math.max(1, Math.ceil(PEOPLE[personId].reprint * (c.flags?.geneVault ? 0.5 : 1) * difficultyOf(c).reprint));

export function reprint(c, personId) {
  const rec = c.roster[personId];
  const cost = reprintCost(c, personId);
  if (!rec || rec.status !== 'dead' || c.ore < cost || c.lostTemplates.includes(personId)) return c;
  return { ...c, ore: c.ore - cost, roster: { ...c.roster, [personId]: { ...rec, status: 'ready' } } };
}

// Soft-lock guard: with nobody ready and no ore, the Consortium prints the
// cheapest dead clone on credit, raising the quota.
export function needsEmergencyPrint(c) {
  if (readyPeople(c).length) return false;
  const dead = Object.keys(c.roster).filter((id) => c.roster[id].status === 'dead' && !c.lostTemplates.includes(id));
  return dead.length > 0 && dead.every((id) => reprintCost(c, id) > c.ore);
}

export function emergencyPrint(c) {
  const dead = Object.keys(c.roster)
    .filter((id) => c.roster[id].status === 'dead' && !c.lostTemplates.includes(id))
    .sort((a, b) => PEOPLE[a].reprint - PEOPLE[b].reprint);
  if (!dead.length) return c;
  const id = dead[0];
  return {
    ...c,
    roster: { ...c.roster, [id]: { ...c.roster[id], status: 'ready' } },
    quota: { ...c.quota, target: c.quota.target + PEOPLE[id].reprint, extra: (c.quota.extra ?? 0) + PEOPLE[id].reprint },
  };
}

// ---------- Upgrades ----------

// The upgrades a person could have: the general ones plus one per skill.
export function cloneUpgradeOptions(personId) {
  return [...Object.keys(GENERAL_UPGRADES), ...PEOPLE[personId].skills.map((sk) => `${sk}2`)];
}

export function upgradeInfo(id) {
  return GENERAL_UPGRADES[id] ?? SKILL_UPGRADES[id.replace(/2$/, '')];
}

export function nextSlotCost(c, personId) {
  const n = c.roster[personId]?.upgrades?.length ?? 0;
  return n < CLONE_SLOTS ? CLONE_SLOT_COST[n] : null;
}

export function buyCloneUpgrade(c, personId, id) {
  const rec = c.roster[personId];
  const cost = nextSlotCost(c, personId);
  if (!rec || rec.status === 'dead' || cost === null || c.ore < cost) return c;
  if (rec.upgrades.includes(id) || !cloneUpgradeOptions(personId).includes(id)) return c;
  return { ...c, ore: c.ore - cost, roster: { ...c.roster, [personId]: { ...rec, upgrades: [...rec.upgrades, id] } } };
}

// Why an AFG upgrade can't be bought right now (or null if it can).
export function afgUpgradeBlock(c, id) {
  const u = AFG_UPGRADES[id];
  if ((c.afgUpgrades ?? []).includes(id)) return 'Owned';
  if (u.storyFlag && !c.flags[u.storyFlag]) return u.lockedText;
  if (u.requires && !(c.afgUpgrades ?? []).includes(u.requires)) return `Needs ${AFG_UPGRADES[u.requires].name} first.`;
  if (c.ore < u.cost) return `Needs ${u.cost} ore.`;
  return null;
}

export function buyAfgUpgrade(c, id) {
  if (afgUpgradeBlock(c, id)) return c;
  return { ...c, ore: c.ore - AFG_UPGRADES[id].cost, afgUpgrades: [...(c.afgUpgrades ?? []), id] };
}

// ---------- Crew conversations ----------

export function availableConversations(c) {
  return CONVERSATIONS.filter((cv) => cv.act === (c.act ?? 1) && !(c.conversationsRead ?? []).includes(cv.id) && cv.when(c));
}

// Play out a choice: mark the conversation read and apply its effects.
export function chooseInConversation(c, id, choiceIndex) {
  const cv = CONVERSATIONS.find((x) => x.id === id);
  const fx = cv.choices[choiceIndex].effects ?? {};
  const roster = { ...c.roster };
  for (const p of fx.unlock ?? []) if (!roster[p]) roster[p] = newRecord();
  return {
    roster,
    ...c,
    ore: Math.max(0, c.ore + (fx.ore ?? 0)),
    wound: Math.max(0, c.wound + (fx.wound ?? 0)),
    strikes: Math.min(SANCTION_FUEL_CUT.length - 1, Math.max(0, (c.strikes ?? 0) + (fx.strikes ?? 0))),
    flags: { ...c.flags, ...(fx.flags ?? {}) },
    fragments: fx.fragment ? [...c.fragments, fx.fragment] : c.fragments,
    conversationsRead: [...(c.conversationsRead ?? []), id],
  };
}

export function favouriteClone(c) {
  const entries = Object.entries(c.stats.actions);
  if (!entries.length) return null;
  return entries.sort((a, b) => b[1] - a[1])[0][0];
}

// ---------- The planet learns ----------

export function planetLearns(c) {
  const totalActions = Object.values(c.stats.actions).reduce((a, b) => a + b, 0);
  let best = null;
  for (const [id, m] of Object.entries(MUTATIONS)) {
    if (c.mutations.includes(id) || (m.minAct ?? 1) > (c.act ?? 1)) continue;
    let value;
    if (m.skills) {
      value = m.skills.reduce((sum, sk) => sum + (c.stats.skills?.[sk] ?? 0), 0) * m.weight;
    } else if (m.stat === 'favourite') {
      const fav = favouriteClone(c);
      value = fav && totalActions ? (c.stats.actions[fav] / totalActions) * 6 : 0;
    } else {
      value = (c.stats[m.stat] ?? 0) * m.weight;
    }
    if (value > 0 && (!best || value > best.value)) best = { id, value };
  }
  if (!best) return { campaign: c, learned: null };
  return {
    campaign: { ...c, mutations: [...c.mutations, best.id], planetNotes: [...c.planetNotes, best.id] },
    learned: best.id,
  };
}

// ---------- Missions ----------

// mission: the mission's data, for missions that aren't in the campaign (Endless).
export function startMission(c, missionId, squad, mission = MISSIONS[missionId]) {
  return createMission(mission, {
    squad,
    loadout: Object.fromEntries(squad.map((p) => [p, c.roster[p]?.upgrades ?? []])),
    afgUpgrades: c.afgUpgrades ?? [],
    fuel: fuelFor(c, missionId, mission),
    difficulty: c.difficulty ?? 'normal',
    mutations: c.mutations,
    wound: c.wound,
    favourite: favouriteClone(c),
    flags: c.flags,
  });
}

function buildResult(c, mission, s) {
  const prog = objectiveProgress(s);
  const t = s.track;
  return {
    reason: s.over?.reason,
    success: s.over?.reason !== 'squadLost' && prog.done,
    squadLost: s.over?.reason === 'squadLost',
    rescued: t.rescued,
    killed: t.killed,
    lost: t.lost,
    recovered: t.recovered,
    deaths: t.deaths,
    hollowed: t.hollowed,
    oreMined: t.oreMined,
    veinsMined: t.wound,
    cloneDamaged: t.cloneDamaged,
    shiftKills: t.shiftKills,
    turn: s.turn,
    alive: (objId) => s.units.some((u) => u.objId === objId),
    flags: c.flags,
    wound: c.wound,
    strikes: c.strikes ?? 0,
  };
}

// Apply a finished mission to the campaign. Returns the new campaign and a report for the debrief.
export function finishMission(c, missionId, s, mission = MISSIONS[missionId]) {
  const r = buildResult(c, mission, s);
  const outcome = mission.outcomes.find((o) => o.when(r)) ?? mission.outcomes[mission.outcomes.length - 1];
  const fx = (typeof outcome.effects === 'function' ? outcome.effects(r) : outcome.effects) ?? {};

  const bonuses = (mission.bonus ?? []).map((b) => ({ ...b, met: !r.squadLost && b.check(r) }));
  let ore = c.ore + r.oreMined + (fx.ore ?? 0);
  let wound = c.wound + r.veinsMined + (fx.wound ?? 0);
  let delivered = c.quota.delivered + (fx.quotaCredit ?? 0);
  for (const b of bonuses.filter((x) => x.met)) {
    ore += b.reward?.ore ?? 0;
    wound += b.reward?.wound ?? 0;
  }
  wound = Math.max(0, wound);

  const roster = structuredClone(c.roster);
  // Clones already in the Med Bay recover one mission.
  for (const rec of Object.values(roster)) {
    if (rec.status === 'medbay') {
      rec.medbay -= 1;
      if (rec.medbay <= 0) rec.status = 'ready';
    }
  }

  const deaths = [];
  for (const d of r.deaths) {
    const rec = roster[d.person];
    rec.status = 'dead';
    rec.deaths += 1;
    rec.upgrades = []; // upgrades die with the clone; its wreck refunds part of their cost
    rec.memories.push(`Died in "${mission.title}" (${d.cause}). I remember the moment it happened.`);
    deaths.push({ person: d.person, reaction: PEOPLE[d.person].onDeath });
  }
  for (const p of r.hollowed) {
    const rec = roster[p];
    rec.status = 'dead';
    rec.deaths += 1;
    rec.upgrades = [];
    rec.memories.push(`Lost to the fog in "${mission.title}". I remember becoming something else.`);
    deaths.push({ person: p, reaction: PEOPLE[p].onDeath, hollowed: true });
  }

  const medbay = [];
  for (const u of s.units.filter((x) => x.side === 'clone')) {
    const rec = roster[u.person];
    if (u.corruption >= 3) {
      rec.status = 'medbay';
      rec.medbay = MEDBAY_MISSIONS.drifted - (c.flags.corruptionCure ? 1 : 0); // Amara and Elena's cure
    } else if (u.corruption >= 1) {
      rec.status = 'medbay';
      rec.medbay = MEDBAY_MISSIONS.touched;
    }
    if (rec.status === 'medbay') {
      medbay.push({ person: u.person, missions: rec.medbay });
      if (u.drift) rec.memories.push(`Drifted in "${mission.title}". The fog showed me things I can't explain.`);
    }
  }

  const lostTemplates = [...c.lostTemplates, ...(fx.loseTemplates ?? [])];
  const unlocked = [];
  const rescuedPeople = r.rescued.filter((p) => PEOPLE[p]);
  for (const p of [...(fx.unlock ?? []), ...r.recovered, ...rescuedPeople]) {
    if (!roster[p] && !lostTemplates.includes(p)) {
      roster[p] = newRecord();
      unlocked.push(p);
    }
  }

  const stats = { ...c.stats, actions: { ...c.stats.actions } };
  for (const key of ['pushes', 'pulls', 'shiftKills', 'chasmKills', 'fieldKills', 'spawnCancels', 'kills']) stats[key] = (stats[key] ?? 0) + (s.stats[key] ?? 0);
  for (const [p, n] of Object.entries(s.stats.actions)) stats.actions[p] = (stats.actions[p] ?? 0) + n;
  stats.skills = { ...(c.stats.skills ?? {}) };
  for (const [k, n] of Object.entries(s.stats.skills ?? {})) stats.skills[k] = (stats.skills[k] ?? 0) + n;
  // For the end-of-campaign summary.
  stats.turns = (stats.turns ?? 0) + s.turn;
  stats.oreMined = (stats.oreMined ?? 0) + r.oreMined;
  stats.bossKills = [...(stats.bossKills ?? []), ...(s.track.bossKills ?? []).map((b) => b.kind)];

  const missionNumber = c.completed.length + 1;
  const memorial = [
    ...(c.memorial ?? []),
    ...deaths.map((d) => ({ person: d.person, hollowed: Boolean(d.hollowed), mission: mission.title, missionNumber, cause: r.deaths.find((x) => x.person === d.person)?.cause ?? 'lost to the fog' })),
  ];
  const seenEnemies = [...new Set([...(c.seenEnemies ?? []), ...(s.track.seen ?? [])])];

  // `next` may depend on earlier choices; a string ending in "_end" closes the act.
  const nextRaw = typeof outcome.next === 'function' ? outcome.next(r) : outcome.next;
  const actEnds = typeof nextRaw === 'string' && nextRaw.endsWith('_end');
  const next = actEnds ? [] : [].concat(nextRaw);
  const campaign = {
    ...c,
    ore,
    wound,
    quota: { ...c.quota, delivered },
    roster,
    lostTemplates,
    flags: { ...c.flags, ...(fx.flags ?? {}) },
    fragments: fx.fragment ? [...c.fragments, fx.fragment] : c.fragments,
    stats,
    completed: [...c.completed, { id: missionId, outcome: outcome.title }],
    memorial,
    seenEnemies,
    available: next,
    actComplete: actEnds,
    campaignComplete: actEnds && Boolean(ACTS[c.act ?? 1]?.final),
  };

  return {
    campaign,
    report: {
      mission,
      outcome,
      result: { ...r, alive: undefined },
      oreGained: ore - c.ore,
      woundGained: wound - c.wound,
      bonuses,
      deaths,
      medbay,
      unlocked,
    },
  };
}

// ---------- Acts ----------

// Move on to the next act: a fresh quota, the act's first mission, everything else carried over.
export function startNextAct(c) {
  const act = (c.act ?? 1) + 1;
  const def = ACTS[act];
  if (!def) return c;
  return {
    ...c,
    act,
    actStart: c.completed.length,
    available: [def.first],
    actComplete: false,
    quota: { target: actQuota(c.difficulty ?? 'normal', act), delivered: 0 },
    actHistory: [...(c.actHistory ?? []), { act: c.act ?? 1, delivered: c.quota.delivered, target: c.quota.target, wound: c.wound }],
  };
}
