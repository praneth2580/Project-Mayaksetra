# 2. Core Rules

Numbers marked *(draft)* are starting values to tune in playtesting.

## Board

- **Hex grid,** pointy-top, viewed isometrically.
- **Size varies per mission** (handwritten): 7×7 for tight fights, about 9×9 typically, up to 10×10.
- **The whole board fits on one phone screen.** Panning and zooming are optional.

## The AFG and the field

- **The AFG is a physical unit** on the board with **4 HP** *(draft)*. Enemies can attack it.
- **It projects the field:** a hex area of **radius 2** (19 tiles) centred on the AFG.
- **Movement:** once per player phase, the player may move the AFG **1 tile**. This is separate from clone actions. It may pass through enemies but can't end on an occupied tile.
- **Fuel:** the AFG burns **ore as fuel, 1 per turn** *(draft)*. The fuel loaded at the start of a mission is the mission's time limit (see [Economy](08_economy_and_ship.md)).

### What the field does — the central rule

> **The field cancels distortion, nothing else.**

| Inside the field | Outside the field (the fog) |
|---|---|
| No reality shifts | Reality shifts happen (forecast a turn ahead) |
| No enemy spawns | Enemies spawn (spawn points announced a turn ahead) |
| **Distortion powers don't work** for any unit standing inside | Distortion powers work |
| Clones recover from corruption | Clones gain corruption |
| Physical attacks work | Physical attacks work |

**Enemies can walk into the field and attack normally** with physical attacks. They only lose their distortion powers while inside it. A spawn point covered by the field when it resolves is **cancelled.**

## Turn order

1. **Enemy phase**
   - Enemies move.
   - Enemies **announce** their attacks (target tiles, direction, damage).
   - Next turn's **reality shifts are forecast** on fog tiles.
   - **Spawn points** are announced.
2. **Player phase**
   - Move the AFG 1 tile (optional, any time during the phase).
   - Each clone gets **1 move + 1 action**, in either order.
3. **Resolution,** in this order:
   1. Enemy attacks.
   2. Reality shifts.
   3. Spawns.
   4. AFG burns 1 fuel.
   5. Corruption changes for each clone.

## Combat

- **Deterministic:** attacks always hit and damage is fixed.
- **Displacement:** many skills push, pull, throw or swap units.
  - **Bump:** a unit pushed into another unit or an obstacle takes **1 damage**, and so does the unit it hits *(draft)*.
  - **Chasm:** a ground unit pushed into, or ending on, a chasm **dies instantly.** **Flying units are immune.**
- **Disoriented:** a unit that was pushed, pulled or damaged this turn is Disoriented until the end of the turn. It matters for shift dodging (below).
- **Rooted** *(from Act 2)*: can't move on its next turn, but can still act. Caused by vines, Vine Trappers, Pin Shot and snare mines. A pushed unit stops when it slides onto vines.
- **Jammed** *(Act 3)*: a Glitch's zap turns off the clone's skills (not Mine or Rebuild) for its next turn.
- **Downed** *(Act 3, with Dr. Hale deployed)*: a clone at 0 HP stays on the board for a turn instead of dying. Revive brings it back; otherwise it dies at the end of the next turn. Falls and shifts still kill outright.
- **Marked / Cloaked** *(Act 3)*: a Marked enemy takes +1 damage from every hit that turn; enemies don't aim at a Cloaked clone.
- **Poisoned** *(from Act 2)*: 1 damage at the end of each turn, for 2 turns. Caused by spore pods, Spore Bloomers and their clouds. Cleanse Wave cures it.

## Reality shifts

Shifts happen only on fog tiles, are always forecast one turn ahead, and are shown as an icon on the tile.

| Shift | Tile becomes | A unit standing on it... |
|---|---|---|
| **Collapse** | Chasm | Falls and dies (unless it dodges, or flies) |
| **Upheaval** | Rock | Is pushed 1 tile in the shown direction |
| **Corrode** | Sludge | Takes 1 damage |
| **Warp** | Swaps with a linked tile (both marked) | Is moved to the linked tile |
| **Mend** | Ground | Nothing happens |

Shifts are cancelled by the Engineer's Anchor Spike (its tile and the tiles next to it), the Medic's Stabilise, or the field moving over the tile.

### Who dodges shifts

| Unit | Behaviour |
|---|---|
| Clones | Never dodge. Read the forecast |
| **Low-tier enemies** (planet natives) | Dodge (take no effect), **unless Disoriented** this turn |
| **Mid-tier enemies** | Always dodge |
| **Advanced enemies** | Dodge and **exploit** shifts (ride them, feed on them, create them) |
| Machines and human tech | Never dodge |

## Corruption

A clone gains **1 corruption per turn it ends in the fog** (Riftwalkers gain 2).

| Corruption | Stage | Effect |
|---|---|---|
| 1–2 | **Touched** | Warning only |
| 3 | **Drifted** | Gains a random distortion power, usable only in the fog |
| 4 | **Hollowed** | The clone becomes an enemy: a shift-controlled beast |

- **Recovery:** ending a turn inside the field removes 1 corruption. Medics remove more.
- **After the mission:** a corrupted clone spends missions in the **Med Bay**, depending on its level *(draft: Touched 1, Drifted 3)*.

## Death

- A clone at 0 HP dies, **unless a Field Surgeon is deployed** (it is then Downed for 1 turn and can be revived).
- **Fallen deposit:** a dead clone leaves an **ore deposit** on its tile. Mining it recovers **part** of the clone's reprint and upgrade cost *(draft: 50%)*.
- The clone's **upgrades are lost.** The person's template survives, and a reprinted clone **keeps its memories** (see [Clones](03_clones.md)).

## Mining

**Mine** is an action any clone can take. The clone must stand on an **ore vein** or a **fallen deposit**, **inside the field**.

- **Ore vein:** +ore, and the **Planet Wound** rises.
- **Fallen deposit:** recovers ore from a dead clone. It doesn't wound the planet.

## Field collapse

The field collapses when the **AFG reaches 0 HP** or its **fuel runs out.**

- **The whole board becomes fog:** shifts and spawns can happen anywhere, distortion powers work everywhere, and every clone gains corruption.
- **Enemies become hyperactive:** +1 move, and they strike as soon as they have moved, without announcing the attack first *(draft: playtest this)*.
- **Repairing a destroyed AFG:** clones adjacent to it spend **2 actions in total** (Engineers count double). The AFG returns at 1 HP.
- **Empty fuel tank:** repairing doesn't help. Only a refuel skill (the Reclaimer's) restarts the AFG.
- **Or run for it:** if the objective or evac is only a turn or two away, ignore the AFG and push through.

## Winning and losing

- **Each mission defines its objectives and outcomes** (see [Missions](06_missions_and_modes.md)).
- **Mission failure:** all deployed clones are dead or Hollowed. A destroyed AFG is **not** an instant loss.
- **No retries:** every outcome, good or bad, leads to scripted consequences.
