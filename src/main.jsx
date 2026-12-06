import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { play, unlockOnFirstGesture } from './audio/sfx.js';
import { applySettings } from './settings.js';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

applySettings();
unlockOnFirstGesture();
// iPhone Safari ignores touch-action for pinches: stop the page zooming there too.
// The board's own pinch zoom uses pointer events, which this doesn't touch.
document.addEventListener('gesturestart', (event) => event.preventDefault());
// Capture phase, so buttons inside popups that stop clicks bubbling still make a sound.
document.addEventListener(
  'click',
  (event) => {
    const el = event.target.closest?.('button, [data-sfx]');
    if (!el || el.disabled) return;
    if (el.dataset.held === '1') {
      // The click that ends a press-and-hold: the hold already made its sound.
      el.dataset.held = '';
      return;
    }
    // Greyed-out buttons (a skill with no target) answer with a short buzz.
    const name = el.getAttribute('aria-disabled') === 'true' ? 'error' : (el.dataset.sfx ?? 'tap');
    if (name !== 'none') play(name);
  },
  true,
);

// Offline support. Only in production builds, so the dev server is never cached.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* offline support is optional */
    });
  });
}
