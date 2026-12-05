// What each skill, enemy and tile does, written in symbols for the Glyphs component.
// Tokens: [icon, value?, tone?] or { t: 'short text' }. Full sentences live in the game data
// and appear when the player presses and holds.

export const SKILL_GLYPHS = {
  slam: [['range', 1, 'protect'], ['sword', 2, 'critical'], ['push', 1]],
  brace: [['self', null, 'muted'], ['brace', '−1']],
  tether: [['line', '2–4', 'protect'], ['sword', 1, 'critical'], ['pull']],
  flare: [['range', 3, 'protect'], ['area', 1], ['daze', null, 'caution']],
  anchorSpike: [['range', 2, 'protect'], ['pylon', null, 'protect'], ['turns', 2, 'muted']],
  repair: [['range', 1, 'protect'], ['heal', 1, 'good'], { t: 'AFG' }],
  patch: [['range', 1, 'protect'], ['heal', 2, 'good'], ['diamond', '−2', 'caution'], { t: 'ally' }],
  swap: [['range', 3, 'protect'], ['swap'], { t: 'ally' }],
  shockwave: [['area', 1], ['sword', 1, 'critical'], ['push', 1]],
  groundPound: [['range', 1, 'protect'], ['rock'], { t: 'raise' }],
  hurl: [['range', 1, 'protect'], ['push', 2], { t: 'throw' }],
  shoulderCharge: [['dash'], ['sword', 1, 'critical'], ['push', 1]],
  ricochet: [['line', 4, 'protect'], ['sword', 1, 'critical'], ['push', 1], ['bounce']],
  vault: [['range', 1, 'protect'], ['leap']],
  charge: [['range', 3, 'protect'], ['bomb', 2], ['turns', 1, 'muted']],
  demolish: [['range', 1, 'protect'], ['rock'], { t: 'break' }],
  tow: [['line', 3, 'protect'], ['pull'], { t: 'ally' }],
  shield: [['range', 2, 'protect'], ['shield', null, 'protect'], { t: 'ally' }],
  riftBlink: [['fog', null, 'caution'], ['range', 3, 'protect'], ['leap']],
  mine: [['ore', '+1', 'resource']],
  rebuild: [['wrench'], { t: 'AFG' }],
};

// The same, for skills upgraded to level II in the Gene Lab.
export const SKILL_GLYPHS_II = {
  slam: [['range', 1, 'protect'], ['sword', 2, 'critical'], ['push', 2]],
  brace: [['self', null, 'muted'], ['brace', '−2']],
  tether: [['line', '2–5', 'protect'], ['sword', 1, 'critical'], ['pull']],
  flare: [['range', 3, 'protect'], ['area', 2], ['daze', null, 'caution']],
  anchorSpike: [['range', 2, 'protect'], ['pylon', null, 'protect'], ['turns', 3, 'muted']],
  repair: [['range', 1, 'protect'], ['heal', 2, 'good'], { t: 'AFG' }],
  patch: [['range', 1, 'protect'], ['heal', 3, 'good'], ['diamond', 'all', 'caution'], { t: 'ally' }],
  swap: [['range', 4, 'protect'], ['swap'], { t: 'ally' }],
  shockwave: [['area', 1], ['sword', 2, 'critical'], ['push', 1]],
  groundPound: [['range', 2, 'protect'], ['rock'], { t: 'raise' }],
  hurl: [['range', 1, 'protect'], ['push', 3], { t: 'throw' }],
  shoulderCharge: [['dash'], ['sword', 2, 'critical'], ['push', 1]],
  ricochet: [['line', 4, 'protect'], ['sword', 1, 'critical'], ['push', 1], ['bounce', '×2']],
  vault: [['range', 1, 'protect'], ['leap'], ['sword', 1, 'critical']],
  charge: [['range', 3, 'protect'], ['bomb', 3], ['turns', 1, 'muted']],
  demolish: [['range', 2, 'protect'], ['rock'], { t: 'break' }],
  tow: [['line', 4, 'protect'], ['pull'], { t: 'ally' }],
  shield: [['range', 2, 'protect'], ['shield', null, 'protect'], ['brace'], { t: 'ally' }],
};

// Body = physical attack (works everywhere). Power = distortion (fog only).
export const ENEMY_GLYPHS = {
  stalk: { body: [['dash'], ['sword', 2, 'critical']] },
  leech: { body: [['range', 1, 'protect'], ['sword', 1, 'critical'], { t: 'drains AFG' }], power: ['Teleport', [['leap']]] },
  shardback: { body: [['range', 1, 'protect'], ['sword', 1, 'critical'], ['shield', 1, 'protect'], ['area', 1, 'critical']] },
  spitter: { body: [['range', 1, 'protect'], ['sword', 1, 'critical']], power: ['Rift bolt', [['line', 4, 'protect'], ['sword', 2, 'critical']]] },
  colossus: { body: [['range', 1, 'protect'], ['sword', 3, 'critical']], power: ['Prism beams', [['line', '∞', 'protect'], ['sword', 2, 'critical'], { t: '×2' }]] },
  hollowed: { body: [['range', 1, 'protect'], ['sword', 2, 'critical']], power: ['Rift blink', [['leap']]] },
  nest: { body: [['spawn', null, 'critical'], { t: 'every 2 turns' }] },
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
  chasm: [['skull', null, 'critical'], { t: 'falls' }],
  sludge: [['sword', 1, 'critical'], { t: 'on entry' }],
  ore: [],
  beacon: [['move', null, 'resource'], { t: 'AFG goal' }],
};

export const SHIFT = {
  collapse: { name: 'Collapse', tone: 'severe' },
  upheaval: { name: 'Upheaval', tone: 'earth' },
  corrode: { name: 'Corrode', tone: 'caution' },
  warp: { name: 'Warp', tone: 'protect' },
  mend: { name: 'Mend', tone: 'good' },
};
