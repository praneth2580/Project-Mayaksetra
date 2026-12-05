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
  // From Act 2 the planet starts countering specific skills (skills: which skill uses count).
  regrowth: { name: 'Regrowth', stat: 'kills', weight: 0.2, minAct: 2, text: 'Wounded enemies in the fog regain 1 HP each turn.' },
  bombSense: { name: 'Bomb-sense', skills: ['charge'], weight: 1.5, minAct: 2, text: 'Enemies back away from bombs just before they explode.' },
  braceBreaker: { name: 'Brace-breaker', skills: ['brace', 'bulwark', 'shield'], weight: 1, minAct: 2, text: 'Enemy attacks ignore Brace.' },
  pylonHunters: { name: 'Structure Hunters', skills: ['anchorSpike', 'turret', 'barricade'], weight: 1, minAct: 2, text: 'Enemies go after your pylons and turrets first.' },
  cloakPiercers: { name: 'Cloak-piercers', skills: ['cloak', 'plantLure', 'taunt'], weight: 1, minAct: 3, text: 'Enemies ignore lures and see through cloaks.' },
  anchorBreakers: { name: 'Anchor-breakers', skills: ['personalAnchor', 'seal', 'linger', 'stretch', 'anchorSpike'], weight: 0.8, minAct: 3, text: 'Spawns ignore pylons and Personal Anchors.' },
  hardenedHide: { name: 'Hardened Hide', stat: 'kills', weight: 0.12, minAct: 4, text: 'Every enemy has 1 more HP.' },
  shiftRiders: { name: 'Shift-riders', skills: ['tremor', 'callShift', 'redirect', 'stabilise'], weight: 1, minAct: 4, text: 'Mid-tier enemies standing on a forecast shift move 2 further.' },
  fieldHunters: { name: 'Field Hunters', stat: 'fieldKills', weight: 0.6, minAct: 2, text: 'Enemies that start inside the field move 1 tile further.' },
};
