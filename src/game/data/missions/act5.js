// Finale: Māyā, the planet itself. Three missions, and an ending assembled from
// everything the player chose (docs/07_story_and_campaign.md, "Endings").
//
// Every biome's tiles appear here: ^ crystal spire  v vines  * spore pod  > < conveyor
// R rift, plus the usual . , # O ~ $ B. Coordinates are [col, row].

const noDamage = { text: 'No clone takes damage', check: (r) => !r.cloneDamaged, reward: { ore: 2 } };

export const ACT5_INTRO = [
  ['VEDA', 'Every sensor on the Dhruva is reading the same thing. The planet is awake, all of it at once, and it is looking at us.'],
  ['Meera', 'Every mutation, every learned trick. It was studying us. It has been fighting the extraction all along.'],
  ['Vale', 'The board has stopped asking for ore, Commander. It is asking whether you can finish this.'],
  ['Asha', 'Finish it how? That\'s the question, isn\'t it.'],
];

// The three ways to end it, chosen on the bridge after "Everything It Learned".
const finalChoices = (r) => ['a5m3a', ...(r.wound <= 22 || r.flags.listeningField || r.flags.meeraSaved ? ['a5m3b'] : []), 'a5m3c'];

const boss = { enemy: 'maya', id: 'maya', at: [4, 2] };

