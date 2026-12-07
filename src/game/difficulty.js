// Difficulty: picked when a campaign or an Endless run starts, and changeable from the
// ship's menu. Normal is the game as designed; the others nudge fuel, enemy toughness,
// boss health, the quota and reprint costs. See docs/08_economy_and_ship.md.
export const DIFFICULTIES = {
  story: {
    name: 'Story',
    text: 'For the story first. Enemy attacks hit 1 softer, enemies and bosses are weaker, two extra turns of fuel, a smaller quota and cheaper reprints.',
    fuel: 2,
    enemyDamage: -1, // enemy attacks on the squad, the AFG and objectives (never below 1)
    enemyHp: -1, // enemies with 3 or more HP
    bossHp: 0.75,
    quota: 0.75,
    reprint: 0.5,
  },
  normal: {
    name: 'Normal',
    text: 'The game as designed. Every turn counts.',
    fuel: 0,
    enemyHp: 0,
    bossHp: 1,
    quota: 1,
    reprint: 1,
  },
  hard: {
    name: 'Hard',
    text: 'For veterans. Every enemy has 1 more HP, more reinforcements arrive, bosses are a quarter tougher, one less turn of fuel, and the quota and reprints cost more.',
    fuel: -1,
    extraSpawns: 2, // every 2nd wave of scripted reinforcements brings one more enemy
    enemyHp: 1, // every enemy
    bossHp: 1.25,
    quota: 1.25,
    reprint: 1.5,
  },
};

export const DIFFICULTY_ORDER = ['story', 'normal', 'hard'];
export const difficultyOf = (c) => DIFFICULTIES[c?.difficulty] ?? DIFFICULTIES.normal;

// An enemy's HP on this difficulty. Bosses scale by a fraction; everything else by a point.
export function scaledHp(d, def) {
  if (def.boss) return Math.round(def.hp * d.bossHp);
  if (d.enemyHp < 0) return def.hp >= 3 ? def.hp + d.enemyHp : def.hp;
  return def.hp + d.enemyHp;
}
