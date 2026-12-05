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
| **Vine Trapper** | Low | 3 | Stationary; **Roots** any unit within 2 tiles | — | Can't be pushed. Kill it or avoid it |
| **Spore Bloomer** | Low | 2 | Stationary; when hit, releases poison: 1 damage per turn for 2 turns | Spores **drift with the shifts** | Don't hit it next to your squad |
| **Thornwolf** | Mid | 3 | Bite, 2 damage; +1 damage when another Thornwolf is adjacent to the target | **Pack Leap:** teleports next to a packmate | Split the pair up |
| **Rootmind** | Mid | 2 | Weak lash | **Grows vines** onto nearby fog tiles every turn | The map fills up if you ignore it |
| **Boss: The Hungry Canopy** | — | — | A huge plant | Vines drag clones toward it | — |

## The Fractured Lab (Act 3)
| Enemy | Tier | HP | Body | Fog power | Notes |
|---|---|---|---|---|---|
| **Sentient Glitch** | Mid | 2 | Zap, 1 damage; **Jams** a clone's skill for 1 turn | **Scramble:** reverses push directions in an area (announced) | Your own push could backfire |
| **Distorted Echo** | Mid | 1 | Copies the last clone attack that hit it | **Duplicates** each turn in the fog | Pull it into the field fast |
| **Phase Lurker** | Mid | 3 | Ambush, 3 damage | **Invisible** in the fog | Flare or the field reveals it |
| **Security Drone** | Machine | 2 | Laser line, 2 damage | — | Old human tech, so it never dodges shifts |
| **Boss: The Overseer** | — | — | The lab's AI | Rewrites the shift forecast every turn (always announced) | — |

## The Epicentre (Act 4)
| Enemy | Tier | HP | Body | Fog power | Notes |
|---|---|---|---|---|---|
| **Reality Hound** | Advanced | 4 | Bite, 2 damage | **Phases** through units and walls | **Rides shifts:** standing on a shifting tile gives it +2 move |
| **Rift Weaver** | Advanced | 2 | Weak | **Creates new shifts,** even right at the field edge | A must-kill |
| **Null Maw** | Advanced | 5 | Drains 1 AFG HP per turn while inside the field | Swallows spawn points, which grows it | Physical, so the field doesn't stop it |
| **Boss: The Heart of Māyā** | — | — | The planet's focus point | — | Defeating it does **not** end the distortion |

## Finale: Māyā, the planet itself
- **The board is the enemy:** the terrain attacks, and the field is constantly under pressure.
- **It cycles through the mechanics of all four biomes.**
- **It uses every mutation it learned from this player's campaign** (below). Every player's final boss is built from their own play style.

## Hollowed
- **Who they are:** clones whose corruption reached stage 4. Some are **your own** clones; others come from **earlier expeditions.**
- **How they fight:** with their original kit, plus their Drifted power. They're shift-controlled, so shifts can't hurt them.
- **Recovering them:** defeating a Hollowed from an earlier expedition, then mining its remains, can recover **that person's template.** Leo Brandt is the first example.

## Adaptation: "The planet learns"

The planet is the true enemy, and **it learns from how the player actually plays.**

- **What it tracks:** the player's most-used tactics.
- **What it does:** enemies gain **mutations** that counter those tactics.
- **Timing:** between missions only, never mid-mission. In the campaign, at the start of each act and at scripted story points; in endless mode, every 3 missions *(draft)*.
- **Always visible:** mutations are shown as icons on enemies, and recorded in the Codex's **"Planet's Memory"** page.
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
