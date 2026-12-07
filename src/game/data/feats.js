// Feats: achievements that last across campaigns (stored in src/records.js).
// Each check gets { event, c, report, s, wave }:
//   event 'mission'  after any mission (campaign or Endless), with the final mission state s
//   event 'act'      when a campaign act ends (also fired for the finale)
//   event 'campaign' when the campaign is over
//   event 'wave'     after an Endless wave, with the run's wave count
import { ENEMIES } from './enemies.js';

const won = ({ report }) => Boolean(report?.result?.success);
const bossDown = ({ s }) => (s?.track.bossKills ?? []).length > 0;
const deathsThisAct = (c) => (c.memorial ?? []).filter((m) => m.missionNumber > (c.actStart ?? 0)).length;

// How the campaign ended, from the finale's choice (see missions/act5.js).
export function endingOf(c) {
  switch (c.flags?.ending) {
    case 'destroy':
      return c.wound >= 20 ? { id: 'deadWorld', name: 'The Dead World' } : { id: 'silence', name: 'Silence' };
    case 'peace':
      return { id: 'accord', name: 'The Accord' };
    case 'join':
      return { id: 'becoming', name: 'Becoming' };
    case 'escape':
      return { id: 'longWay', name: 'The Long Way Home' };
    default:
      return { id: 'unfinished', name: 'Unfinished' };
  }
}

const actDone = (n, name) => ({
  id: `act${n}`,
  group: 'Story',
  name,
  text: n === 5 ? 'Finish the campaign.' : `Finish Act ${n}.`,
  check: ({ event, c }) => (event === 'act' || event === 'campaign') && (c.act ?? 1) >= n,
});

const ending = (id, name, text) => ({ id: `ending-${id}`, group: 'Endings', name, text, check: ({ event, c }) => event === 'campaign' && endingOf(c).id === id });

const wave = (n, name) => ({ id: `wave${n}`, group: 'Endless', name, text: `Clear wave ${n} in Endless.`, check: ({ event, wave: w }) => event === 'wave' && w >= n });

export const FEATS = [
  { id: 'firstDrop', group: 'Missions', name: 'Boots on the Ground', text: 'Finish your first mission.', check: ({ event }) => event === 'mission' },
  { id: 'untouchable', group: 'Missions', name: 'Untouchable', text: 'Win a mission without a clone taking damage.', check: (x) => x.event === 'mission' && won(x) && !x.report.result.cloneDamaged },
  { id: 'shiftKills3', group: 'Missions', name: 'The Ground Agrees', text: 'Kill 3 enemies with shifts or chasms in one mission.', check: ({ event, s }) => event === 'mission' && (s?.track.shiftKills ?? 0) >= 3 },
  { id: 'lastGasp', group: 'Missions', name: 'Last Gasp', text: 'Win a mission with the AFG on 1 HP.', check: (x) => x.event === 'mission' && won(x) && x.s?.units.find((u) => u.side === 'afg')?.hp === 1 },
  { id: 'lightFingers', group: 'Missions', name: 'Light Fingers', text: 'Mine 6 ore in one mission.', check: ({ event, report }) => event === 'mission' && (report?.result.oreMined ?? 0) >= 6 },
  { id: 'giantSlayer', group: 'Bosses', name: 'Giant Slayer', text: 'Defeat a boss.', check: (x) => x.event === 'mission' && bossDown(x) },
  { id: 'cleanKill', group: 'Bosses', name: 'Not a Scratch', text: 'Defeat a boss without a clone taking damage.', check: (x) => x.event === 'mission' && bossDown(x) && !x.report.result.cloneDamaged },
  { id: 'fullHouse', group: 'Bosses', name: 'Nobody Left Behind', text: 'Defeat a boss with no clone lost in the fight.', check: (x) => x.event === 'mission' && bossDown(x) && !x.report.result.deaths.length && !x.report.result.hollowed.length },
  { id: 'abyss', group: 'Campaign', name: 'Into the Abyss', text: 'Drop 10 enemies into chasms in one campaign.', check: ({ c }) => c?.mode !== 'endless' && (c?.stats.chasmKills ?? 0) >= 10 },
  { id: 'shove', group: 'Campaign', name: 'Pushy', text: 'Push or pull 60 enemies in one campaign.', check: ({ c }) => c?.mode !== 'endless' && (c?.stats.pushes ?? 0) + (c?.stats.pulls ?? 0) >= 60 },
  { id: 'naturalist', group: 'Campaign', name: 'Naturalist', text: 'Meet 18 kinds of creature on Kṣetra-4.', check: ({ c }) => (c?.seenEnemies ?? []).filter((k) => ENEMIES[k]).length >= 18 },
  { id: 'bigFamily', group: 'Campaign', name: 'Big Family', text: 'Have 12 templates in the Cloning Bay.', check: ({ c }) => c?.mode !== 'endless' && Object.keys(c?.roster ?? {}).length >= 12 },
  { id: 'quota', group: 'Campaign', name: 'Employee of the Quarter', text: "Deliver an act's full quota.", check: ({ event, c }) => event === 'act' && c.quota.target > 0 && c.quota.delivered >= c.quota.target },
  { id: 'lightTouch', group: 'Campaign', name: 'Light Touch', text: 'Finish an act with the Planet Wound at 3 or less.', check: ({ event, c }) => event === 'act' && c.wound <= 3 },
  { id: 'cleanSheet', group: 'Campaign', name: 'Clean Sheet', text: 'Finish an act without a single clone death.', check: ({ event, c }) => event === 'act' && deathsThisAct(c) === 0 },
  actDone(1, 'Crystal Clear'),
  actDone(2, 'Out of the Woods'),
  actDone(3, 'Lab Rats'),
  actDone(4, 'Ground Zero'),
  actDone(5, 'Field of Illusion'),
  { id: 'ironWill', group: 'Story', name: 'Iron Will', text: 'Finish the campaign on Hard, never turning it down.', check: ({ event, c }) => event === 'campaign' && c.lowestDifficulty === 'hard' },
  ending('silence', 'Silence', 'See the Silence ending.'),
  ending('deadWorld', 'The Dead World', 'See the Dead World ending.'),
  ending('accord', 'The Accord', 'See the Accord ending.'),
  ending('becoming', 'Becoming', 'See the Becoming ending.'),
  ending('longWay', 'The Long Way Home', 'See the Long Way Home ending.'),
  wave(5, 'Dreamer'),
  wave(10, 'Deep Sleep'),
  wave(20, 'Lucid'),
];

export const FEAT_GROUPS = [...new Set(FEATS.map((f) => f.group))];
export const featById = Object.fromEntries(FEATS.map((f) => [f.id, f]));

// The feats this moment earns (whether or not they were earned before).
export function featsFor(ctx) {
  return FEATS.filter((f) => {
    try {
      return f.check(ctx);
    } catch {
      return false;
    }
  }).map((f) => f.id);
}
