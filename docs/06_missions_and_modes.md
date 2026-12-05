# 6. Missions and Modes

## Mission types

| Type | Goal | Tension |
|---|---|---|
| **Fallen Base** (defend) | Keep a structure inside the field until the objective is complete | Enemies target the base, so the field can't wander |
| **Harvest** (collect) | Gather X ore or crystals | Crystals in the fog decay each turn and can be destroyed by shifts |
| **Rescue** | Reach survivors in the fog and get them to the pod | Survivors are fragile and slow. The field must go where they are |
| **Purge** (sabotage) | Destroy nests or structures | Targets are often deep in the fog |
| **Relocate** | Move the AFG across the map to a beacon | Every move leaves something behind |
| **Boss** | Act finale | Unique rules per boss |

## Mission structure

Every mission has:

- **A time limit set by fuel:** the ore loaded into the AFG at the start (see [Economy](08_economy_and_ship.md)). When the fuel runs out, the field collapses.
- **A primary objective.**
- **1–2 bonus goals,** for example "no clone takes damage", "kill 3 enemies with shifts", or "extract no ore".
- **Scripted outcomes:** every result leads to a written consequence. **There are no retries.**

### Example: "The Fallen Base" (Act 2)
| Outcome | Consequence |
|---|---|
| Base held, all survivors saved | Marta Kowalczyk's template is recovered, and Sofia Lind joins. Next mission: "The Seed Vault" |
| Base held, survivors lost | Their logs are recovered (a story fragment). Next mission: "Burn the Roots" |
| Base lost | The base becomes Hollowed territory. A later mission changes to "Reclaim the Base", fighting your former allies |
| *Optional:* the base's reactor is mined | +ore and +Planet Wound; the next mission starts with extra spawns |

## Story campaign

- **Every campaign mission is handwritten:** map, starting units, enemy waves, scripted shifts, objectives and outcomes. **Nothing is generated.**
- **Length:** 4 acts plus the finale, with **about 10 missions played per act.** More are written for the branches, so one playthrough can't see everything.
- **Structure:** a **branching mission graph**, not a line. Outcomes and choices decide which missions come next.

## Endless mode

- **When:** unlocks after the campaign. *"The planet keeps dreaming."*
- **Missions:** a **mix of handpicked and randomly generated** missions, getting harder over time.
- **Your clones:** only the templates you unlocked in the campaign.
- **The planet keeps learning:** it adapts every few missions.
- **End and score:** a run ends when the squad is lost. Your score is how far you got.

## Mission data format

Missions are **data files, not code.** Writing a new mission means editing a file; the engine is built once. Endless mode reuses the same format, with some parts filled in randomly.

```jsonc
{
  "id": "act2_fallen_base",
  "biome": "overgrowth",
  "size": [9, 9],
  "fuel": 7,
  "tiles": "...",                       // hand-drawn map
  "afg": [4, 6],
  "structures": [{ "type": "fallen_base", "at": [4, 3] }],
  "waves": [{ "turn": 1, "spawn": [{ "enemy": "thornwolf", "at": [0, 2] }] }],
  "shifts": [{ "turn": 2, "at": [7, 1], "type": "collapse" }],
  "objectives": { "primary": "protect:fallen_base", "bonus": ["no_clone_damage"] },
  "outcomes": [
    { "if": "base_held && survivors == all", "unlock": ["kowalczyk", "lind"], "next": "act2_seed_vault" },
    { "if": "base_held", "fragment": "base_logs", "next": "act2_burn_the_roots" },
    { "if": "base_lost", "flag": "base_hollowed", "next": "act2_reclaim_base" }
  ]
}
```
