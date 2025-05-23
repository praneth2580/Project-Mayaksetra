# Tech Stack and Deployment

## Technology Stack

### Frontend
- **React.js** — Primary framework for building the UI and gameplay interface.
- **Redux / Context API** — State management for game data and UI states.
- **Three.js / Canvas API (optional)** — For rendering hex grid and animations if needed.
- **CSS / Tailwind** — Styling and responsive design.

### Backend (optional for future expansion)
- Currently, gameplay is client-side only.
- Potential for a Node.js backend for multiplayer or cloud save.

### Data Storage
- Local storage or IndexedDB for saving player progress.
- JSON files or embedded data for unit, enemy, and mission definitions.

## Deployment

### Hosting
- **GitHub Pages** — Hosting the static web app.
- Automatic deployment via GitHub Actions on push to main branch.

### Build Process
- Use Create React App or Vite for bundling.
- Minification and optimization for faster load times.

### Version Control
- Git for source control.
- Branching strategy for features and bug fixes.

## Development Tools
- ESLint / Prettier for code quality.
- Jest / React Testing Library for unit tests.
- Chrome DevTools and React Developer Tools for debugging.