// Act 4 crew conversations on the Comms deck (see act1.js for the format).
// Several set flags the finale's endings read.
const missionsInAct = (c) => c.completed.length - (c.actStart ?? 0);

export const CONVERSATIONS = [
  {
    id: 'valeCharge',
    title: 'The seismic charge',
    when: (c) => missionsInAct(c) >= 2,
    lines: [
      ['Vale', 'The Consortium has shipped a seismic charge to the Dhruva. Placed at the Epicentre, it ends the distortion permanently.'],
      ['Meera', 'It ends the planet permanently. That is what "permanently" means here.'],
      ['Vale', 'The board would like your support, Commander. In writing.'],
    ],
    choices: [
      {
        label: 'You have it.',
        reply: [['Vale', 'Excellent. The charge will be ready when you are.']],
        effects: { strikes: -1, flags: { backedCharge: true } },
      },
      {
        label: 'Not while I command this ship.',
        reply: [['Vale', 'Then the board may have to find another commander.']],
        effects: { strikes: 1, flags: { refusedCharge: true } },
      },
    ],
  },
  {
    id: 'echoDreams',
    title: 'Echo\'s drawings',
    when: (c) => Boolean(c.roster.echoSubject),
    lines: [
      ['Echo', 'I lived in the red for two years. It never hurt me. It just watched, and sometimes it hummed.'],
      ['Echo', 'It doesn\'t hate you. It doesn\'t know what you are. It only knows the drills.'],
    ],
    choices: [
      {
        label: 'Could it learn what we are?',
        reply: [['Echo', 'It\'s learning right now. That\'s all it\'s been doing.']],
        effects: { wound: -1, flags: { echoHope: true } },
      },
      {
        label: 'It\'s killed us a hundred times.',
        reply: [['Echo', 'And you\'ve cut it a thousand.']],
        effects: { flags: { echoDoubt: true } },
      },
    ],
  },
  {
    id: 'meeraListen',
    title: 'Meera\'s last theory',
    when: (c) => Boolean(c.roster.meera) && missionsInAct(c) >= 4,
    lines: [
      ['Meera', 'If the field is an agreement, then the planet can agree to other things. Not to attack. Not to be cut.'],
      ['Priya', 'You want to negotiate with a planet.'],
      ['Meera', 'I want to stop being the thing it\'s afraid of.'],
    ],
    choices: [
      {
        label: 'Build the listening field.',
        reply: [['Meera', 'Kofi and I will tune the AFG. If we get the chance, it will hear us.']],
        effects: { flags: { listeningField: true } },
      },
      {
        label: 'There\'s no time.',
        reply: [['Meera', 'There never is. That\'s how we got here.']],
        effects: { flags: { noListening: true } },
      },
    ],
  },
  {
    id: 'crewVote',
    title: 'What the crew wants',
    when: (c) => missionsInAct(c) >= 6,
    lines: [
      ['Rohan', 'The crew took a vote last night. Unofficial.'],
      ['Asha', 'Half want to finish it. Half want to go home. Nobody wants to keep mining.'],
      ['Elena', 'What do you want, Commander?'],
    ],
    choices: [
      {
        label: 'To finish this.',
        reply: [['Rohan', 'Then we\'re with you. To the end.']],
        effects: { flags: { crewFinish: true } },
      },
      {
        label: 'To bring everyone home.',
        reply: [['Asha', 'Then we fly the Dhruva out when it\'s over. Whatever "over" means.']],
        effects: { flags: { crewHome: true } },
      },
    ],
  },
];
