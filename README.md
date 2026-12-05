<p align="center">
  <img src="public/logo.svg" alt="Māyākṣetra" width="520" />
</p>

# Māyākṣetra

*(Sanskrit: Field of Illusion)*

### ▶ [Play now: praneth2580.github.io/Project-Mayaksetra](https://praneth2580.github.io/Project-Mayaksetra/)

The whole story campaign is playable in the browser: four acts (Crystal Flats, the Overgrowth, the Fractured Lab, the Epicentre) and the finale, Māyā, with endings assembled from your choices. It is built for phones held in landscape. It installs as an app (PWA) and works offline after the first visit:
- **Android / Chrome / Edge:** tap **Install app** on the title screen, or use the browser menu's *Install* option.
- **iPhone / iPad (Safari):** tap **Share**, then **Add to Home Screen**.

## Screenshots

![A mission: mechs defend a drill inside the anchor field](public/screenshots/mission.png)

| Choosing a squad | The ship between missions |
|---|---|
| ![Squad select](public/screenshots/squad.png) | ![The ship](public/screenshots/ship.png) |

## Overview

Māyākṣetra is a mobile-first, turn-based tactics game. You command a squad of clones on an alien planet where reality is unstable, protected only by the small field of stable ground projected by the Anchor Field Generator (AFG). Enemy attacks and reality shifts are announced a turn ahead, so every turn is a readable puzzle: push enemies into collapsing ground, cancel spawns with the field, and finish the objective before the AFG's ore fuel runs out.

The ore you mine pays for everything, and every ore wounds the planet, which is alive and fighting back. The game has a handwritten, branching story campaign across four biomes, followed by an endless mode.

---

## Documentation

The full game design is in [`docs/`](docs/):

- [1. Vision](docs/01_vision.md): pitch, design pillars, inspirations, platform
- [2. Core Rules](docs/02_core_rules.md): the board, AFG and field, turn order, combat, shifts, corruption, collapse
- [3. Clones](docs/03_clones.md): classes, the people you clone, kits, squad rules
- [4. Enemies](docs/04_enemies.md): tiers, biome rosters, bosses, the Hollowed, planet adaptation
- [5. Terrain and Biomes](docs/05_terrain_and_biomes.md): tiles and the four biomes
- [6. Missions and Modes](docs/06_missions_and_modes.md): mission types, scripted outcomes, campaign, endless mode, data format
- [7. Story and Campaign](docs/07_story_and_campaign.md): acts, reveals, choices, endings, cast
- [8. Economy and Ship](docs/08_economy_and_ship.md): ore, the Planet Wound, the company quota, ship rooms
- [9. UI and Art](docs/09_ui_and_art.md): pixel-art direction, readability, mobile UI
- [10. Tech and Roadmap](docs/10_tech_and_roadmap.md): stack, prototype status, build phases, open questions

---

## Getting Started

This project is built with React + Vite and hosted on GitHub Pages as a static web app.

### Running Locally

1. Clone the repository  
2. Install dependencies: `npm install`  
3. Run the development server: `npm run dev`  
4. Open [http://localhost:5173](http://localhost:5173) in your browser  

`npm run build` writes a production build to `dist/`; `npm run preview` serves it locally.

### Project Structure

```
src/
  game/                 Pure game logic (no React), runnable in Node
    hex.js                Hex math (odd-r offset coordinates)
    constants.js          Tuning values
    campaign.js           Ore, Planet Wound, quota, roster, outcomes, saves
    data/                 People, enemies, terrain, mutations, missions/act1.js
    engine/               core (effects), skills, intents, turn (AI + resolution), actions
  render/
    sprites.js            Hand-placed pixel art
    board.js              Canvas board renderer
  ui/                   React screens: Title, Ship, Dialogue, SquadSelect, MissionScreen, Debrief, ActEnd
  App.jsx               Screen flow and save/resume
```

The game is **mobile-first and landscape-only**: designed for a phone held sideways, with touch controls and a board you can pan and zoom. Campaign progress and any mission in progress are saved in the browser.

### PWA

- `public/manifest.webmanifest`: app name, colours, landscape orientation, icons.
- `public/sw.js`: service worker for offline play. Pages are fetched network-first so updates arrive; assets and fonts are served from the cache and refreshed in the background. It is registered only in production builds.
- `scripts/make-brand.mjs`: regenerates the logo, favicon and app icons from one pixel design (`node scripts/make-brand.mjs`).
- `public/screenshots/`: screenshots used here, in the install prompt and in link previews.

### Deployment

- Live at **https://praneth2580.github.io/Project-Mayaksetra/**.
- Deployed automatically to GitHub Pages by GitHub Actions (`.github/workflows/deploy.yml`) on every push to `main`.

---

## Contributing

Contributions are welcome! Please see the `CONTRIBUTING.md` for guidelines.

---

## License

[MIT License](LICENSE)

---

## Contact

For questions or collaboration, please open an issue or reach out via GitHub.

---

Thank you for checking out Māyākṣetra — the Field of Illusion. Prepare your clones, stabilize reality, and survive the unknown!

