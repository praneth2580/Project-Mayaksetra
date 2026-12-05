// Upgrades bought on the ship with ore. See docs/08_economy_and_ship.md.
//
// Clone upgrades (Gene Lab) belong to one clone and die with it; its wreck refunds half
// of what was spent. AFG upgrades (Workshop) are permanent for the whole campaign.

export const CLONE_SLOTS = 2;
export const CLONE_SLOT_COST = [3, 4]; // first upgrade, second upgrade (tuned by simulated campaigns)

export const GENERAL_UPGRADES = {
  frame: { name: 'Reinforced Frame', text: '+1 max HP.', icon: 'heart' },
  legs: { name: 'Servo Legs', text: '+1 move.', icon: 'boot' },
  filter: { name: 'Fog Filter', text: 'Ignores the first point of corruption each mission.', icon: 'fog' },
};

// One upgrade per skill turns it into "Skill II". The engine checks for `${skill}2`.
export const SKILL_UPGRADES = {
  slam: { name: 'Slam II', text: 'Adjacent unit: 2 damage, push 2.' },
  brace: { name: 'Brace II', text: 'Take 2 less damage until your next turn.' },
  tether: { name: 'Tether II', text: 'Straight line, range 2-5: 1 damage and pull the target to you.' },
  flare: { name: 'Flare II', text: 'Range 3: enemies within 2 of the tile become Disoriented.' },
  anchorSpike: { name: 'Anchor Spike II', text: 'The pylon lasts 3 turns.' },
  repair: { name: 'Repair II', text: 'Adjacent AFG: +2 HP.' },
  patch: { name: 'Patch II', text: 'Self or adjacent ally: +3 HP and remove all corruption.' },
  swap: { name: 'Swap II', text: 'Trade places with an ally within 4.' },
  shockwave: { name: 'Shockwave II', text: 'Every adjacent unit: 2 damage, pushed away.' },
  groundPound: { name: 'Ground Pound II', text: 'An empty tile within 2 becomes rock.' },
  hurl: { name: 'Hurl II', text: 'Throw an adjacent unit 3 tiles further away.' },
  shoulderCharge: { name: 'Shoulder Charge II', text: 'Dash in a straight line. Whatever you hit takes 2 damage and is pushed 1.' },
  ricochet: { name: 'Ricochet II', text: 'Range 4: 1 damage + push, then bounces twice to the nearest other enemies.' },
  vault: { name: 'Vault II', text: 'Leap over an adjacent unit; an enemy you leap over takes 1 damage.' },
  charge: { name: 'Charge II', text: 'The bomb deals 3 damage.' },
  demolish: { name: 'Demolish II', text: 'Destroy a rock, spire or pylon within 2.' },
  tow: { name: 'Tow II', text: 'Pull an ally in a straight line within 4 to your side.' },
  shield: { name: 'Shield II', text: 'Ally within 2 ignores the next damage and is Braced.' },
  grapple: { name: 'Grapple II', text: 'Range 2-5.' },
  snareMine: { name: 'Snare Mine II', text: 'Range 3.' },
  hammer: { name: 'Hammer II', text: 'Adjacent unit: 4 damage.' },
  taunt: { name: 'Taunt II', text: 'Enemies up to 2 tiles away in a straight line turn their attacks on you.' },
  barricade: { name: 'Barricade II', text: 'The wall is 3 tiles wide.' },
  turret: { name: 'Turret II', text: 'The turret has 3 HP.' },
  overclock: { name: 'Overclock II', text: 'No fuel cost.' },
  repulse: { name: 'Repulse II', text: 'Pushed enemies also take 1 damage.' },
  cleanseWave: { name: 'Cleanse Wave II', text: '-2 corruption.' },
  stabilise: { name: 'Stabilise II', text: 'Range 5.' },
  salvage: { name: 'Salvage II', text: 'Reaches wrecks up to 2 tiles away.' },
  refuel: { name: 'Refuel II', text: '2 ore gives +2 fuel.' },
  stretch: { name: 'Stretch II', text: 'The field also keeps its old area while stretched.' },
  personalAnchor: { name: 'Personal Anchor II', text: 'Stable ground within 2 of you.' },
  cleave: { name: 'Cleave II', text: '2 damage to each of the three tiles.' },
  bulwark: { name: 'Bulwark II', text: 'You take 2 less damage; adjacent allies 1 less.' },
  pinShot: { name: 'Pin Shot II', text: '2 damage, and the target is Rooted.' },
  kickOff: { name: 'Kick-off II', text: 'The kick pushes 2 tiles.' },
  faultLine: { name: 'Fault Line II', text: 'Shoved units also take 1 damage.' },
  tremor: { name: 'Tremor II', text: 'Range 3.' },
  mark: { name: 'Mark II', text: 'Range 5.' },
  deepForecast: { name: 'Deep Forecast II', text: 'Reveals invisible enemies anywhere on the map.' },
  revive: { name: 'Revive II', text: 'The ally comes back at 2 HP.' },
  adrenaline: { name: 'Adrenaline II', text: 'Range 3.' },
  edgePulse: { name: 'Edge Pulse II', text: 'Pushed enemies also take 1 damage.' },
  seal: { name: 'Seal II', text: 'The seal lasts two turns.' },
  linger: { name: 'Linger II', text: 'Allies in the lingering area are also Braced.' },
  contract: { name: 'Contract II', text: 'The AFG also regains 1 HP.' },
  blink: { name: 'Blink II', text: 'Range 5.' },
  riftStrike: { name: 'Rift Strike II', text: '3 damage.' },
  callShift: { name: 'Call Shift II', text: 'Range 4.' },
  redirect: { name: 'Redirect II', text: 'Range 6.' },
  cloak: { name: 'Cloak II', text: 'You may also move again.' },
  sabotage: { name: 'Sabotage II', text: '4 damage.' },
  plantLure: { name: 'Plant Lure II', text: 'The lure has 2 HP.' },
  cut: { name: 'Cut II', text: '3 damage, or 5 if Disoriented.' },
  survey: { name: 'Survey II', text: 'The vein holds 2 ore.' },
  cleanCut: { name: 'Clean Cut II', text: 'Mines 2 ore, still without wounding the planet.' },
  deepDrill: { name: 'Deep Drill II', text: '4 ore.' },
  blastMine: { name: 'Blast Mine II', text: '3 damage to everything next to the vein.' },
  decoy: { name: 'Decoy II', text: 'The decoy has 2 HP.' },
  realitySwap: { name: 'Reality Swap II', text: 'Range 6.' },
};

export const AFG_UPGRADES = {
  plating1: { name: 'Hull Plating I', text: '+1 AFG max HP.', cost: 5, icon: 'shield' },
  plating2: { name: 'Hull Plating II', text: 'Another +1 AFG max HP.', cost: 7, icon: 'shield', requires: 'plating1' },
  fuelCells: { name: 'Fuel Cells', text: '+1 fuel in every mission.', cost: 6, icon: 'fuel' },
  repulsor: { name: 'Repulsor Coil', text: 'Once per mission, the AFG pushes every adjacent enemy away by 1.', cost: 6, icon: 'push' },
  treads: { name: 'Overdrive Treads', text: 'The AFG may move 2 tiles a turn.', cost: 10, icon: 'move', storyFlag: 'wrenPrototype', lockedText: 'Needs Wren\'s prototype (Act 2).' },
  amplifier: { name: 'Field Amplifier', text: 'Field radius 3 instead of 2.', cost: 15, icon: 'range', storyFlag: 'labResearch', lockedText: 'Needs the lab\'s research (Act 3).' },
};

export const has = (unit, id) => Boolean(unit?.upgrades?.includes(id));
