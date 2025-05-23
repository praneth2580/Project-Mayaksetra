# Board and Environment

## Board Layout

* The game board is a **20x20 grid**, divided into **hexagonal tiles**.
* Each tile represents a portion of the alien surface — hills, plains, craters, organic terrain, corrupted zones, etc.
* The grid is **procedurally generated** per mission to promote replayability.

## Tile Types

* **Stable Terrain**: Usable for movement and interactions inside the AFG.
* **Unstable Terrain**: Outside the AFG, effects change each turn; units cannot occupy safely.
* **Hazardous Zones**: Poisonous flora, lava vents, crystal spikes, corrosive sludge — damage or affect movement.
* **Objective Tiles**: Extraction points, data cores, deployable anchors, rescue pods, etc.
* **Resource Nodes**: Can be mined for rare minerals or energy if brought into AFG.

## Environment and Reality Mechanics

* The alien planet is under the influence of **temporal-reality distortion**. Outside the AFG:

  * Units and terrain may **shift, mutate, or disappear** each turn.
  * Unobserved enemies may **relocate or clone themselves**.
  * Resources degrade over time.

* **AFG (Anchor Field Generator)** stabilizes a **5x5 square** area of the grid:

  * Only one AFG field can be active at a time.
  * Any action taken outside the AFG is unreliable, dangerous, or outright impossible.
  * AFG can be moved strategically during the player’s turn.

## Fog of War

* Areas outside the AFG are covered by a **Reality Fog**:

  * Visual indicators fade.
  * Entities and terrain are hidden or shown distorted.
  * Units lose visibility and precision.

## Stability Zones

* Some rare tiles may naturally resist the distortion — forming **natural stability anchors**.

  * They can serve as temporary “safe zones” if brought into the AFG.
  * These may be leveraged for strategic base camps or respawn points.

---

Next: `3_anchor_field_generator.md`