export const MISSIONS = {
  a5m1: {
    id: 'a5m1',
    title: 'The Ground Wakes',
    location: 'Māyā, everywhere at once',
    type: 'Survive',
    livingGround: true,
    pitch: 'The whole planet is attacking. Not its creatures: the ground itself. Hold until evac.',
    briefing: [
      ['VEDA', 'Shifts are no longer scripted. Every turn, the ground rises up right next to each of you. They are always forecast. Read them.'],
      ['Priya', 'Crystal, vines, conveyors, rifts. It\'s using everything we\'ve ever walked on.'],
      ['Rohan', 'Then we hold the middle and we don\'t stop moving.'],
    ],
    map: [
      '^.v...R.*',
      '.....>>..',
      '.v.R...^.',
      '.........',
      'R.......v',
      '.........',
      '.^...R.v.',
      '..<<.....',
      '*.R...v.^',
    ],
    afg: [4, 4],
    deploy: [[4, 3], [3, 4], [5, 4], [4, 5]],
    units: [
      { enemy: 'stalk', at: [0, 1] },
      { enemy: 'thornwolf', at: [8, 3] },
      { enemy: 'glitch', at: [1, 7] },
      { enemy: 'hound', at: [7, 0] },
    ],
    spawns: { 2: 'thornwolf 0,5', 3: 'hound 8,5', 4: 'echo 4,0', 5: 'spitter 4,8', 6: 'hollowed 0,3' },
    shifts: { 1: 'c 3,2', 2: 'r 5,6; c 0,4', 3: 'u 1,3 E', 4: 'c 2,8; w 0,3 8,5', 5: 'c 6,0' },
    endTurn: 6,
    fuel: 7,
    objective: { type: 'survive' },
    bonus: [noDamage],
    outcomes: [
      {
        when: (r) => !r.squadLost,
        title: 'The squad stands',
        text: ['The ground stills for a moment, as if surprised. Then it starts again, more carefully.'],
        next: 'a5m2',
      },
      {
        when: () => true,
        title: 'Swallowed by the ground',
        text: ['The ground takes the squad whole. VEDA prints them one more time. "There are not many prints left," she says.'],
        next: 'a5m2',
      },
    ],
  },

  a5m2: {
    id: 'a5m2',
    title: 'Everything It Learned',
    location: 'Māyā, the scar',
    type: 'Survive',
    allMutations: true,
    pitch: 'Every trick the planet ever learned from you, all at once. Survive it.',
    briefing: [
      ['VEDA', 'Every mutation the planet has ever developed is active here. Every counter to every tactic you have used, and some you have not.'],
      ['Leo', 'This is what it learned from us. All of it. We taught it this.'],
      ['Meera', 'After this, we have to decide how it ends. Destroy it, talk to it, or run.'],
    ],
    map: [
      '..v.R.v..',
      '.#.....#.',
      '...*.*...',
      'R.......R',
      '..>...<..',
      '.........',
      '.^.R.R.^.',
      '.........',
      '..v...v..',
    ],
    afg: [4, 5],
    deploy: [[3, 5], [5, 5], [3, 4], [4, 6]],
    units: [
      { enemy: 'shardback', at: [0, 0] },
      { enemy: 'bloomer', at: [8, 1] },
      { enemy: 'lurker', at: [0, 7] },
      { enemy: 'maw', at: [8, 7] },
      { enemy: 'trapper', at: [4, 1] },
    ],
    spawns: { 2: 'drone 0,4', 3: 'thornwolf 8,4', 4: 'weaver 4,8', 5: 'hound 0,2' },
    shifts: { 1: 'c 0,3', 2: 'r 8,3; c 3,6', 3: 'u 1,5 E; c 5,6', 4: 'c 4,0', 5: 'c 2,7; c 6,7' },
    endTurn: 6,
    fuel: 7,
    objective: { type: 'survive' },
    bonus: [noDamage],
    outcomes: [
      {
        when: (r) => !r.squadLost,
        title: 'It has nothing left to teach',
        text: ['The last of the planet\'s tricks fails against you. In the silence after, its eye opens over the scar.', 'Choose how it ends.'],
        next: finalChoices,
      },
      {
        when: () => true,
        title: 'Overwhelmed',
        text: ['Everything it learned was enough, this time. But it is tired too. Its eye opens over the scar.', 'Choose how it ends.'],
        next: finalChoices,
      },
    ],
  },

  a5m3a: {
    id: 'a5m3a',
    title: 'Silence',
    location: 'Māyā, the eye',
    type: 'Boss',
    choice: 'Destroy it',
    pitch: 'Kill the planet\'s eye. End the distortion by ending the thing that dreams it.',
    briefing: [
      ['VEDA', 'Māyā. It takes 2 less damage unless the field covers its centre. Every turn it uses a different biome\'s attack, and calls a collapse under one of you.'],
      ['Vale', 'The seismic charge is armed, if it comes to that. Kill it, Commander, and the planet is ours.'],
      ['Elena', 'If we do this, there\'s no taking it back.'],
    ],
    map: [
      '.R..^..R.',
      '.........',
      '.........',
      '.........',
      'v.R...R.v',
      '.........',
      '.........',
      '.*.....*.',
      '..>...<..',
    ],
    afg: [4, 6],
    deploy: [[3, 5], [5, 5], [3, 7], [5, 7]],
    units: [boss, { enemy: 'weaver', at: [0, 2] }, { enemy: 'thornwolf', at: [8, 5] }, { enemy: 'drone', at: [0, 6] }],
    spawns: { 2: 'hound 8,1', 3: 'glitch 0,4', 4: 'thornwolf 8,6', 5: 'weaver 0,1', 6: 'hound 8,3', 7: 'maw 0,7' },
    shifts: { 1: 'c 2,4', 2: 'r 6,4; c 1,0', 3: 'u 2,6 E; c 7,0', 4: 'c 1,7; w 0,8 8,8', 5: 'c 6,5', 6: 'c 2,5', 7: 'c 6,1' },
    endTurn: 9,
    fuel: 10,
    objective: { type: 'kill', targets: ['maya'], label: 'Silence Māyā' },
    bonus: [noDamage],
    outcomes: [
      {
        when: (r) => r.success,
        title: 'Silence',
        text: ['The eye closes. The fog thins, then lifts. For the first time since landfall, the ground stays exactly where it is.', 'It is very, very quiet.'],
        effects: { flags: { ending: 'destroy' } },
        next: 'act5_end',
      },
      {
        when: () => true,
        title: 'The eye stays open',
        text: ['You can\'t kill it. The Dhruva\'s last shuttle lifts the squad off a planet that is still watching.'],
        effects: { flags: { ending: 'fallen' } },
        next: 'act5_end',
      },
    ],
  },

  a5m3b: {
    id: 'a5m3b',
    title: 'The Accord',
    location: 'Māyā, the eye',
    type: 'Defend',
    choice: 'Make peace',
    pitch: 'Plant a listening stone in front of its eye and hold it there while the planet decides what you are.',
    briefing: [
      ['Meera', 'The stone is the field turned around: instead of telling the ground to be still, it asks. Keep it standing. Let it hear us.'],
      ['VEDA', 'Māyā will test you. It will use everything. You do not have to kill it. You have to still be there at the end.'],
      ['Vale', 'The Consortium does not negotiate with geology, Commander.'],
      ['Asha', 'Then the Consortium can watch.'],
    ],
    map: [
      '.R..^..R.',
      '.........',
      '.........',
      '.........',
      'v.R...R.v',
      '.........',
      '.........',
      '.*.....*.',
      '..>...<..',
    ],
    afg: [4, 6],
    deploy: [[3, 6], [5, 6], [3, 7], [5, 7]],
    units: [boss, { object: 'stone', id: 'stone', at: [4, 5] }, { enemy: 'thornwolf', at: [0, 3] }, { enemy: 'hound', at: [8, 5] }],
    spawns: { 2: 'glitch 8,1', 3: 'thornwolf 0,6', 4: 'hound 8,7', 5: 'weaver 0,1', 6: 'maw 8,3' },
    shifts: { 1: 'c 2,4', 2: 'r 6,4; c 1,0', 3: 'u 2,6 E; c 7,0', 4: 'c 1,7; w 0,8 8,8', 5: 'c 6,5', 6: 'c 2,5' },
    endTurn: 7,
    fuel: 8,
    objective: { type: 'protect', target: 'stone', label: 'listening stone' },
    bonus: [noDamage],
    outcomes: [
      {
        when: (r) => r.success && r.wound <= 12 && (r.flags.labResearch || r.flags.echoSaved) && (r.flags.teachPlanet || r.flags.echoHope || r.flags.yunaTaught),
        title: 'Becoming',
        text: [
          'The planet hears you, and it answers with an offer. Not peace. Belonging.',
          'Some of the crew walk into the fog and do not come back, not because it took them but because they chose to stay. The fog takes them gently, the way Amara said it would.',
        ],
        effects: { flags: { ending: 'join' } },
        next: 'act5_end',
      },
      {
        when: (r) => r.success,
        title: 'The Accord',
        text: ['On the seventh turn the eye stops attacking. The ground around the stone goes perfectly still, then the stillness spreads.', 'It has heard you. It has decided you can stay, if you stop cutting.'],
        effects: { flags: { ending: 'peace' } },
        next: 'act5_end',
      },
      {
        when: () => true,
        title: 'Not heard',
        text: ['The stone breaks. Whatever you wanted to say, it didn\'t hear it. The Dhruva leaves with the eye still open behind it.'],
        effects: { flags: { ending: 'fallen' } },
        next: 'act5_end',
      },
    ],
  },

  a5m3c: {
    id: 'a5m3c',
    title: 'Lift Off',
    location: 'Māyā, the last pad',
    type: 'Relocate',
    choice: 'Leave',
    pitch: 'Get the AFG to the last launch pad and go home. Let the planet keep itself.',
    briefing: [
      ['Rohan', 'There\'s nothing we can do here that doesn\'t end with one of us dead for good. We leave.'],
      ['VEDA', 'The last launch pad is south-west. The AFG must reach it to power the lift.'],
      ['Vale', 'Leaving forfeits the Consortium\'s claim, Commander. And your contract.'],
      ['Asha', 'Good.'],
    ],
    map: [
      '.R..^..R.',
      '.........',
      '.........',
      '.........',
      'v.R...R.v',
      '.........',
      '.........',
      '.*.....*.',
      '.B>...<..',
    ],
    afg: [4, 5],
    deploy: [[3, 5], [5, 5], [4, 6], [3, 6]],
    units: [boss, { enemy: 'hound', at: [0, 3] }, { enemy: 'thornwolf', at: [8, 6] }],
    spawns: { 2: 'weaver 8,1', 3: 'hound 0,6', 4: 'glitch 8,7', 5: 'thornwolf 0,1', 6: 'hound 8,3' },
    shifts: { 1: 'c 6,6', 2: 'r 2,6; c 7,2', 3: 'u 0,5 E; c 3,7', 4: 'c 6,7; r 1,6', 5: 'c 2,7' },
    endTurn: 8,
    fuel: 9,
    objective: { type: 'relocate', to: [1, 8] },
    bonus: [noDamage],
    outcomes: [
      {
        when: (r) => r.success,
        title: 'Lift off',
        text: ['The Dhruva climbs out of the fog. Below, the ground ripples once, the way water does after a stone, and is still.'],
        effects: { flags: { ending: 'escape' } },
        next: 'act5_end',
      },
      {
        when: () => true,
        title: 'Left behind',
        text: ['The AFG never reaches the pad. The shuttle lifts with whoever is left aboard. Some of the squad stay on Kṣetra-4, whether they wanted to or not.'],
        effects: { flags: { ending: 'fallen' } },
        next: 'act5_end',
      },
    ],
  },
};

