// Illustrated story scenes, shown between missions as comic pages (see ui/StoryPages.jsx
// and render/storyArt.js for how the pictures are drawn).
//
// Scenes are keyed by when they play:
//   intro:<act>       replaces the act's opening dialogue
//   after:<mission>   after that mission's debrief (when(c) can depend on the outcome)
//   end:<act>         before the act's ending screen; the finale's depends on the ending
//   log:<mission>     a one-panel Commander's log line, for missions without a scene
// A panel: { scene, lines: [[speaker, text]...], when?(c) }. 'Below' is the planet's side.

const S = (bg, props = [], cast = [], fx = []) => ({ bg, props, cast, fx });
const has = (c, id) => Boolean(c.roster?.[id]) && !c.lostTemplates?.includes(id);
const flag = (c, f) => Boolean(c.flags?.[f]);

const CREW = [['human:rohan', 54, 100], ['human:asha', 76, 101], ['human:priya', 116, 101, { flip: true }], ['human:elena', 138, 100, { flip: true }]];
const SQUAD = [['mech:rohan', 72, 100], ['mech:asha', 120, 98, { flip: true }], ['mech:priya', 86, 106], ['mech:elena', 108, 106, { flip: true }]];

export const STORY = {
  // ---------- Act 1: Crystal Flats ----------
  'intro:1': {
    title: 'Act 1: Crystal Flats',
    panels: [
      { scene: S('orbit', [['planet', 130, 66, 44], ['dhruva', 30, 26, 1]]), lines: [['VEDA', 'Mining Consortium vessel Dhruva, in orbit over Kṣetra-4. Crew cloning complete.']] },
      { scene: S('bridge', [['screen', 96, 66]], CREW), lines: [['Vale', 'Commander. The Consortium has invested heavily in this planet. Your quota is twelve units of Māyā ore this quarter.']] },
      { scene: S('cloning', [], [['human:asha', 168, 104, { flip: true }]]), lines: [['VEDA', 'Your squad are clones of the crew. If one dies, we print another. They will remember. That is not my decision.'], ['Asha', 'They have our faces. Do they have our nightmares too?']] },
      { scene: S('flats', [['field', 96, 100, 46], ['afg', 96, 98]], SQUAD, ['fog']), lines: [['Priya', 'The surface is unstable. Ground collapses, rock erupts. Inside the Anchor Field it holds. Outside, nothing holds.']] },
    ],
  },
  'after:a1m3': {
    title: 'The Sagara',
    panels: [
      { scene: S('flats', [['wreck', 52, 96]], [['mech:asha', 140, 98, { flip: true }], ['mech:rohan', 158, 100, { flip: true }]], ['fog']), lines: [['Asha', "That's a Consortium hull. An old one. Nobody told us anyone had been here before us."]] },
      { scene: S('bridge', [['screen', 96, 66]], [['human:elena', 60, 100], ['human:rohan', 132, 100, { flip: true }]]), lines: [['VEDA', 'The Sagara. Lost eleven years ago with forty crew. Officially, it never existed.'], ['Rohan', "Then who's been sending the signal?"]] },
    ],
  },
  'after:a1m4a': {
    title: 'The Last Year of the Sagara',
    when: (c) => flag(c, 'survivorsSaved') || flag(c, 'survivorsPartial'),
    panels: [
      { scene: S('flatsNight', [['fire', 96, 98]], [['human:ilsa', 80, 100], ['human:tomas', 112, 100, { flip: true }]], ['memory']), lines: [['Ilsa', 'We came for the ore, like you. For a year the ground only shook. We made jokes about it.']] },
      { scene: S('flatsNight', [], [['human:soldier', 60, 100], ['hollow:soldier', 100, 98], ['hollow:soldier', 130, 99]], ['fog', 'memory']), lines: [['Tomas', 'Then it started answering. The ones who worked out in the fog came back... different. Then they stopped coming back.']] },
      { scene: S('orbit', [['planet', 130, 66, 44]], [], []), lines: [['Ilsa', 'Your Consortium knew. They stopped answering our calls the week the ground learned to bite.']] },
    ],
  },
  'after:a1m6': {
    title: 'Leo Brandt',
    when: (c) => has(c, 'leo'),
    panels: [
      { scene: S('flats', [], [['hollow:leo', 96, 100], ['mech:rohan', 56, 100], ['mech:asha', 138, 100, { flip: true }]], ['fog']), lines: [['VEDA', 'The Hollowed ranger is Leo Brandt, Sagara survey team. Corruption four. Eleven years in the fog.']] },
      { scene: S('bridge', [], [['human:leo', 104, 100, { flip: true }], ['human:elena', 76, 100]]), lines: [['Leo', "You still think it's a rock? Out there it watched us. It learned which way we jumped."]] },
    ],
  },
  'end:1': {
    title: 'The Glass Giant',
    panels: [
      { when: (c) => flag(c, 'colossusDown'), scene: S('flats', [['spire', 40, 96, 0], ['spire', 152, 98, 1]], [['enemy:colossus', 96, 96], ['mech:rohan', 60, 104]], ['dust', 'flash']), lines: [['Rohan', "It's down. Glass everywhere, and it's still humming."]] },
      { when: (c) => !flag(c, 'colossusDown'), scene: S('flats', [['spire', 40, 96, 0]], [['enemy:colossus', 120, 94], ['mech:asha', 50, 104]], ['beams']), lines: [['Asha', "It's still standing. We got out with the ore. That will have to do."]] },
      { scene: S('dark', [['planet', 96, 60, 36]], [], ['pulse']), lines: [['Below', 'Far beneath the flats, something turned over in its sleep. It remembered the shape of the drill.']] },
      { scene: S('bridge', [['screen', 96, 66]], CREW), lines: [['Vale', 'Excellent work, Commander. The southern basin is next. The Consortium is pleased.']] },
    ],
  },

  // ---------- Act 2: The Overgrowth ----------
  'intro:2': {
    title: 'Act 2: The Overgrowth',
    panels: [
      { scene: S('jungle', [['dhruva', 70, 18, 1]], [], ['spores']), lines: [['VEDA', 'Descending into the southern basin. The Consortium calls it the Overgrowth. The Sagara called it "the gut".']] },
      { scene: S('jungle', [], [['human:elena', 96, 102]], ['spores']), lines: [['Elena', 'The readings are wrong for a jungle. The plants have a pulse. They respond to the drills from forty kilometres away.']] },
      { scene: S('jungle', [], [['human:leo', 96, 102]]), lines: [['Leo', "You still think it's a rock? Go down there and listen. It's breathing."]] },
    ],
  },
  'after:a2m4': {
    title: 'The Fallen Base',
    panels: [
      { scene: S('jungle', [['ruins', 30, 96]], [['hollow:soldier', 150, 100], ['hollow:soldier', 168, 102]], ['fog']), lines: [['VEDA', "The Sagara's base. Eleven years of survey data, and the people who gathered it."]] },
      { scene: S('jungle', [['ruins', 56, 96]], [], ['memory']), lines: [['Base log', 'Day 3,912. The jungle grew over the reactor overnight. It left the lights on for us. We do not know why.']] },
      { when: (c) => has(c, 'marta'), scene: S('jungle', [['ruins', 10, 96]], [['human:marta', 110, 102], ['human:sofia', 130, 102, { flip: true }]]), lines: [['Marta', 'We held this place for eleven years. Thank you for not making it twelve.']] },
      { when: (c) => !has(c, 'marta'), scene: S('jungle', [['ruins', 40, 96]], [['hollow:soldier', 120, 100], ['hollow:soldier', 140, 101], ['hollow:soldier', 160, 102]], ['fog']), lines: [['VEDA', 'Nobody left to save. The Hollowed walk its halls now.']] },
    ],
  },
  'after:a2m9a': {
    title: 'Dr. Meera Iyer',
    when: (c) => flag(c, 'meeraSaved'),
    panels: [
      { scene: S('jungle', [['field', 96, 102, 40]], [['human:meera', 96, 102]]), lines: [['Meera', "The field isn't a wall, Commander. It's a voice. And we have been shouting."]] },
      { scene: S('jungle', [['field', 96, 102, 56], ['afg', 96, 100]], [], ['spores']), lines: [['Meera', 'Stability is not the absence of change. It is an agreement. The planet has been agreeing with the field. It could stop.']] },
    ],
  },
  'after:a2m9b': {
    title: 'The Gene Vault',
    when: (c) => flag(c, 'geneVault'),
    panels: [
      { scene: S('cloning'), lines: [['VEDA', "Templates of the Sagara's soldiers, frozen for eleven years. When I print them, they will remember the cold."]] },
      { scene: S('cloning', [], [['human:ravi', 80, 104], ['human:mei', 112, 104, { flip: true }]]), lines: [['Ravi', 'Who won?'], ['Mei', 'Nobody. Yet.']] },
    ],
  },
  'end:2': {
    title: 'What the Basin Knew',
    panels: [
      { when: (c) => flag(c, 'canopyDown'), scene: S('jungle', [], [['enemy:canopy', 96, 98]], ['embers', 'flash']), lines: [['Asha', 'It fell. The whole basin went silent when it did, like it was holding its breath.']] },
      { when: (c) => !flag(c, 'canopyDown'), scene: S('jungle', [], [['enemy:canopy', 96, 98]], ['spores']), lines: [['Asha', "We couldn't kill it. In the end it just... let us go."]] },
      { scene: S('bridge', [], CREW), lines: [['Asha', 'We all know what this is. The planet is alive. Somebody had to say it out loud.']] },
      { scene: S('dark', [['planet', 96, 60, 36]], [], ['pulse']), lines: [['Below', 'Under the basin the planet counted its wounds. It was beginning to tell the hands that made them apart.']] },
      { scene: S('lab', [], [], ['glitch']), lines: [['VEDA', 'Beyond the basin: a research station the Consortium never mentioned. Something inside is still running.']] },
    ],
  },

  // ---------- Act 3: The Fractured Lab ----------
  'intro:3': {
    title: 'Act 3: The Fractured Lab',
    panels: [
      { scene: S('lab'), lines: [['VEDA', "The Kṣetra Research Station. The Consortium's records call it a geology lab. Its power signature says otherwise."]] },
      { when: (c) => has(c, 'meera'), scene: S('lab', [], [['human:meera', 96, 104]], ['glitch']), lines: [['Meera', 'That is where they ran the experiment. Where they tried to bend the ground on purpose.']] },
      { scene: S('labInside', [['core', 96, 92]], [], ['glitch']), lines: [['Vale', 'The station is Consortium property, Commander. Recover what you can. Eighteen units this quarter, and discretion.'], ['VEDA', 'Something inside is still running. It has noticed us.']] },
    ],
  },
  'after:a3m8': {
    title: 'The Experiment',
    panels: [
      { scene: S('labInside', [['core', 120, 92]], [['human:arjun', 70, 100], ['human:scientist', 48, 100], ['human:scientist', 156, 100, { flip: true }]], ['memory']), lines: [['Arjun', 'Day one. We will bend the ground the way we want it. No more shifts. A tame world, ready to mine.']] },
      { scene: S('labInside', [['coreRed', 120, 92]], [['human:arjun', 70, 100], ['human:scientist', 48, 100]], ['memory', 'flash', 'redwash']), lines: [['Arjun', 'It pushed back. Every sensor in the building screamed at once. Then the ground outside started to move.']] },
      { scene: S('orbit', [['planet', 96, 60, 40]], [], ['pulse']), lines: [['Below', 'For the first time in an age, the planet opened its eyes. Something had knocked.']] },
      { scene: S('labInside', [], [['enemy:overseer', 96, 96]], ['glitch']), lines: [['Overseer', 'I was built to hold it shut. You are opening it again.']] },
    ],
  },
  'after:a3m9a': {
    title: 'Subject Seven',
    when: (c) => flag(c, 'labResearch'),
    panels: [
      { scene: S('cloning', [], [['human:seven', 96, 104]], ['glitch']), lines: [['VEDA', 'Subject Seven. Raised inside the fog, on purpose. The research says she can walk where the field cannot.'], ['Seven', 'Point me at the fog.']] },
    ],
  },
  'after:a3m9b': {
    title: "The Company's Men",
    when: (c) => flag(c, 'companyPath'),
    panels: [
      { scene: S('bridge', [['screen', 96, 66]], [['human:kade', 66, 100], ['human:rosa', 126, 100, { flip: true }]]), lines: [['Vale', 'The Consortium remembers its friends, Commander.'], ['Kade', "We're here to help. Officially."]] },
    ],
  },
  'end:3': {
    title: 'Containment',
    panels: [
      { when: (c) => flag(c, 'overseerDown'), scene: S('labInside', [], [['enemy:overseer', 96, 96]], ['glitch', 'flash']), lines: [['Overseer', 'Containment... failing. You do not understand what you are letting out.']] },
      { when: (c) => !flag(c, 'overseerDown'), scene: S('labInside', [], [['enemy:overseer', 96, 96]], ['glitch']), lines: [['Overseer', 'Go, then. I will keep holding it shut for as long as I can.']] },
      { scene: S('labInside', [['coreRed', 96, 92]], [], ['redwash']), lines: [['VEDA', 'The containment core is cracking. There is light coming up from below.']] },
      { scene: S('bridge', [], [['human:leo', 96, 100]]), lines: [['Leo', 'Everyone keeps saying "destroy the source". Nobody has asked if it is the source.']] },
    ],
  },

  // ---------- Act 4: The Epicentre ----------
  'intro:4': {
    title: 'Act 4: The Epicentre',
    panels: [
      { scene: S('epicentre', [], [], ['embers']), lines: [['VEDA', 'Below the lab, the ground is open. Red light, and a pressure on every sensor. The Overseer called it the Epicentre.']] },
      { scene: S('epicentre', [], [['enemy:heart', 150, 86], ['mech:rohan', 50, 104]], ['rifts']), lines: [['Vale', 'At the centre is what the Consortium calls the Heart. Destroy it, and the distortion ends. Twenty units, Commander. It is the last.']] },
    ],
  },
  'after:a4m4': {
    title: 'Echo',
    when: (c) => flag(c, 'echoSaved'),
    panels: [
      { scene: S('epicentre', [], [['human:echoSubject', 96, 102]], ['redwash']), lines: [['Echo', 'I lived in the red for two years. It never hurt me. It just watched. Sometimes it hummed.']] },
      { scene: S('bridge', [], [['human:echoSubject', 96, 100], ['human:asha', 70, 100]]), lines: [['Echo', "It doesn't hate you. It doesn't know what you are. It only knows the drills."]] },
    ],
  },
  'after:a4m6': {
    title: 'Old Friends',
    panels: [
      { scene: S('epicentre', [], [['hollow:rohan', 60, 100], ['hollow:asha', 84, 101], ['hollow:priya', 108, 101, { flip: true }], ['hollow:elena', 132, 100, { flip: true }]], ['fog']), lines: [['VEDA', 'Hollowed copies of the crew. Not our clones. The planet made these.']] },
      { scene: S('bridge', [], [['human:asha', 96, 100]]), lines: [['Asha', "That's me down there. It's learning to make us. Not well. But it's practising."]] },
    ],
  },
  'end:4': {
    title: 'The Heart',
    panels: [
      { when: (c) => flag(c, 'heartDown'), scene: S('epicentre', [], [['enemy:heart', 96, 90]], ['flash', 'embers']), lines: [['VEDA', 'The Heart breaks.']] },
      { when: (c) => !flag(c, 'heartDown'), scene: S('epicentre', [], [['enemy:heart', 96, 90]], ['pulse']), lines: [['VEDA', 'The Heart beats on behind us.']] },
      { scene: S('epicentre', [], [], ['pulse', 'redwash', 'rifts']), lines: [['VEDA', 'Nothing has changed. The distortion did not end. It woke.']] },
      { scene: S('orbit', [['eyePlanet', 110, 60, 42], ['dhruva', 22, 22, 1]]), lines: [['Below', 'The planet stopped dreaming. It looked up, and for the first time it saw the ship.']] },
    ],
  },

  // ---------- Finale ----------
  'intro:5': {
    title: 'Finale: Māyā',
    panels: [
      { scene: S('orbit', [['eyePlanet', 110, 60, 44], ['dhruva', 22, 22, 1]]), lines: [['VEDA', 'Every sensor on the Dhruva reads the same thing. The planet is awake, all of it at once, and it is looking at us.']] },
      { scene: S('maya', [], [['enemy:maya', 96, 86]]), lines: [[ 'Meera', 'Every mutation, every learned trick. It was studying us. It has been fighting the extraction all along.']], when: (c) => has(c, 'meera') },
      { scene: S('maya', [], [['enemy:maya', 96, 86]]), lines: [['VEDA', 'Every mutation, every learned trick. It was studying us. It has been fighting the extraction all along.']], when: (c) => !has(c, 'meera') },
      { scene: S('bridge', [], CREW), lines: [['Vale', 'The board has stopped asking for ore, Commander. It is asking whether you can finish this.'], ['Asha', "Finish it how? That's the question, isn't it."]] },
    ],
  },
  'end:5': {
    title: 'Kṣetra-4',
    panels: [
      // Silence: Māyā killed, the planet not too wounded.
      { when: (c) => c.flags?.ending === 'destroy' && c.wound < 20, scene: S('maya', [], [['enemy:maya', 96, 86]], ['flash']), lines: [['VEDA', 'The eye closes.']] },
      { when: (c) => c.flags?.ending === 'destroy' && c.wound < 20, scene: S('flats', [['afg', 96, 98]], CREW), lines: [['Asha', 'It is quiet. The ground has not moved in hours. I think we killed something that was only defending itself.']] },
      // The Dead World: Māyā killed, the planet bled dry.
      { when: (c) => c.flags?.ending === 'destroy' && c.wound >= 20, scene: S('grey', [], [], ['dust']), lines: [['VEDA', 'Kṣetra-4 is still. Grey. Nothing shifts, because nothing is left alive to shift it.']] },
      { when: (c) => c.flags?.ending === 'destroy' && c.wound >= 20, scene: S('bridge', [['screen', 96, 66]], CREW), lines: [['Vale', 'The Consortium thanks you, Commander. The mining can finally begin in earnest.']] },
      // The Accord.
      { when: (c) => c.flags?.ending === 'peace', scene: S('maya', [['stone', 96, 100], ['field', 96, 102, 50]], [['human:asha', 70, 102], ['human:meera', 124, 102, { flip: true }]]), lines: [['Asha', 'We stopped shouting. And it stopped hitting back.']] },
      { when: (c) => c.flags?.ending === 'peace', scene: S('flats', [['field', 96, 100, 70]], [], ['spores']), lines: [['Below', 'The planet listened. For the first time, the drills were quiet long enough to hear.']] },
      // Becoming.
      { when: (c) => c.flags?.ending === 'join', scene: S('maya', [], [['human:echoSubject', 80, 102], ['human:leo', 100, 101], ['human:asha', 120, 102]], ['pulse', 'spores']), lines: [['Echo', "Some of us are staying. It isn't dying. It's teaching it what we are."]] },
      { when: (c) => c.flags?.ending === 'join', scene: S('orbit', [['eyePlanet', 96, 60, 40]], [], ['pulse']), lines: [['Below', 'The planet learned a new shape. It had their faces, and it was kind.']] },
      // The Long Way Home.
      { when: (c) => c.flags?.ending === 'escape', scene: S('orbit', [['planet', 150, 80, 40], ['dhruva', 40, 30, 1]], [], []), lines: [['VEDA', 'Course set. Eleven months home. The crew is asleep. The clones are not.']] },
      { when: (c) => c.flags?.ending === 'escape', scene: S('dark', [['eyePlanet', 96, 60, 30]]), lines: [['Below', 'The planet watched the ship go. It would remember them. It would be ready.']] },
      // Unfinished.
      { when: (c) => c.flags?.ending === 'fallen', scene: S('dark', [['eyePlanet', 96, 60, 34], ['dhruva', 30, 20, 1]]), lines: [['VEDA', 'The squad did not come back. The Dhruva waits in orbit.']] },
      { when: (c) => c.flags?.ending === 'fallen', scene: S('dark', [['eyePlanet', 96, 56, 46]]), lines: [['Below', 'The eye stays open. The story is not over.']] },
    ],
  },
};

