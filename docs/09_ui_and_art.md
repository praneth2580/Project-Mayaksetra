# 9. UI and Art

## Art direction

**Crisp isometric pixel art,** in the spirit of Into the Breach's clarity, with Māyākṣetra's own identity. Never copy another game's art or UI.

### Principles
1. **Readability above everything.** At any moment the player can see:
   - every enemy's announced attack (target tiles, direction arrows, damage);
   - every forecast shift (an icon on the tile: chasm, rock, sludge, warp link, mend);
   - every spawn point;
   - the field's boundary.
2. **Preview before you commit.** When aiming a skill, the board shows exactly what will happen: pushes, bumps, deaths, chasm falls, cancelled shifts.
3. **Units stand out from the terrain:** strong silhouettes and contrasting colours.
4. **A small palette per biome:** Crystal Flats in crystal blues and violets; the Overgrowth in deep greens; the Lab in cold greys and glitch-magenta; the Epicentre in red-black.
5. **Short, punchy effects:** screen shake on hits, a flash on death, crumbling for collapses. Nothing slow.

### Signature look: field vs. fog
- **Inside the field:** clean, stable, full-colour pixel art.
- **In the fog:** dithered, flickering, colour-shifted pixels. Tiles glitch and shimmer subtly, so reality looks unreliable. This is the "Māyā" (illusion) theme made visible.
- **The field's boundary:** a glowing geometric pattern inspired by the mandala and yantra.

### Production
- **Art is made in-house** for now: pixel sprites created by the developer (with Claude). It can be replaced by commissioned art later.
- **Rendering:** a low-resolution Canvas, scaled up with sharp, pixelated edges (replacing the current SVG prototype).

## UI (mobile-first)

- **Layout:** portrait phone. The whole board on one screen, with a slim top bar and a thumb-height bottom dock.
- **Top bar:** turn and fuel remaining, objective progress, AFG HP, menu.
- **Bottom dock:** the squad (4 cards with HP pips, corruption pips, and an "acted" marker), the selected clone's two skills, AFG move, End turn.
- **Touch:**
  - Tap a clone to select it; tap a tile to move.
  - Tap a skill, then a target. The preview appears; tap again to confirm.
  - **Undo** is available for moves within the current turn.
- **Large touch targets** (at least 48px). Respects the notch and home-bar areas. No page scrolling or zooming.
- **Desktop:** the same layout, plus mouse hover previews and keyboard shortcuts.

## Accessibility

- **Never colour alone:** every forecast and status uses an icon or a pattern as well.
- **Colourblind palettes** and adjustable text size.
- **No time pressure on input:** the game always waits for the player.
