// Short vibrations for impactful moments, on phones that support it (Android).
import { getSettings } from '../settings.js';

const PATTERNS = {
  hit: 15,
  bump: 20,
  fall: 40,
  death: [30, 40, 30],
  hollowed: [40, 30, 40],
  bomb: 50,
  collapse: 60,
  fieldDown: [60, 50, 60],
  lose: [80, 60, 120],
  bossIntro: [120, 80, 200],
  bossPhase: [90, 40, 90, 40, 160],
  bossDown: [80, 50, 80, 50, 80, 50, 300],
};

export function haptic(name) {
  if (!getSettings().vibration || !PATTERNS[name]) return;
  try {
    navigator.vibrate?.(PATTERNS[name]);
  } catch {
    /* vibration is optional */
  }
}
