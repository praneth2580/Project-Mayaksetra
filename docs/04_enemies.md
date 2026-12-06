# 4. Enemies

## How enemies work

Every enemy has two sides:

- **Body:** physical attacks that work everywhere, including inside the field.
- **Power:** a distortion ability that works only in the fog. It stops for any enemy standing inside the field.

Every enemy also has a **tier** that decides how it handles reality shifts (see [Core Rules](02_core_rules.md#who-dodges-shifts)):

| Tier | Shift behaviour |
|---|---|
| **Low** (planet natives) | Dodge, **unless Disoriented.** Push them onto a forecast Collapse and they fall |
| **Mid** | Always dodge |
| **Advanced** | Exploit shifts |
| **Machine** | Never dodge |

**Design rule:** almost every enemy is unique to one biome. Hollowed can appear anywhere.

**Targeting:** enemies plan in turn order. A target already claimed by an earlier enemy is worth less to the next one, so threats spread out instead of every enemy focusing one objective.

## Crystal Flats (Act 1)
| Enemy | Tier | HP | Body | Fog power | Notes |
|---|---|---|---|---|---|
| **Stalk Beast** | Low | 3 | Charges in a straight line until it hits something, 2 damage | — | Make it charge into a crystal spire and it stuns itself |
| **Void Leech** | Low | 2 | Bite, 1 damage; drains 1 AFG HP when adjacent to the AFG | **Teleports** anywhere in the fog | Pull it into the field to stop it teleporting |
| **Shardback** | Low | 3 | Claw, 1 damage; crystal armour takes −1 damage | — | Shatters on death, dealing 1 damage to everything adjacent |
| **Rift Spitter** | Mid | 2 | Acid: adjacent, 1 damage | **Bolt:** range 4, 2 damage; fizzles at the field edge | Dangerous only to clones outside the field |
| **Boss: Prism Colossus** | — | 8 | Huge: fills 3 tiles in a row. Crush: adjacent, 3 damage | Two beams across the board each turn, 2 damage to every unit in the fog they cross; they fizzle inside the field | Can't be pushed; shifts don't affect it. Must be fought from inside the field |

## The Overgrowth (Act 2)
| Enemy | Tier | HP | Body | Fog power | Notes |
|---|---|---|---|---|---|
| **Vine Trapper** | Low | 3 | Stationary. At the start of each turn, **Roots** every unit within 2 tiles, friend or foe | — | Can't be pushed. Kill it, avoid it, or lure enemies next to it |
| **Spore Bloomer** | Low | 2 | Stationary. Whenever it is hit, everything next to it is Poisoned (1 damage a turn for 2 turns) | **Spore drift:** lobs a cloud onto a tile within 3, Poisoning it and its neighbours. Clouds can't land inside the field | Don't hit it next to your squad |
| **Thornwolf** | Mid | 3 | Bite, 2 damage; +1 when another Thornwolf is next to the target | **Pack leap:** from the fog, jumps next to a packmate | Split the pair up |
| **Rootmind** | Mid | 2 | Lash, 1 damage | **Overgrow:** grows vines on 2 fog tiles near it every turn | The map fills up if you ignore it |
| **Root Heart** | Machine | 2 | Stationary, no attack | — | While any Root Heart lives, the Canopy regrows 2 HP at the end of each turn |
| **Boss: The Hungry Canopy** | — | 8 | Fills 7 tiles (its tile and the six around it). Crush: something pressed against it takes 3 | **Hungry vines:** two lines a turn; the first unit in each takes 1 damage and is dragged up against it. Vines can't reach into the field, and fail entirely while the field covers its heart | Can't be pushed. Kill the Root Hearts first |

## The Fractured Lab (Act 3)
| Enemy | Tier | HP | Body | Fog power | Notes |
|---|---|---|---|---|---|
| **Sentient Glitch** | Mid | 2 | Zap: adjacent, 1 damage, and the clone's skills are **Jammed** for its next turn | **Scramble:** marks the ground around a squad member in the fog; pushes there go the opposite way until next turn (shown in magenta) | Your own push could backfire |
| **Distorted Echo** | Mid | 1 | Mimic: adjacent, 1 damage | **Duplicates** every turn in the fog, up to six echoes | Pull them into the field fast; kill the first one |
| **Phase Lurker** | Mid | 3 | Ambush: adjacent, 3 damage | **Invisible** in the fog, attack included | The field, a Flare, Deep Forecast or a hit reveals it |
| **Security Drone** | Machine | 2 | Laser: straight line, range 4, 2 damage to the first thing it hits. Physical, so it works in the field | — | Old human tech: never dodges shifts |
| **Firewall Node** | Machine | 2 | Stationary | — | While any stands, the Overseer can't be damaged |
| **Boss: The Overseer** | — | 8 | Fills 3 tiles. Twin lasers: two lines, range 6, 2 damage each | **Rewrite:** every turn, adds collapses under up to two squad members on unstable ground (always announced) | Destroy the Firewall Nodes first |

## The Epicentre (Act 4)
| Enemy | Tier | HP | Body | Fog power | Notes |
|---|---|---|---|---|---|
| **Reality Hound** | Mid | 3 | Bite: adjacent, 2 damage | **Phases** through units and walls while in the fog | **Rides shifts:** starting its move on a forecast tile gives it +2 move |
| **Rift Weaver** | Mid | 2 | Snag: adjacent, 1 damage. Hangs back 3 tiles from the squad | **Weave:** every turn, turns the free field-edge tile nearest a squad member into a rift and forecasts a collapse there | A must-kill |
| **Null Maw** | Mid | 5 | Bite: adjacent, 2 damage. Drains 1 AFG HP every turn it stands inside the field | **Swallow:** eats spawns about to appear next to it, gaining 1 HP each | Physical, so the field doesn't stop it |
| **Boss: The Heart of Māyā** | — | 12 | Fills 7 tiles. Takes 2 less damage unless the field covers its centre. Births a Reality Hound every other turn | **Pulse:** three beams a turn, 2 damage to every unit in the fog they cross | Defeating it does **not** end the distortion |

## Finale: Māyā, the planet itself
- **The board is the enemy:** in *The Ground Wakes*, every turn the ground forecasts a shift on a free tile right next to each squad member (corrode, upheaval, collapse in turn).
- **Everything it learned:** in *Everything It Learned*, every mutation is active.
- **Boss: Māyā,** the planet's eye. 12 HP, fills 7 tiles, takes 2 less damage unless the field covers its centre, crushes anything pressed against it for 3. **It cycles through the mechanics of all four biomes,** one per turn: crystal beams, hungry vines (drag), lasers, spore clouds. Every turn it also calls a collapse under one squad member on unstable ground.
- **It uses every mutation it learned from this player's campaign** (below). Every player's final boss is built from their own play style.

## Boss fights

Every boss fight is built to feel like an event:

- **Intro card:** before the first move, a title card with the boss's name, title and threat, a rumble and a shake. Tap *Engage*.
- **Health bar** under the top bar: one segment per HP, a gold mark where each new phase begins, and what protects the boss right now (Firewall Nodes, Root Hearts, field armour). Hold it for the full details.
- **Boss music:** a heavier theme for the fight, and a faster, more frantic one once the boss breaks.
- **Phases:** at set HP the boss breaks into a new phase. A banner, a red shockwave and a roar mark the moment. It **reels**: the attacks it had lined up this turn are lost, the reward for breaking it. The battlefield changes, it fights harder from then on, and it burns with a red glow.

  | Boss | Breaks at | New phase |
  |---|---|---|
  | Prism Colossus | 4 HP | **Shattered Prism:** its shell cracks (every hit does 1 extra damage), crystal spires erupt around it, and it fires three beams |
  | The Hungry Canopy | 4 HP | **Bloom:** spore pods burst out of the ground, and it sends three vines |
  | The Overseer | 4 HP | **Purge Protocol:** two Security Drones answer its call, and it fires three lasers |
  | The Heart of Māyā | 6 HP | **Arrhythmia:** rifts tear open around it; four beams, and a hound every turn |
  | Māyā | 8 HP, then 4 HP | **The Eye Opens:** rifts tear open; three attacks a turn, from two biomes. **Last Stand:** three attacks from three biomes, and two collapses called every turn |

  New terrain and summons land in a ring two tiles out from the boss, in the fog where possible.
- **Its death:** a chain of explosions across its body, a white flash, a long shake and a "falls" banner, before the victory screen.

## Hollowed
- **Who they are:** clones whose corruption reached stage 4. Some are **your own** clones; others come from **earlier expeditions.**
- **How they fight:** with their original kit, plus their Drifted power. They're shift-controlled, so shifts can't hurt them.
- **Recovering them:** defeating a Hollowed from an earlier expedition, then mining its remains, can recover **that person's template.** Leo Brandt is the first example.

## Adaptation: "The planet learns"

The planet is the true enemy, and **it learns from how the player actually plays.**

- **What it tracks:** the player's most-used tactics.
- **What it does:** enemies gain **mutations** that counter those tactics.
- **Timing:** between missions only, never mid-mission. In the campaign, at scripted story points (a few missions per act); in endless mode, every 3 missions *(draft)*. **From Act 2, it learns two tricks at a time.**
- **Act 3 adds** Cloak-piercers (lures, cloaks, taunts) and Anchor-breakers (spawns ignore pylons and anchors); **Act 4 adds** Hardened Hide (+1 HP for every enemy) and Shift-riders.
- **Act 2 counters specific skills:** Bomb-sense (Charge), Brace-breaker (Brace, Bulwark, Shield), Structure Hunters (pylons, turrets, barricades), plus Regrowth (wounded enemies heal in the fog, triggered by many kills) and Field Hunters (enemies inside the field move further).
- **Always visible:** mutations are shown as icons on enemies, and recorded on the **Planet** page in the ship's Records room.
- **Story role:** the player sees it happening long before understanding why. Log lines hint at it ("Local fauna behaviour is changing. Unusual.") until the finale explains it.

| If the player relies on... | ...enemies evolve |
|---|---|
| Pushing | **Rooted Claws:** ignore the first push each turn |
| Shift kills | **Shift-sense:** low-tier enemies dodge even when Disoriented |
| Tethering and pulling | **Barbed:** pulling them deals 1 damage to the puller |
| Fighting inside the field | **Field-hardened:** take 1 less damage while inside the field |
| Cancelling spawns | **Deep Spawn:** spawn points appear further from the field |
| Chasm kills | **Sure-footed:** immune to the first chasm push |
| One favourite clone | **Grudge:** enemies prioritise that clone |
