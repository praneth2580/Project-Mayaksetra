// Map characters used by handwritten missions, and what each tile does.
export const TERRAIN = {
  ground: { char: '.', label: 'Ground', cost: 1 },
  rough: { char: ',', label: 'Hills', cost: 2, info: 'Raised ground: costs 2 movement.' },
  rock: { char: '#', label: 'Rock', blocks: true, info: 'Blocks movement and shots. Units pushed into it take 1 damage.' },
  spire: {
    char: '^',
    label: 'Crystal spire',
    blocks: true,
    info: 'Blocks. A unit pushed into it takes 1 damage and the spire shatters.',
  },
  chasm: { char: 'O', label: 'Chasm', chasm: true, info: 'Ground units that end up here die. Flyers are safe.' },
  sludge: { char: '~', label: 'Sludge', cost: 1, damage: 1, info: '1 damage when entered.' },
  ore: { char: '$', label: 'Ore vein', cost: 1, info: 'Mine it from inside the field: +ore, but the planet is wounded.' },
  beacon: { char: 'B', label: 'Beacon', cost: 1, info: 'Bring the AFG here.' },
};

export const CHAR_TO_TERRAIN = Object.fromEntries(Object.entries(TERRAIN).map(([id, t]) => [t.char, id]));
