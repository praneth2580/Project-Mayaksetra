# 10. Tech and Roadmap

## Tech stack

| Area | Choice |
|---|---|
| **App** | React + Vite. Static site on GitHub Pages, deployed by GitHub Actions on push to `main` |
| **Game logic** | Pure JavaScript modules in `src/game/`. A reducer with no React inside, so the rules can be tested on their own |
| **Rendering** | Pixel-art Canvas renderer (`src/render/`), scaled up with crisp edges |
| **Content** | Missions, clones and enemies as data files (see [Missions](06_missions_and_modes.md#mission-data-format)) |
| **Saves** | Local storage / IndexedDB. Optional cloud saves later |
| **Platform** | Mobile-first, installable to the home screen (web app manifest) |
| **Loading** | The first download is just the title screen and React. The rest of the game comes as separate files fetched in the background: game code, story data (`src/game/data/`) and art (`src/render/`). Updates re-download only the files that changed, and the offline cache picks up every file. Split set in `vite.config.js`; the title/game split is in `src/App.jsx` |

## Current prototype vs. this design

**Status (2026-12-06): the full story campaign is built and playable:** four acts and the finale (55 handwritten missions, about 43 played per campaign), 30 people in 8 classes, five biomes with their own palettes and tiles, every act's enemies and boss, crew conversations, the endings system, upgrades, sound, music and effects. Since 2026-12-07 there is also **Endless mode** (Phase 4), a **difficulty setting** (Story, Normal, Hard), **feats**, an **end-of-campaign summary** and **a music theme for each biome**. The first prototype, built **before** this redesign, looked like this:

| Prototype now | This design |
|---|---|
| 20×20 board | 7×7 to 10×10, handwritten per mission |
| 5×5 square field you move by spending power | Physical AFG, radius-2 hex field, moves 1 tile per turn, runs on ore fuel |
| Random, unannounced shifts | Shifts forecast a turn ahead, 5 types |
| Clones lose HP in the fog | Corruption stages, no flat damage |
| No enemies or skills | Telegraphed enemies, displacement skills |
| SVG vector art | Pixel-art Canvas |

## Roadmap

### Phase 1: core rules prototype
- Small board, physical AFG and radius-2 field, the turn order, telegraphed attacks, forecast shifts.
- The four starting clones' kits; Crystal Flats enemies (Stalk Beast, Void Leech, Shardback, Rift Spitter).
- Previews, and undo for moves.
- **Goal:** answer "Is a single turn fun?"

### Phase 2: Act 1 vertical slice
- The mission data format and engine, and **all Act 1 missions handwritten** with their branches.
- Fuel, mining, the Planet Wound, corruption, field collapse.
- A minimal ship: Bridge, Cloning Bay, Med Bay, Comms Deck.
- Pixel-art Crystal Flats tileset and sprites.
- **Goal:** answer "Is the campaign loop fun?"

### Phase 3: full campaign (done)
- Acts 2–4 and the finale, the remaining ship rooms, adaptation, and the endings system.

### Phase 4: endless mode (done)
- Mission generation mixed with handpicked missions (echoes and bosses). See [Missions and modes](06_missions_and_modes.md#endless-mode-built).
- Also done alongside it: difficulty, feats, records and the end-of-campaign summary.

## Open questions

- **"10 missions per act":** read as 10 *played* per act, with more written for branches. Not yet confirmed.
- **Numbers to tune in playtesting:** fuel per mission, reprint costs, fallen-deposit refund, quota sizes, Med Bay durations, Planet Wound thresholds.
- **Hyperactive enemies:** decided: with the field down, enemies strike right after moving, without a warning. Needs a playtest.
- **The final list of core endings.**
