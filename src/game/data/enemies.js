// Enemy and object definitions. See docs/04_enemies.md.
// tier: 'low' dodges shifts unless Disoriented, 'mid' always dodges,
// 'machine' never dodges. Attacks are aimed by direction, so pushing an
// enemy also moves where its attack will land.
export const ENEMIES = {
  stalk: {
    name: 'Stalk Beast',
    tier: 'low',
    hp: 3,
    move: 3,
    attack: { type: 'charge', damage: 2 },
    body: 'Charge: rushes in a straight line until it hits something, 2 damage. Charging into a crystal spire stuns it.',
    power: null,
  },
  leech: {
    name: 'Void Leech',
    tier: 'low',
    hp: 2,
    move: 2,
    attack: { type: 'melee', damage: 1 },
    drainsAFG: true,
    teleports: true,
    body: 'Bite: adjacent, 1 damage. Drains 1 AFG HP each turn it ends next to the AFG.',
    power: 'Teleport: anywhere in the fog. Pull it into the field to stop it.',
  },
  shardback: {
    name: 'Shardback',
    tier: 'low',
    hp: 3,
    move: 2,
    armor: 1,
    shatters: true,
    attack: { type: 'melee', damage: 1 },
    body: 'Claw: adjacent, 1 damage. Crystal armour: takes 1 less damage. Shatters on death, 1 damage to everything adjacent.',
    power: null,
  },
  spitter: {
    name: 'Rift Spitter',
    tier: 'mid',
    hp: 2,
    move: 2,
    attack: { type: 'bolt', damage: 2, range: 4, fallback: { type: 'melee', damage: 1 } },
    body: 'Acid: adjacent, 1 damage.',
    power: 'Rift bolt: range 4, 2 damage. Only from the fog, and fizzles when it reaches the field.',
  },
  colossus: {
    name: 'Prism Colossus',
    tier: 'boss',
    hp: 8,
    move: 0,
    boss: true,
    unpushable: true,
    footprint: [[-1, 0], [1, 0]], // also fills the tiles to its left and right
    attack: { type: 'beam', damage: 2, beams: 2 },
    body: 'Crush: adjacent, 3 damage.',
    power: 'Prism beams: two beams across the board, 2 damage to every unit in the fog they cross. Beams fizzle inside the field.',
  },
  hollowed: {
    name: 'Hollowed',
    tier: 'mid',
    hp: 4,
    move: 3,
    attack: { type: 'melee', damage: 2 },
    shiftImmune: true,
    teleports: true,
    body: 'Strike: adjacent, 2 damage.',
    power: 'Rift blink: moves anywhere in the fog. Shift-controlled: shifts never harm it.',
  },
  nest: {
    name: 'Spitter Nest',
    tier: 'machine',
    hp: 2,
    move: 0,
    static: true,
    unpushable: true,
    spawns: 'spitter',
    body: 'Births a Rift Spitter next to itself every other turn.',
    power: null,
  },
};

// Neutral mission objects.
export const OBJECTS = {
  drill: { name: 'Ore Drill', hp: 4, info: 'Mission objective. Keep it alive.' },
  survivor: { name: 'Survivor', hp: 2, info: 'Bring the field over them to stabilise and evacuate them.' },
  pod: { name: 'Forward Pod', hp: 4, info: 'Mission objective. Keep it alive.' },
  terminal: { name: 'Expedition Terminal', hp: 4, info: 'Downloading the first expedition\'s logs. Keep it alive.' },
  pylon: { name: 'Anchor Pylon', hp: 1, info: 'Stops shifts and spawns on its tile and next to it.' },
};
