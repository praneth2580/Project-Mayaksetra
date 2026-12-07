# 9. UI and Art

## Art direction

**Crisp isometric pixel art,** in the spirit of Into the Breach's clarity, with Māyākṣetra's own identity. Never copy another game's art or UI.

### Principles
1. **Readability above everything, without clutter.** The board shows only what the player needs right now:
   - **Always visible:** the field boundary, a small red chevron on each enemy's tile edge pointing the way it will strike, red corner brackets on the tiles it will hit, forecast shift icons, and spawn points. Nothing translucent is painted over tiles or units.
   - **On demand:** an attack's full path and damage number appear when you tap that enemy or its target, or for every enemy with the **Threats** toggle on.
   - **Health pips** appear only on damaged enemies, objectives and the AFG, and on whatever is tapped. Squad HP is shown in the squad rail, not on the board.
   - **Movement range** is one green outline around the reachable area. Targets you can pick are outlined in yellow; the selected mech is outlined in white.
   - **Plain ground is nearly flat.** Only terrain that matters (ore, sludge, chasm, rock) is textured.
2. **Preview before you commit.** When aiming a skill, the board shows exactly what will happen: pushes, bumps, deaths, chasm falls, cancelled shifts.
3. **Units stand out from the terrain:** strong silhouettes and contrasting colours.
4. **Friend or foe at a glance:** every unit stands on a coloured base ring: green for your squad, red for enemies, gold for objectives, cyan for the AFG. Every enemy has its own shape and colour, and all of them have red eyes.
5. **Mechs you can tell apart at a glance:** every class has a different silhouette (wide, tall, squat, round), and each mech wears its pilot's colour.
6. **A small palette per biome:** Crystal Flats in crystal blues and violets; the Overgrowth in deep greens; the Lab in cold greys and glitch-magenta; the Epicentre in red-black.
7. **Short, punchy effects:** screen shake on hits, a flash on death, crumbling for collapses. Nothing slow.

### Signature look: field vs. fog
- **Inside the field:** clean, stable, full-colour pixel art.
- **In the fog:** the ground is tinted violet and pale streaks of mist drift across it, with an occasional glitching tile. The field is the only bright, clean area, so the eye goes to it first.
- **The field's boundary:** a glowing geometric pattern inspired by the mandala and yantra.

### Production
- **Art is made in-house** for now: pixel sprites created by the developer (with Claude). It can be replaced by commissioned art later.
- **Rendering:** a pixel Canvas with 32x24 hex tiles (hills rise 5 pixels higher), scaled with sharp, pixelated edges. All units, objects and terrain are drawn at full resolution. Boulders, crystal spires and ore clusters are generated from code, with a few variants each; everything else is hand-placed pixel art.

## UI (mobile-first, landscape only)

- **Orientation:** the game plays in **landscape only.** In portrait it shows a "turn your device sideways" notice. The installed app locks to landscape, and a Fullscreen button locks it in the browser where supported.
- **Mission layout,** left to right:
  - **Squad rail:** one card per mech. The portrait is on the left and health is a vertical bar on the right that fills from the bottom (green, then yellow, then red). Below them is one row of symbols in priority order: a blinking red **!** if an enemy is aiming at the mech, then corruption, in the fog, shielded/braced, and finally a boot (move) and bolt (action) that grey out once used. When both are used, a single green ✓ replaces them. The AFG card shows the danger badge, its health, fuel and whether it can still move.
  - **Board:** fills the middle. A slim top bar shows, in symbols: the turn (hourglass, orange on the last turn), fuel (gold; an orange badge at 3, a blinking red badge at 2 or when it will run out before evac), the AFG's health segments (a red DOWN badge when the field collapses), the objective with its own icon and short progress ("0/2"), a purple eye badge counting what the planet has learned, and icon buttons for Threats and the log. Press and hold any of them for details. A summary of the tapped tile floats over the bottom: name and health segments, the attack and fog power as symbol chips, and the tile's terrain.
  - **Command panel:** the selected mech's name, class, health segments and move/action icons, then its skills. Each skill shows its name and its effect as symbol chips (range, damage, push, pull, heal and so on), plus a word where a symbol isn't enough ("ally", "AFG"). Then Undo and End turn / Confirm.