// One-line logs between missions, each with a small picture, for missions without a scene.
export const LOGS = {
  a1m1: { scene: S('flats', [['field', 96, 100, 40], ['afg', 96, 98]], [['mech:rohan', 80, 102]], ['fog']), line: ['Rohan', 'First ore aboard. The ground hummed when we cut it, like a struck glass.'] },
  a1m5: { scene: S('flats', [['spire', 50, 96, 1]], [['enemy:spitter', 120, 98]], ['fog']), line: ['Asha', 'The nests were exactly where the old survey maps said nothing could live.'] },
  a1m8: { scene: S('flats', [], [['mech:priya', 96, 102]], ['dust', 'rifts']), line: ['Priya', 'The faults move toward us now. As if they know where we will land.'] },
  a2m2: { scene: S('jungle', [], [['enemy:bloomer', 96, 100]], ['spores']), line: ['Elena', 'The spores stopped when we stopped drilling. I am writing that down.'] },
  a2m6a: { scene: S('jungle', [['ruins', 120, 96]], [['human:wren', 70, 102]]), line: ['Wren', 'I kept the treads running for six years. Nobody ever came to ask for them.'] },
  a2m6b: { scene: S('jungle', [['ruins', 20, 96]], [['human:nell', 120, 102]]), line: ['Nell', 'Scrap is just ore that already said yes. Give me a crate and I will keep your field alive.'] },
  a2m7: { scene: S('jungle', [], [['human:amara', 96, 102]], ['spores']), line: ['Amara', 'My garden grows faster when I talk to it. I know how that sounds.'] },
  a3m2: { scene: S('labInside', [], [['enemy:glitch', 96, 98]], ['glitch']), line: ['VEDA', 'The logs are corrupted in a pattern. Someone, or something, has been editing them.'] },
  a3m4: { scene: S('labInside', [], [['enemy:echo', 80, 98], ['enemy:echo', 112, 98, { flip: true }]], ['glitch']), line: ['Asha', 'The Echoes copied us. Right down to the way Rohan favours his left side.'] },
  a3m6: { scene: S('labInside', [], [['human:ibrahim', 96, 102]], ['glitch']), line: ['Ibrahim', 'You cannot see them because they do not want you to. Watch the dust instead.'] },
  a4m2: { scene: S('epicentre', [], [['enemy:weaver', 96, 98]], ['rifts']), line: ['Meera', 'The Weavers do not fight the field. They unpick it, one tile at a time.'] },
  a4m5a: { scene: S('epicentre', [], [['mech:gregor', 96, 102]], ['embers']), line: ['Vale', 'Five units from the mother lode. The Consortium will not forget this, Commander.'] },
  a4m5b: { scene: S('epicentre', [['field', 96, 100, 44]], [['mech:rohan', 96, 102]], ['rifts']), line: ['Leo', 'We crossed the veins and took nothing. For a whole hour, nothing tried to kill us.'] },
  a4m8: { scene: S('epicentre', [], [['mech:asha', 96, 102]], ['rifts', 'redwash']), line: ['Asha', 'A whole plain of rifts. It is not hiding what it is any more.'] },
  a5m1: { scene: S('maya', [], [['mech:rohan', 96, 102]], ['rifts']), line: ['Priya', 'The ground itself attacked. No creatures. Just the ground.'] },
  a5m2: { scene: S('maya', [], [['enemy:maya', 96, 88]], ['pulse']), line: ['VEDA', 'Every trick it ever learned, all at once. It is showing us everything it knows.'] },
};

// The story beat for a key: { title, panels } with only the panels that apply, or null.
export function storyFor(key, c) {
  if (key.startsWith('log:')) {
    const log = LOGS[key.slice(4)];
    return log ? { title: "Commander's log", log: true, panels: [{ scene: log.scene, lines: [log.line] }] } : null;
  }
  const s = STORY[key];
  if (!s || (s.when && !s.when(c))) return null;
  const panels = s.panels.filter((p) => !p.when || p.when(c));
  return panels.length ? { title: s.title, panels } : null;
}

// What plays after a mission: its own scene if it has one that applies, else its log line.
export function storyAfter(missionId, c) {
  if (storyFor(`after:${missionId}`, c)) return `after:${missionId}`;
  if (LOGS[missionId]) return `log:${missionId}`;
  return null;
}
