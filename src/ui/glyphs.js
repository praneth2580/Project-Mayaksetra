// What each skill, enemy and tile does, written in symbols for the Glyphs component.
// Tokens: [icon, value?, tone?] or { t: 'short text' }. Full sentences live in the game data
// and appear when the player presses and holds.

export const SKILL_GLYPHS = {
  slam: [['range', 1, 'cyan'], ['sword', 2, 'red'], ['push', 1]],
  brace: [['self'], ['shield', '−1', 'cyan']],
  tether: [['line', '2–4', 'cyan'], ['sword', 1, 'red'], ['pull']],
  flare: [['range', 3, 'cyan'], ['area', 1], ['daze', null, 'purple']],
  anchorSpike: [['range', 2, 'cyan'], ['pylon', null, 'cyan'], ['turns', 2]],
  repair: [['range', 1, 'cyan'], ['heal', 1, 'green'], { t: 'AFG' }],
  patch: [['range', 1, 'cyan'], ['heal', 2, 'green'], ['diamond', '−2', 'purple'], { t: 'ally' }],
  swap: [['range', 3, 'cyan'], ['swap'], { t: 'ally' }],
  shockwave: [['area', 1], ['sword', 1, 'red'], ['push', 1]],
  groundPound: [['range', 1, 'cyan'], ['rock'], { t: 'raise' }],
  hurl: [['range', 1, 'cyan'], ['push', 2], { t: 'throw' }],
  shoulderCharge: [['dash'], ['sword', 1, 'red'], ['push', 1]],
  ricochet: [['line', 4, 'cyan'], ['sword', 1, 'red'], ['push', 1], ['bounce']],
  vault: [['range', 1, 'cyan'], ['leap']],
  charge: [['range', 3, 'cyan'], ['bomb', 2, 'red'], ['turns', 1]],
  demolish: [['range', 1, 'cyan'], ['rock'], { t: 'break' }],
  tow: [['line', 3, 'cyan'], ['pull'], { t: 'ally' }],
  shield: [['range', 2, 'cyan'], ['shield', null, 'cyan'], { t: 'ally' }],
  riftBlink: [['fog', null, 'purple'], ['range', 3, 'cyan'], ['leap']],
  mine: [['ore', '+1', 'gold']],
  rebuild: [['wrench'], { t: 'AFG' }],
};

// Body = physical attack (works everywhere). Power = distortion (fog only).
export const ENEMY_GLYPHS = {
  stalk: { body: [['dash'], ['sword', 2, 'red']] },
  leech: { body: [['range', 1, 'cyan'], ['sword', 1, 'red'], { t: 'drains AFG' }], power: ['Teleport', [['leap']]] },
  shardback: { body: [['range', 1, 'cyan'], ['sword', 1, 'red'], ['shield', 1, 'cyan'], ['area', 1, 'red']] },
  spitter: { body: [['range', 1, 'cyan'], ['sword', 1, 'red']], power: ['Rift bolt', [['line', 4, 'cyan'], ['sword', 2, 'red']]] },
  colossus: { body: [['range', 1, 'cyan'], ['sword', 3, 'red']], power: ['Prism beams', [['line', '∞', 'cyan'], ['sword', 2, 'red'], { t: '×2' }]] },
  hollowed: { body: [['range', 1, 'cyan'], ['sword', 2, 'red']], power: ['Rift blink', [['leap']]] },
  nest: { body: [['spawn', null, 'red'], { t: 'every 2 turns' }] },
};

export const TIER_SHORT = {
  low: 'Dodges shifts unless dazed',
  mid: 'Always dodges shifts',
  machine: 'Never dodges shifts',
  boss: 'Always dodges shifts',
};

export const TERRAIN_GLYPHS = {
  ground: [],
  rough: [['boot', '×2']],
  rock: [['rock'], { t: 'blocks' }],
  spire: [['rock'], { t: 'blocks · shatters' }],
  chasm: [['skull', null, 'red'], { t: 'falls' }],
  sludge: [['sword', 1, 'red'], { t: 'on entry' }],
  ore: [],
  beacon: [['move', null, 'gold'], { t: 'AFG goal' }],
};

export const SHIFT = {
  collapse: { name: 'Collapse', tone: 'orange' },
  upheaval: { name: 'Upheaval', tone: 'tan' },
  corrode: { name: 'Corrode', tone: 'purple' },
  warp: { name: 'Warp', tone: 'cyan' },
  mend: { name: 'Mend', tone: 'green' },
};