- **Icons are coloured by meaning and severity**, the same everywhere:
  | Colour | Means | Examples |
  |---|---|---|
  | Red | Critical | Danger badge, damage, death, spawns, fuel at 2 or less |
  | Orange | Running out | Low fuel (3), Drifted corruption (3), bombs, collapse |
  | Purple | The fog and its effects | In the fog, corruption 1–2, daze |
  | Blue | Protection and reach | Shielded, braced, range, pylons |
  | Green | Available or good | Move and action still available, healing, done |
  | Gold | Resources | Ore, fuel |
  | White | Moving units | Push, pull, swap, leap |
  Statuses that need attention are **solid badges** (a dark icon on a block of colour); routine information such as move and action uses plain coloured icons, greyed once used. Critical badges blink.
- **Press and hold** any rail card, the mech header, a skill or the tile summary to read the full written details. One icon set is used everywhere.
- **The board is zoomable:** drag to pan, pinch or mouse wheel to zoom, and +, − and fit buttons. It starts fitted to the screen.
- **Touch:**
  - Tap a clone (on the board or the rail) to select it; tap a green tile to move.
  - Tap a skill, then a yellow target tile. The preview appears; tap again or press Confirm.
  - Tap the AFG, then a yellow tile next to it, to move the field.
  - **Undo** is available for moves within the current turn.
- **Other screens** (ship, squad, debrief) use side navigation and multi-column cards to suit a short, wide screen.
- **Readable text:** pixel font for headings and buttons, a plain font for descriptions. Touch targets are at least 40px. Respects the notch areas. No page scrolling or zooming.
- **Desktop:** the same layout, plus mouse hover details.

## Visual effects

Worked out by comparing each new board state with the one before it, so effects always match what actually happened, including during the step-by-step turn resolution.

- **Movement:** units slide between tiles (with a small hop) instead of jumping; pushes slide too. Teleports and warps show a puff at both ends.
- **Hits:** a white flash on the unit, a damage number that pops and rises, flying debris, and a screen shake for hits of 2 or more (or on the AFG). Healing shows a rising green number.
- **Deaths:** a burst of pixels in the unit's colours with a ring. Units that fall into a chasm shrink and sink into it.
- **Spawns:** purple wisps; the enemy fades in.
- **The world:** dust and a shake when ground collapses, debris when rock erupts, a splash for sludge, flying shards when a spire shatters, an explosion ring and shake for bombs, gold sparkles and a "+1" for mining, a large ring and shake when the field collapses.
- **Reduced motion:** if the device asks for reduced motion, shakes and sliding are turned off and particles are halved.

## Sound

- **Synthesised in the browser** (Web Audio API): chiptune-style blips, thuds and chimes to match the pixel art. There are no audio files, so nothing extra to download or cache offline.
- **About 35 sounds:**
  - **Interface:** tap, hold, select, buy, an error buzz on greyed-out buttons.
  - **Units:** moving, the AFG moving, skills, hits, knock-into thuds, deaths, falling into chasms, shields, healing, Drifted and Hollowed.
  - **The world:** shift rumbles, collapse, shattering spires, bombs, spawns, smothered spawns, fizzling bolts, the AFG being drained, the field going down and coming back.
  - **Results:** mining, recovering a template, rescues, turn start, win and loss.
- **Driven by the mission log:** every logged event with a sound plays it, so sounds follow the step-by-step turn resolution automatically.
- **Sound on/off** in the mission top bar, on the title screen and in the ship menu; the setting is remembered.
- Browsers only allow audio after a tap, so sound starts with the player's first touch.

## Music and vibration

- **Music:** short looping chiptune pieces, sequenced and synthesised live (no files). It switches with the screen.
  - **Ship and menus:** calm and slightly uneasy (A minor, 72 bpm).
  - **One mission theme per biome:**
    - Crystal Flats: tense and driving, with bells (A minor, 100 bpm).
    - The Overgrowth: a loose, syncopated groove with plucked notes (D dorian, 92 bpm).
    - The Fractured Lab: mechanical sixteenths, like a sequencer stuck on a loop (E minor, 112 bpm).
    - The Epicentre: slow and heavy, with a heartbeat kick under a tritone (C minor, 84 bpm).
    - Māyā: eerie whole-tone chords, bells and the heartbeat (96 bpm).
  - **Bosses:** a boss theme, and a faster one once the boss breaks.
