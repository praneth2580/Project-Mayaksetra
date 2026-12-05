// Every campaign mission, keyed by id. Each act's file sets its own missions;
// here they are merged and tagged with their act and biome.
import { MISSIONS as ACT1 } from './act1.js';
import { MISSIONS as ACT2 } from './act2.js';
import { MISSIONS as ACT3 } from './act3.js';
import { MISSIONS as ACT4 } from './act4.js';
import { MISSIONS as ACT5 } from './act5.js';

const BY_ACT = { 1: [ACT1, 'flats'], 2: [ACT2, 'overgrowth'], 3: [ACT3, 'lab'], 4: [ACT4, 'epicentre'], 5: [ACT5, 'maya'] };

export const MISSIONS = {};
for (const [act, [missions, biome]] of Object.entries(BY_ACT)) {
  for (const m of Object.values(missions)) MISSIONS[m.id] = { ...m, act: Number(act), biome: m.biome ?? biome };
}
