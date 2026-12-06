// The training simulation: one small handwritten mission and the coach steps
// that walk a new player through it. It never touches the campaign save.
//
// Each step: text (what VEDA says), an optional check(state, ui) that moves
// on to the next step when it's true (otherwise a Next button does), and an
// optional focus that makes something glow: 'clone:<person>', 'skill:<id>',
// 'afg', 'endTurn', or { tile: [col, row] }, or a function of the state.

const unitOf = (s, person) => s.units.find((u) => u.person === person);
const beast = (s) => s.units.find((u) => u.objId === 'beast');
const at = (u, [col, row]) => u && u.col === col && u.row === row;

const SLAM_FROM = [3, 2];
const ORE = [1, 4];

export const TRAINING = {
  id: 'training',
  title: 'Training',
  location: 'Dhruva simulator',
  type: 'Simulation',
  map: [
    '.^.....',
    '.......',
    '.O.....',
    '.......',
    '.$..#..',
    '.......',
    '..,..$.',
  ],
  afg: [3, 4],
  deploy: [[2, 5], [4, 3]],
  squad: ['asha', 'rohan'],
  units: [{ enemy: 'stalk', at: [2, 1], id: 'beast' }],
  spawns: { 1: 'stalk 6,0' },
  shifts: { 1: 'c 5,1; r 0,3', 2: 'u 6,3 W' },
  endTurn: 3,
  fuel: 4,
  objective: { type: 'mine', amount: 2 },
  teaches: ['shifts', 'spawns', 'corruption'], // tips the training already covers
};

export const TRAINING_STEPS = [
  {
    text: 'Welcome to the simulator, Commander. One short fight to learn the basics. Nothing here counts.',
  },
  {
    text: 'The lit ground around the AFG is the Anchor Field: stable ground, two tiles out. The dark ground beyond is the fog, where the ground shifts and enemies grow stronger.',
    focus: 'afg',
  },
  {
    text: 'Tap the Stalk Beast at the top to see what it is and what it will do.',
    focus: (s) => beast(s) && { tile: [beast(s).col, beast(s).row] },
    check: (s, ui) => ui.inspect && beast(s) && ui.inspect.col === beast(s).col && ui.inspect.row === beast(s).row,
  },
  {
    text: 'Enemies show their next attack a turn ahead. The red chevron is the direction it will charge; red brackets mark what it will hit, for 2 damage. Nothing moves until you end your turn.',
  },
  {
    text: 'Tap Rohan, your Heavy, on the left or on the board.',
    focus: 'clone:rohan',
    check: (s, ui) => ui.selected === 'rohan',
  },
  {
    text: 'The outline shows how far Rohan can move. Move him to the flashing tile, next to the beast.',
    focus: { tile: SLAM_FROM },
    check: (s) => at(unitOf(s, 'rohan'), SLAM_FROM),
    wrong: (s) => unitOf(s, 'rohan')?.moved && !at(unitOf(s, 'rohan'), SLAM_FROM) && 'Not quite. Tap Undo, then the flashing tile.',
  },
  {
    text: 'Now pick Slam on the right, tap the beast to preview, then tap Confirm. Slam pushes it one tile, straight into the chasm behind it.',
    focus: (s, ui) => (ui.mode === 'slam' && beast(s) ? { tile: [beast(s).col, beast(s).row] } : 'skill:slam'),
    check: (s) => !beast(s),
  },
  {
    text: 'Gone. Pushing usually beats damage: chasms, rock, spires and other enemies are all weapons. Push an enemy and its attack moves with it.',
  },
  {
    text: 'Ore is why you are here. Tap Asha, move her onto the gold ore vein, then use Mine. Mining only works inside the field.',
    focus: (s, ui) => (ui.selected !== 'asha' ? 'clone:asha' : unitOf(s, 'asha')?.moved ? 'skill:mine' : { tile: ORE }),
    check: (s) => s.track.oreMined > 0,
  },
  {
    text: 'Each mined unit feeds your squad and the Consortium quota, and wounds the planet. Remember that.',
  },
  {
    text: 'You can move the field too. Tap the AFG card at the bottom of the left rail, then a tile next to the AFG. Keep your clones inside the field when the turn ends.',
    focus: 'afg',
    check: (s) => s.afgMoved,
  },
  {
    text: 'Icons on fog tiles are next turn\'s shifts: the ground will collapse, erupt or rot there. The pink skull is an enemy arriving. Neither can happen inside the field.',
  },
  {
    text: 'Everyone has moved and acted. Tap End turn: enemies attack, the ground shifts, and the AFG burns 1 fuel.',
    focus: 'endTurn',
    check: (s) => s.turn >= 2,
  },
  {
    text: 'Fuel is your clock. When it runs out the field collapses. Evac arrives at the end of the last turn, shown at the top left.',
  },
  {
    text: 'Clones that end a turn in the fog gain corruption. Too much, and they are lost to the planet. Back inside the field, it fades.',
  },
  {
    text: 'Last thing: press and hold anything (a mech card, a skill, the top bar, a tapped tile) for the full details.',
  },
  {
    text: 'Now finish the job: mine one more ore before evac, and deal with the new beast. Good luck, Commander.',
    free: true,
  },
];

// Short lines shown with the training's result.
export const TRAINING_DONE = {
  win: 'Simulation complete. You are ready for Kṣetra-4.',
  short: 'Simulation over. The ore was short, but the lesson stands.',
  lost: 'Simulation over. The squad fell. Out there, VEDA prints them again, and they remember.',
};