- **Vibration** on phones that support it (most Android phones): light pulses for hits, knock-into thuds and falls, stronger ones for deaths, bombs, collapsing ground, the field going down and losing a mission.

## Feats, records and the campaign summary

- **Feats:** 29 achievements in six groups: Missions, Bosses, Campaign, Story, Endings and Endless. Code: `src/game/data/feats.js`.
  - They are stored apart from the campaign (`src/records.js`), so a new campaign or a reset never erases them.
  - A feat earned in a mission shows on its debrief; one earned at an act's end shows on the act's ending screen.
  - Every feat, earned or not, is listed under Records → Feats on the ship, and from the title screen's **Feats** button.
- **Records:** every finished campaign is kept, with its ending, difficulty, missions, clone deaths and Planet Wound. The best Endless wave is kept for each difficulty. The title screen's Feats button has a History page showing both.
- **End-of-campaign summary:** under the ending, on the finale's last screen:
  - The ending's name and the difficulty played (and whether it was ever turned down).
  - The campaign in numbers: missions, turns, kills, bosses, pushes and pulls, kills by the planet, ore mined and delivered, clone deaths, the Hollowed, templates, the Planet Wound and tricks learned.
  - The clone who acted most, and the one who died most.
  - The road taken, act by act: every mission and its outcome, with each act's quota.
  - The new feats earned in this campaign.

## Settings

A Settings panel (title screen, ship menu, and the gear in the mission top bar) with: sound effects, music and vibration on/off, tips on/off (plus *Show again*), text size (normal, large, extra large) and colours (standard or colourblind-friendly). Settings are remembered.

## Reloads, Back and stray gestures

- **Nothing is lost on a reload.** The campaign and the mission in progress are saved after every action. The debrief and an act's intro are saved too, so a reload can't skip the ore delivery or the story. The training is kept for the open tab, at the step the player reached.
- **A reload goes straight back to where the player was** (a mission, the debrief, the ship, the training). A fresh launch, in a new tab or the installed app, still opens on the title screen.
- **No do-overs:** pressing End turn saves the turn's outcome at once, before the replay. Reloading during the replay comes back to the next turn, not to a second try.
- **The Back button or swipe-back** steps back inside the game (squad selection → briefing → ship). It does nothing during a mission and never leaves the page.
- **No stray zooming:** the page can't be pinched or double-tapped into zoom; only the board zooms. Pull-to-refresh, text selection and the long-press menu are off.
- **The screen stays awake during a mission** where the browser supports it. **Sound and music pause** while the game is hidden.

## Training and tips

- **Training:** a short guided fight in the Dhruva simulator, offered the first time the player starts a new campaign and always available from the title screen. It never touches the save. In 17 steps, VEDA shows how to:
  - read an enemy's attack
  - select and move a mech
  - Slam a beast into a chasm
  - mine ore
  - move the AFG
  - read shifts and spawns
  - end the turn

  It also explains fuel, corruption and press-and-hold for details, then ends with a free finish. The steps appear in a strip under the top bar, and the board shrinks to fit below it. Whatever to tap next glows. A step that waits for an action can be skipped, and End turn stays locked until the step that asks for it.
- **Tips:** the first time something appears in a campaign mission, a short card explains it, one at a time. That covers field collapse, each objective type, shifts, spawns, fog powers, corruption, low fuel, vines, poison, conveyors, doors, rifts, hidden enemies and more. Seen tips are remembered apart from the save, so a new campaign doesn't repeat them. Finishing the training marks the tips it already covered as seen.

## Accessibility

- **Never colour alone:** every forecast and status uses an icon or a pattern as well.
- **Colourblind-friendly palette:** swaps red/green for orange/blue on the board (base rings, attack markers, movement outline, health) and in the interface.
- **Adjustable text size:** normal, large and extra large.
- **Reduced motion** is respected (see Visual effects).
- **No time pressure on input:** the game always waits for the player.
