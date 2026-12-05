// The campaign's acts: names, biome, quota, first mission, intro and ending.
// See docs/07_story_and_campaign.md.
import { ACT1_INTRO, act1Epilogue } from './missions/act1.js';
import { ACT2_INTRO, act2Epilogue } from './missions/act2.js';

export const ACTS = {
  1: {
    title: 'Crystal Flats',
    subtitle: 'A routine mining job',
    biome: 'flats',
    quota: 12,
    first: 'a1m1',
    intro: ACT1_INTRO,
    epilogue: act1Epilogue,
  },
  2: {
    title: 'The Overgrowth',
    subtitle: 'The planet is alive',
    biome: 'overgrowth',
    quota: 16,
    first: 'a2m1',
    intro: ACT2_INTRO,
    epilogue: act2Epilogue,
  },
};

export const actOf = (c) => ACTS[c?.act ?? 1];