// The ending: a core ending by how it ended, the Planet Wound and the company,
// then one epilogue card per story thread (docs/07_story_and_campaign.md).
export function act5Epilogue(c) {
  const f = c.flags;
  const lines = [];
  const company = (c.strikes ?? 0) <= 1 ? 'pleased' : 'furious';
  switch (f.ending) {
    case 'destroy':
      lines.push(c.wound >= 20 ? 'ENDING: THE DEAD WORLD. Māyā is silent, and so is everything that lived on it. The Consortium strips Kṣetra-4 to the bone.' : 'ENDING: SILENCE. Māyā is gone. The fog lifts, the ground stays still, and the drills come down by the thousand.');
      lines.push(company === 'pleased' ? 'Vale is promoted. Your name is on a plaque in a boardroom you will never see.' : 'The Consortium takes the planet and the credit. Your contract is quietly ended.');
      break;
    case 'peace':
      lines.push('ENDING: THE ACCORD. The planet lets you stay, so long as you stop cutting. The Dhruva becomes a station, then a settlement, then a home.');
      lines.push(company === 'pleased' ? 'The Consortium calls it a "strategic pause" and sends lawyers. The ground swallows their shuttle, gently, and returns it empty.' : 'The Consortium calls it mutiny. Nobody on Kṣetra-4 cares any more.');
      break;
    case 'join':
      lines.push('ENDING: BECOMING. Some of you stayed, and became part of it. The planet learned one more thing from you: what it is like to choose.');
      lines.push('The Dhruva\'s logs end with a single line from VEDA: "Some of the crew are still aboard. Some are the ground now. Both are well."');
      break;
    case 'escape':
      lines.push('ENDING: THE LONG WAY HOME. You left Kṣetra-4 to itself. No ore, no claim, no contract. Everyone who was still a person came home.');
      lines.push(company === 'pleased' ? 'The Consortium is disappointed, but you were useful once. They will send someone else.' : 'The Consortium blacklists the whole crew. The crew throws a party.');
      break;
    default:
      lines.push('ENDING: UNFINISHED. The planet is still awake, still watching, still learning. Someone else will have to finish this.');
  }
  // Epilogue cards.
  if (f.meeraSaved) lines.push(f.ending === 'peace' || f.ending === 'join' ? 'Meera Iyer: she was right. The field was a conversation, and in the end, she was the one who spoke.' : 'Meera Iyer: she never forgave the ending. She still writes to the planet, every night, in equations.');
  else if (f.geneVault) lines.push('The gene vault\'s marines: printed half-price, again and again. Ravi Kapoor keeps count. Mei Lin stopped counting.');
  if (c.roster.leo) lines.push(f.ending === 'destroy' ? 'Leo Brandt: he warned you on the first day. He doesn\'t say it again. He doesn\'t have to.' : 'Leo Brandt: the first Hollowed, the last to stop fighting. He sleeps with the window open now.');
  if (c.roster.marta) lines.push('Marta Kowalczyk: she held one base for a year and a planet\'s edge for a campaign. She finally stands down.');
  if (f.vedaTalked) lines.push('VEDA: she kept the Overseer\'s last words. "Then you hold it. Someone must." She is still holding it.');
  else if (f.vedaFree) lines.push('VEDA: free of the Consortium\'s reports since the flats. She files her own now, to nobody.');
  if (f.clonedArjun) lines.push('Arjun Mehta: he woke the planet. Printed again, he spent every life trying to undo it.');
  if (c.roster.ilsa || c.roster.tomas) lines.push('The Sagara\'s survivors: eleven years lost, and in the end, they were the ones who knew the way home.');
  if (f.echoSaved) lines.push('Echo: she draws the planet every day. In the last drawing, it is smiling.');
  if (f.companyPath) lines.push('Kade and Rosa: the Consortium\'s agents filed their final report. Rosa\'s copy says something different from Kade\'s.');
  const deaths = Object.values(c.roster).reduce((n, r) => n + (r.deaths ?? 0), 0);
  lines.push(deaths ? `The clones died ${deaths} times between them. Every death is on the Memorial.` : 'No clone died. Nobody on Kṣetra-4 believes it.');
  lines.push(`The planet learned ${c.mutations.length} of your tricks. Planet Wound at the end: ${c.wound}.`);
  return lines;
}
