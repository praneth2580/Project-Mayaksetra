import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from /<repo-name>/, so production builds need that base path.
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: command === 'build' || isPreview ? '/Project-Mayaksetra/' : '/',
  build: {
    rolldownOptions: {
      output: {
        // Split the download into pieces that change at different rates, so an
        // update only re-downloads what changed: React, the story data, and the
        // game code (which App.jsx already loads separately from the title screen).
        codeSplitting: {
          includeDependenciesRecursively: false, // keep shared helpers (settings, sound) with the title screen
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'story', test: /src[\\/]game[\\/]data[\\/]/ },
            { name: 'art', test: /src[\\/]render[\\/]/ },
          ],
        },
      },
    },
  },
}));
