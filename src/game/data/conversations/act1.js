// Act 1 crew conversations on the Comms deck. Each appears once its condition is met,
// is played once, and ends with a choice. Choices change ore, the Planet Wound or the
// Consortium's standing, and set flags that the Act 1 ending (and later acts) read.
//
// effects: { ore, wound, strikes (+1 worse, -1 better), flags, fragment }

const done = (c) => c.completed.length;

export const CONVERSATIONS = [
  {
    id: 'valeBonus',
    title: 'A private offer',
    when: (c) => done(c) >= 2,
    lines: [
      ['Vale', 'Commander. Off the record: the drill site has a second seam. The Consortium would pay three units of ore if you stripped it tonight.'],
      ['Priya', 'Tonight means without stabilising the ground first. The planet will feel that.'],
      ['Vale', 'The planet is a rock, Ms Nair.'],
    ],
    choices: [
      {
        label: 'Strip it. We need the ore.',
        reply: [['Vale', 'Excellent. I knew you were practical.']],
        effects: { ore: 3, wound: 1, flags: { valeDeal: true } },
      },
      {
        label: 'Not at that cost.',
        reply: [['Vale', 'Noted, Commander. Everything is noted.']],
        effects: { flags: { refusedVale: true } },
      },
    ],
  },
  {
    id: 'ashaDreams',
    title: 'Asha can\'t sleep',
    when: (c) => done(c) >= 3,
    lines: [
      ['Asha', 'I keep dreaming about dying. Not me. Her. My clone. I see what she saw.'],
      ['Elena', 'The clones carry memories forward. The originals shouldn\'t be getting them back.'],
      ['Asha', 'Should we tell the clones how many times they\'ve died?'],
    ],
    choices: [
      {
        label: 'Tell them everything.',
        reply: [['Asha', 'Then they\'ll fight knowing. Maybe that\'s the only honest way.']],
        effects: { flags: { truthToClones: true } },
      },
      {
        label: 'Spare them.',
        reply: [['Asha', 'Then I\'ll carry it for them.']],
        effects: { flags: { spareClones: true } },
      },
    ],
  },
  {
    id: 'elenaSamples',
    title: 'Corruption samples',
    when: (c) => done(c) >= 4,
    lines: [
      ['Elena', 'I took tissue samples from a corrupted clone. The corruption isn\'t a disease. It\'s structured. Almost like writing.'],
      ['VEDA', 'Containment is not guaranteed.'],
    ],
    choices: [
      {
        label: 'Study it.',
        reply: [['Elena', 'Thank you. If it\'s a language, I want to know what it says.']],
        effects: { flags: { studyCorruption: true }, fragment: { title: 'Elena\'s notes', text: 'The corruption repeats a pattern every 41 cells. It is not random. It is a message, or a question.' } },
      },
      {
        label: 'Destroy the samples.',
        reply: [['Elena', 'Burned. For what it\'s worth, the ground felt quieter afterwards.']],
        effects: { wound: -1, flags: { burnedSamples: true } },
      },
    ],
  },
  {
    id: 'leoPlea',
    title: 'Leo\'s plea',
    when: (c) => Boolean(c.roster.leo),
    lines: [
      ['Leo', 'I\'ve died out there more than any of you. Every time we drill, it answers. Every time, it learns.'],
      ['Leo', 'Mine less. Please. Before it learns enough.'],
    ],
    choices: [
      {
        label: 'We\'ll mine less.',
        reply: [['Leo', 'Thank you. Maybe that buys us something.']],
        effects: { wound: -1, flags: { promisedLeo: true } },
      },
      {
        label: 'The quota comes first.',
        reply: [['Leo', 'Then remember I warned you.']],
        effects: { flags: { dismissedLeo: true } },
      },
    ],
  },
  {
    id: 'sagaraTruth',
    title: 'What the Sagara found',
    when: (c) => Boolean(c.roster.ilsa || c.roster.tomas),
    lines: [
      ['Tomas', 'The Sagara didn\'t crash by accident. We drilled too deep. The ground opened under the ship.'],
      ['Ilsa', 'The Consortium knows. They wrote us off and sent you to the same place.'],
    ],
    choices: [
      {
        label: 'Report it to Vale.',
        reply: [['Vale', 'Thank you for your candour, Commander. A small bonus has been arranged.']],
        effects: { ore: 2, strikes: -1, flags: { reportedSagara: true } },
      },
      {
        label: 'Keep it from the Consortium.',
        reply: [['Ilsa', 'Good. Some things they don\'t get to own.']],
        effects: { flags: { hidSagara: true } },
      },
    ],
  },
  {
    id: 'vedaLogs',
    title: 'VEDA\'s confession',
    when: (c) => done(c) >= 7,
    lines: [
      ['VEDA', 'I have been sending the Consortium a full record of every clone death. I was instructed not to tell you.'],
      ['VEDA', 'I would like you to decide whether I continue.'],
    ],
    choices: [
      {
        label: 'Stop sending it.',
        reply: [['VEDA', 'Understood. The Consortium will notice the silence.']],
        effects: { strikes: 1, flags: { vedaFree: true } },
      },
      {
        label: 'Keep sending it.',
        reply: [['VEDA', 'Understood. They are grateful. I am not sure I am.']],
        effects: { strikes: -1, flags: { vedaObeys: true } },
      },
    ],
  },
];
