# 1. Vision

**Māyākṣetra** *(Sanskrit: "Field of Illusion")*

> A mobile-first, turn-based tactics game. You protect a small bubble of stable reality on a planet that is fighting back — because you are mining it.

## Premise

A mining company sends clone squads to an alien world rich in Māyā ore. Reality on the planet is unstable: ground collapses, rock erupts, creatures are born out of distortion. The only safe place is the field projected by the **Anchor Field Generator (AFG)**, a machine your squad carries into every mission.

The squad believes an old experiment broke the planet. The truth, revealed only at the end of the campaign, is that **the planet is alive and is attacking because you are extracting it.**

## Design pillars

1. **Every turn is a readable puzzle.** Enemy attacks, reality shifts and spawns are announced a turn ahead. Combat is deterministic: no hit chances, fixed damage. When you lose, it was your mistake, not bad luck.
2. **The field is everything.** Inside the field there are no reality shifts, no spawns and no distortion powers. Where you put the field each turn is the central decision.
3. **Move the world around.** Clones push, pull, throw and swap. Chasms, shifts and enemies become weapons.
4. **Extraction has a price.** Ore pays for everything: fuel, new clones, upgrades. Every ore you take wounds the planet, and the planet fights back harder.
5. **Choices are permanent.** A handwritten, branching campaign with no retries. The clones you field are copies of real people you met, rescued, or lost.

## Inspirations (principles, not content)

| Game | What we learn from it |
|---|---|
| **Into the Breach** | Telegraphed enemy intent, deterministic combat, small boards, short missions, displacement puzzles, very clear art |
| **XCOM** | Squad attachment; losses that matter |
| **FTL** | Scarce resources and hard choices between fights |
| **Invisible Inc.** | Information as a resource |

Māyākṣetra takes **principles** from these games. It must keep its own identity: a hex grid, the field-versus-fog rule, its own story, art and UI. It must not copy any game's art, UI or content.

## Platform

- **Mobile-first web game:** portrait phone screen, touch controls. Desktop is supported with the same layout, plus mouse and keyboard.
- **Tech:** React + Vite, hosted on GitHub Pages, installable to the home screen.

## The loop at three scales

| Scale | Loop |
|---|---|
| **Turn** (seconds) | Read the forecast → move the AFG and clones → watch attacks and shifts resolve |
| **Mission** (minutes) | Load fuel → complete the objective before the fuel runs out → scripted outcome |
| **Campaign** (hours) | Ship: spend ore, reprint clones, talk to the crew → choose the next branch → mission |

See [2. Core Rules](02_core_rules.md) for how a mission plays.
