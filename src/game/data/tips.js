// One-time tips: the first time something appears in a mission, a short card
// explains it. Checked in order; only one shows at a time. See src/tips.js.
import { isRooted } from '../engine/core.js';
import { ENEMIES } from './enemies.js';
import { PEOPLE } from './people.js';

const clones = (s) => s.units.filter((u) => u.side === 'clone');
const enemies = (s) => s.units.filter((u) => u.side === 'enemy');
const hasTile = (s, ...types) => s.tiles.some((t) => types.includes(t.t));

export const TIPS = [
  {
    id: 'collapse',
    title: 'The field is down',
    text: 'With no field, the fog is everywhere and enemies strike right after moving, without warning. Clones next to the AFG can rebuild it if there is fuel left: two actions, or one from an Engineer. Otherwise hold on until evac.',
    when: (s) => s.collapsed,
  },
  {
    id: 'downed',
    title: 'Downed',
    text: 'With Dr. Hale in the squad, a clone at 0 health is Downed instead of dying. Revive them with Hale by the end of next turn, or they bleed out.',
    when: (s) => clones(s).some((u) => u.hp <= 0),
  },
  {
    id: 'objective-protect',
    title: 'Protect',
    text: 'Keep the marked object standing until evac arrives. Enemies will go for it, so block them, push them away, or stand in the way.',
    when: (s) => s.objective.type === 'protect',
  },
  {
    id: 'objective-rescue',
    title: 'Rescue',
    text: 'Survivors in the fog are evacuated at the end of a turn once the field covers them. Move the AFG over them before the enemies reach them.',
    when: (s) => s.objective.type === 'rescue',
  },
  {
    id: 'objective-relocate',
    title: 'Relocate',
    text: 'Bring the AFG onto the beacon. It moves 1 tile a turn, so plan the route and clear the way.',
    when: (s) => s.objective.type === 'relocate',
  },
  {
    id: 'objective-kill',
    title: 'Destroy the target',
    text: 'The mission ends as soon as the marked targets are destroyed. Tap one to see what it does.',
    when: (s) => s.objective.type === 'kill',
  },
  {
    id: 'riftwalker',
    title: 'Riftwalkers',
    text: 'Riftwalkers use the fog on purpose: their skills only work while they stand outside the field. The fog corrupts them twice as fast, and Warp shifts can\'t move them.',
    when: (s) => clones(s).some((u) => PEOPLE[u.person]?.classId === 'riftwalker'),
  },
  {
    id: 'shifts',
    title: 'Shifts',
    text: 'Icons on fog tiles are next turn\'s shifts: collapse makes a chasm, upheaval pushes, corrode leaves sludge, warp swaps two tiles. Many natives dodge them, so hit, move or Disorient one first. Press and hold a tapped tile for details.',
    when: (s) => s.forecasts.length > 0,
  },
  {
    id: 'spawns',
    title: 'Spawn points',
    text: 'A pink skull marks where an enemy will tear out of the fog next turn. If the field or a pylon covers the tile, nothing comes.',
    when: (s) => s.spawnMarkers.length > 0,
  },
  {
    id: 'fogPowers',
    title: 'Fog powers',
    text: 'Some enemies have a second power, marked with the fog symbol. It only works while they stand in the fog. Inside the field they lose it.',
    when: (s) => enemies(s).some((u) => ENEMIES[u.kind]?.power),
  },
  {
    id: 'corruption',
    title: 'Corruption',
    text: 'A clone that ends a turn in the fog gains 1 corruption. At 3 they Drift and gain a strange power; at 4 they are lost and turn Hollowed. Each turn inside the field takes 1 away, and a Medic can clean it.',
    when: (s) => clones(s).some((u) => u.corruption > 0),
  },
  {
    id: 'lowFuel',
    title: 'Fuel running low',
    text: 'The AFG burns 1 fuel a turn. When it hits 0 the field collapses, so finish the objective or get ready for evac.',
    when: (s) => !s.collapsed && s.fuel <= 2 && s.fuel < s.endTurn - s.turn + 1,
  },
  {
    id: 'afgHurt',
    title: 'The AFG is hit',
    text: 'If the AFG is destroyed, the field collapses. An Engineer can Repair it from next to it.',
    when: (s) => s.units.some((u) => u.side === 'afg' && u.hp < u.maxHp),
  },
  {
    id: 'fallen',
    title: 'Fallen clones',
    text: 'A clone that dies leaves a deposit. Mine it from inside the field to get some of its ore back.',
    when: (s) => s.deposits.some((d) => d.kind !== 'remains' && d.person),
  },
  {
    id: 'remains',
    title: 'Remains',
    text: 'Mine these remains from inside the field to recover the template, so the person can be cloned again.',
    when: (s) => s.deposits.some((d) => d.kind === 'remains'),
  },
  {
    id: 'mutations',
    title: 'The planet is learning',
    text: 'The eye in the top bar counts what the planet has learned from how you fight. Press and hold it to see every change. Lean on one trick too often and it will be countered.',
    when: (s) => s.mutations.length > 0,
  },
  {
    id: 'vines',
    title: 'Vines',
    text: 'A unit that walks or is pushed into vines stops there and is Rooted: it can\'t move on its next turn.',
    when: (s) => hasTile(s, 'vines'),
  },
  {
    id: 'rooted',
    title: 'Rooted',
    text: 'A Rooted clone can\'t move this turn, but it can still act.',
    when: (s) => clones(s).some((u) => isRooted(s, u)),
  },
  {
    id: 'spores',
    title: 'Spore pods',
    text: 'Spore pods block like rock. Push a unit into one and it bursts, Poisoning everything next to it.',
    when: (s) => hasTile(s, 'spore'),
  },
  {
    id: 'poison',
    title: 'Poison',
    text: 'Poisoned units take 1 damage at the end of each turn until the counter runs out. It works on enemies too.',
    when: (s) => s.units.some((u) => u.poison > 0),
  },
  {
    id: 'conveyors',
    title: 'Conveyors',
    text: 'At the end of each turn, a conveyor moves whatever stands on it 1 tile along. Use it to carry enemies into trouble.',
    when: (s) => hasTile(s, 'conveyorE', 'conveyorW'),
  },
  {
    id: 'doors',
    title: 'Blast doors',
    text: 'Blast doors open and close on a schedule. Shut, they block like rock. Tap one to see when it next changes.',
    when: (s) => hasTile(s, 'door'),
  },
  {
    id: 'jammed',
    title: 'Jammed',
    text: 'A Jammed clone can\'t use its skills this turn. It can still move and mine.',
    when: (s) => clones(s).some((u) => (u.jammedUntil ?? 0) >= s.turn),
  },
  {
    id: 'hidden',
    title: 'Something in the fog',
    text: 'Some enemies are invisible while they stand in the fog. The field shows them, and so does a Flare.',
    when: (s) => enemies(s).some((u) => ENEMIES[u.kind]?.invisible),
  },
  {
    id: 'scrambles',
    title: 'Glitch zones',
    text: 'Pushes inside a glitch zone go the opposite way. Check before you shove.',
    when: (s) => (s.scrambles ?? []).length > 0,
  },
  {
    id: 'rifts',
    title: 'Rifts',
    text: 'Rifts are always unstable: shifts happen on them even inside the field.',
    when: (s) => hasTile(s, 'rift'),
  },
];

export const nextTip = (s, seen) => TIPS.find((t) => !seen(t.id) && t.when(s));
