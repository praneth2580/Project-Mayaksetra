// Act 2 crew conversations on the Comms deck (see act1.js for the format).
const missionsInAct = (c) => c.completed.length - (c.actStart ?? 0);

export const CONVERSATIONS = [
  {
    id: 'valeBurn',
    title: 'A road through the green',
    when: (c) => missionsInAct(c) >= 2,
    lines: [
      ['Vale', 'The Consortium wants a mining road cut through the basin. The fastest way is fire. You have the incendiaries.'],
      ['Amara', 'If you burn it, it grows back angrier. I have watched it happen.'],
      ['Vale', 'Then we burn it again. Commander?'],
    ],
    choices: [
      {
        label: 'Burn the road.',
        reply: [['Vale', 'Splendid. Two units of ore are already moving along it.']],
        effects: { ore: 2, wound: 2, strikes: -1, flags: { burnedJungle: true } },
      },
      {
        label: 'No fire.',
        reply: [['Vale', 'The Consortium will note your reluctance.']],
        effects: { strikes: 1, flags: { refusedBurn: true } },
      },
    ],
  },
  {
    id: 'yunaListens',
    title: 'Yuna listens',
    when: (c) => Boolean(c.roster.yuna),
    lines: [
      ['Yuna', 'When I was alone out there, I talked to it. Out loud. Mostly so I wouldn\'t forget how.'],
      ['Yuna', 'After a while, the vines stopped growing across my path. Coincidence, probably.'],
    ],
    choices: [
      {
        label: 'Teach me how you listened.',
        reply: [['Yuna', 'Stop cutting. Stand still. Wait. That\'s all of it.']],
        effects: { wound: -1, flags: { yunaTaught: true }, fragment: { title: 'Yuna\'s method', text: 'The jungle answers stillness. It reads intention from movement, like an animal does.' } },
      },
      {
        label: 'It\'s a jungle, Yuna.',
        reply: [['Yuna', 'Sure. A jungle that buried a base in one night.']],
        effects: { flags: { yunaDismissed: true } },
      },
    ],
  },
  {
    id: 'sofiaDead',
    title: 'The base\'s dead',
    when: (c) => Boolean(c.roster.sofia),
    lines: [
      ['Sofia', 'There are forty-one graves behind the Fallen Base. I dug most of them.'],
      ['Nell', 'And forty-one suits of gear in them. Good alloy. Just saying.'],
    ],
    choices: [
      {
        label: 'Leave them in peace.',
        reply: [['Sofia', 'Thank you. I\'ll put up a marker. The Dhruva\'s name, next to the Sagara\'s.']],
        effects: { flags: { gravesKept: true }, fragment: { title: 'The graves', text: 'Every grave behind the base has a vine growing out of it. Only those. The jungle tends them.' } },
      },
      {
        label: 'Strip the gear.',
        reply: [['Sofia', 'Fine. Don\'t ask me to help.']],
        effects: { ore: 3, flags: { gravesRobbed: true } },
      },
    ],
  },
  {
    id: 'amaraCure',
    title: 'A cure for the fog',
    when: (c) => Boolean(c.roster.amara),
    lines: [
      ['Amara', 'My cuttings pull corruption out of a body. Slowly. With Dr. Cruz\'s notes, perhaps faster.'],
      ['Vale', 'A cure for corruption would be worth a great deal to the Consortium. Sell it to us and I will make it worth your while.'],
    ],
    choices: [
      {
        label: 'Work on the cure.',
        reply: [['Elena', 'Clones leave the Med Bay a mission sooner from now on. It\'s a start.']],
        effects: { flags: { corruptionCure: true } },
      },
      {
        label: 'Sell it to the Consortium.',
        reply: [['Vale', 'Four units of ore and my gratitude. The cure itself will be... managed.']],
        effects: { ore: 4, strikes: -1, flags: { soldCure: true } },
      },
    ],
  },
  {
    id: 'meeraVoice',
    title: 'The field is a voice',
    when: (c) => Boolean(c.roster.meera),
    lines: [
      ['Meera', 'Every time the AFG switches on, the ground around it agrees to stay still. It agrees. Do you understand what that means?'],
      ['Priya', 'That something down there is choosing.'],
    ],
    choices: [
      {
        label: 'Then let\'s learn to talk to it.',
        reply: [['Meera', 'My assistant, Kofi, will want to hear this. If we ever find the lab.']],
        effects: { flags: { meeraResearch: true }, fragment: { title: 'Meera\'s question', text: 'If the planet can agree, it can refuse. Everything we have built assumes it never will.' } },
      },
      {
        label: 'Then let\'s make it a weapon.',
        reply: [['Meera', 'You sound like the people who built the lab.']],
        effects: { flags: { fieldWeapon: true } },
      },
    ],
  },
  {
    id: 'ashaAlive',
    title: 'Asha says it aloud',
    when: (c) => missionsInAct(c) >= 6,
    lines: [
      ['Asha', 'It\'s alive. Not the jungle. The planet. All of it. The crystals, the fog, the beasts. One thing.'],
      ['Rohan', 'If the crew hears that, half of them won\'t go down again.'],
    ],
    choices: [
      {
        label: 'Tell the crew.',
        reply: [['Asha', 'They deserve to know what they\'re fighting. Or what\'s fighting them.']],
        effects: { flags: { crewKnows: true } },
      },
      {
        label: 'Not yet.',
        reply: [['Asha', 'Then you and I carry it.']],
        effects: { flags: { truthKept: true } },
      },
    ],
  },
];
