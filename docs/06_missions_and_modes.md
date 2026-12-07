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

## Endless mode (built)

*"The planet keeps dreaming."* Code: `src/game/endless.js` (rules) and `src/Endless.jsx` (screens).

- **When:** unlocks once any campaign finishes **Act 1**, rather than the whole campaign, so it opens early. It sits on the title screen and is saved separately from the campaign.
- **Difficulty:** picked at the start of each run (see [Economy](08_economy_and_ship.md#difficulty)). The best wave is kept separately for each difficulty.
- **Your clones:** every template you have ever unlocked in any campaign, all ready, with the usual starting ore. Reprints, the Gene Lab, the AFG Workshop and the Med Bay work as on the Dhruva.
- **Waves:** four per biome, in campaign order (Crystal Flats, Overgrowth, Lab, Epicentre):
  - The **fourth wave of each biome is that act's boss**, replayed.
  - **Every third other wave is an echo:** a handwritten mission from that biome, replayed without its story. That means no flags, no people to unlock, and extra spawns as the run goes deeper.
  - **The rest are generated:** a 9×9 map in the biome's terrain, and one of six objectives (Harvest, Rescue, Defend, Relocate, Purge, Survive). They come with a threat budget of starting creatures, spawns from the edges, and one or two forecast shifts a turn.
  - Generated maps are checked so the AFG can reach everything that matters. Shifts never land on the objective or on the road to a beacon.
- **Getting harder:**
  - The starting threat budget grows with each wave.
  - From wave 6, spawns arrive every turn; from wave 12, two at a time.
  - After a full lap of the four biomes, every enemy gains 1 HP per lap.
- **The planet keeps learning:** it learns a trick every 3 waves cleared, using the campaign's rules.
- **Rewards:** a cleared wave pays 2 ore plus 1 for every 4 waves, on top of what was mined. Bonus goals pay as usual.
- **End and score:** a run ends when a squad is lost, or when you end it from the menu. Your score is waves cleared. If nobody is ready but someone is resting, you can rest a wave.
- **Saving:** each wave is rebuilt from the run's seed and the wave number, so a saved run holds only numbers.
- **Balance check:** the greedy bot clears 7–15 waves on Normal.

## Mission data format

Missions are **data files, not code.** Writing a new mission means editing a file; the engine is built once. Endless mode reuses the same format: generated waves are built in it, and echoes reuse the handwritten files.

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
