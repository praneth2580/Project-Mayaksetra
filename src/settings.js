// Player settings: sound, music, vibration, tips, text size and colour palette.
// Stored in the browser and applied to the page as data attributes on <html>.

const KEY = 'mayaksetra.settings.v1';
const DEFAULTS = { muted: false, music: true, vibration: true, tips: true, textSize: 'normal', palette: 'standard' };

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

let current = load();
const listeners = new Set();

export const getSettings = () => current;

export function updateSettings(patch) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable: settings last for this visit */
  }
  applySettings();
  listeners.forEach((fn) => fn(current));
}

export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Text size and palette are CSS concerns: expose them on the root element.
export function applySettings() {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.textSize = current.textSize;
  document.documentElement.dataset.palette = current.palette;
}
