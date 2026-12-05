// "The planet learns": counters to the player's favourite tactics.
// stat: which campaign statistic triggers it; weight: how strongly it counts.
export const MUTATIONS = {
  rootedClaws: { name: 'Rooted Claws', stat: 'pushes', weight: 1, text: 'Enemies ignore the first push each turn.' },
  shiftSense: { name: 'Shift-sense', stat: 'shiftKills', weight: 2, text: 'Low-tier enemies dodge shifts even when Disoriented.' },
  barbed: { name: 'Barbed', stat: 'pulls', weight: 1.5, text: 'Pulling an enemy deals 1 damage to the puller.' },
  fieldHardened: { name: 'Field-hardened', stat: 'fieldKills', weight: 1, text: 'Enemies take 1 less damage inside the field.' },
  deepSpawn: { name: 'Deep Spawn', stat: 'spawnCancels', weight: 2, text: 'Spawns under the field move to the nearest fog tile instead of being cancelled.' },
  sureFooted: { name: 'Sure-footed', stat: 'chasmKills', weight: 2, text: 'Each enemy survives its first fall into a chasm.' },
  grudge: { name: 'Grudge', stat: 'favourite', weight: 1, text: 'Enemies go after your most-used clone.' },
};
