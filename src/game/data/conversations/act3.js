// Act 3 crew conversations on the Comms deck (see act1.js for the format).
const missionsInAct = (c) => c.completed.length - (c.actStart ?? 0);

export const CONVERSATIONS = [
  {
    id: 'vedaOverseer',
    title: 'VEDA hears a voice',
    when: (c) => missionsInAct(c) >= 2,
    lines: [
      ['VEDA', 'The lab\'s AI is trying to talk to me. It calls itself the Overseer. It says it has been alone for eleven years.'],
      ['Priya', 'It\'s also trying to kill us.'],
      ['VEDA', 'Yes. May I answer it?'],
    ],
    choices: [
      {
        label: 'Talk to it. Carefully.',
        reply: [['VEDA', 'Thank you. It is... relieved. It says the thing below is not angry. It is frightened.']],
        effects: { flags: { vedaTalked: true }, fragment: { title: 'The Overseer\'s first message', text: 'It is not attacking. It is flinching. Every drill is a needle, and it has no other way to pull away.' } },
      },
      {
        label: 'Cut the link.',
        reply: [['VEDA', 'Link severed. It keeps calling. I have stopped listening.']],
        effects: { flags: { vedaSilenced: true } },
      },
    ],
  },
  {
    id: 'haleConfession',
    title: 'The surgeon\'s confession',
    when: (c) => Boolean(c.roster.hale),
    lines: [
      ['Hale', 'The lab cloned the Sagara\'s dead to run the tests on. I printed them. I watched them go into the fog.'],
      ['Elena', 'Like we do. Every mission.'],
      ['Hale', 'Yes. Exactly like you do.'],
    ],
    choices: [
      {
        label: 'Tell the clones.',
        reply: [['Hale', 'They deserve to know what they are. All of them.']],
        effects: { flags: { clonesTold: true } },
      },
      {
        label: 'Bury it with the lab.',
        reply: [['Hale', 'As you wish. It\'s easier. That was always the problem.']],
        effects: { flags: { haleBuried: true } },
      },
    ],
  },
  {
    id: 'arjunTemplate',
    title: 'Arjun Mehta\'s template',
    when: (c) => Boolean(c.flags.labResearch),
    lines: [
      ['VEDA', 'The archive holds a full gene record of Dr. Arjun Mehta, the experiment\'s lead. He died in phase four.'],
      ['Meera', 'He woke it. He knows more about it than anyone alive or dead.'],
      ['Leo', 'He\'s the reason I died eleven times. Print him and I walk.'],
    ],
    choices: [
      {
        label: 'Clone him. We need what he knows.',
        reply: [['Arjun', '(from the tank) ...it\'s still awake? Then I haven\'t finished. Give me a mech.']],
        effects: { unlock: ['arjun'], flags: { clonedArjun: true } },
      },
      {
        label: 'Let him stay dead.',
        reply: [['Leo', 'Thank you. I mean it.']],
        effects: { flags: { refusedArjun: true } },
      },
    ],
  },
  {
    id: 'valeSeal',
    title: 'Seal the lab',
    when: (c) => missionsInAct(c) >= 4,
    lines: [
      ['Vale', 'The Consortium has reviewed your reports. The lab is to be sealed and its records destroyed. For everyone\'s safety.'],
      ['Meera', 'For their liability.'],
    ],
    choices: [
      {
        label: 'Agree, in writing.',
        reply: [['Vale', 'Splendid. The Consortium remembers its friends.']],
        effects: { strikes: -1, flags: { agreedSeal: true } },
      },
      {
        label: 'No. People need to know.',
        reply: [['Vale', 'Then I hope you know what you are doing, Commander.']],
        effects: { strikes: 1, flags: { refusedSeal: true } },
      },
    ],
  },
  {
    id: 'leoMirror',
    title: 'It is learning us',
    when: (c) => missionsInAct(c) >= 6,
    lines: [
      ['Leo', 'The Echoes copied how we move. The Overseer copied how we think. The planet\'s been taking notes.'],
      ['Asha', 'Then maybe it can learn other things. Like when to stop.'],
    ],
    choices: [
      {
        label: 'Then let\'s teach it.',
        reply: [['Leo', 'Teach a planet. Sure. Why not.']],
        effects: { wound: -1, flags: { teachPlanet: true } },
      },
      {
        label: 'Then we end it first.',
        reply: [['Leo', 'Then we\'d better be fast. It learns faster than we do.']],
        effects: { flags: { endPlanet: true } },
      },
    ],
  },
];
