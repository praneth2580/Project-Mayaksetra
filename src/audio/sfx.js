// Sound effects, synthesised in the browser with the Web Audio API: chiptune-style
// blips, thuds and chimes to match the pixel art. No audio files are needed.
//
// Browsers only allow audio after a user gesture, so the audio context is created
// on the first tap anywhere (see unlockOnFirstGesture).

import { getSettings, onSettingsChange, updateSettings } from '../settings.js';
import { haptic } from './haptics.js';

const MASTER_VOLUME = 0.5;
const REPEAT_GAP_MS = 45; // the same sound won't restart more often than this

let ctx = null;
let master = null;
let noiseBuffer = null;
const lastPlayed = new Map();

export const isMuted = () => getSettings().muted;
export const setMuted = (muted) => updateSettings({ muted });
export const onMuteChange = (fn) => onSettingsChange((st) => fn(st.muted));

onSettingsChange((st) => {
  if (master) master.gain.value = st.muted ? 0 : MASTER_VOLUME;
});

// Shared with the music player.
export function audioContext() {
  return { ctx, noiseBuffer };
}

function ensureContext() {
  if (ctx) return ctx;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = getSettings().muted ? 0 : MASTER_VOLUME;
  master.connect(ctx.destination);
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

export function unlockOnFirstGesture() {
  const unlock = () => {
    const c = ensureContext();
    if (c?.state === 'suspended') c.resume();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
  // Fall silent while the game is hidden (another tab, the home screen) and pick up on return.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });
}

// ---------- Building blocks ----------

// A tone that slides from f to f2 with a quick attack and an exponential fade.
function tone({ f, f2 = f, dur = 0.1, type = 'square', vol = 0.1, delay = 0 }) {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  gain.gain.value = 0; // a gain starts at 1: without this a full-volume click can slip out at the start
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (f2 !== f) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered white noise, for impacts, rumbles and whooshes.
function noise({ dur = 0.1, vol = 0.2, filter = 'lowpass', freq = 1000, freq2 = freq, delay = 0 }) {
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.frequency.setValueAtTime(freq, t);
  if (freq2 !== freq) biquad.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t + dur);
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(biquad).connect(gain).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

const notes = (freqs, { step = 0.06, type = 'square', vol = 0.1, dur = 0.08 } = {}) =>
  freqs.forEach((f, i) => tone({ f, dur, type, vol, delay: i * step }));

// ---------- The sounds ----------

const SOUNDS = {
  // Interface
  tap: () => tone({ f: 1100, f2: 900, dur: 0.03, vol: 0.06 }),
  hold: () => tone({ f: 420, f2: 640, dur: 0.08, type: 'triangle', vol: 0.12 }),
  select: () => notes([520, 780], { step: 0.045, dur: 0.05, vol: 0.08 }),
  buy: () => notes([988, 1319], { step: 0.05, dur: 0.1, vol: 0.1 }),
  error: () => notes([150, 150], { step: 0.09, dur: 0.06, vol: 0.08 }),
  endTurn: () => {
    tone({ f: 392, f2: 523, dur: 0.08, type: 'triangle', vol: 0.12 });
    noise({ dur: 0.22, vol: 0.08, filter: 'bandpass', freq: 400, freq2: 1600, delay: 0.04 });
  },
  turnStart: () => notes([784, 1046], { step: 0.08, type: 'sine', dur: 0.12, vol: 0.08 }),

  // Units
  step: () => {
    for (const d of [0, 0.07]) {
      noise({ dur: 0.04, vol: 0.12, freq: 450, delay: d });
      tone({ f: 95, f2: 55, dur: 0.06, type: 'sine', vol: 0.2, delay: d });
    }
  },
  afgMove: () => tone({ f: 180, f2: 380, dur: 0.2, type: 'sawtooth', vol: 0.05 }),
  skill: () => tone({ f: 300, f2: 900, dur: 0.08, vol: 0.07 }),
  hit: () => {
    noise({ dur: 0.08, vol: 0.25, filter: 'bandpass', freq: 1300 });
    tone({ f: 230, f2: 80, dur: 0.1, vol: 0.11 });
  },
  bump: () => {
    tone({ f: 130, f2: 45, dur: 0.13, type: 'sine', vol: 0.32 });
    noise({ dur: 0.06, vol: 0.16, freq: 300 });
  },
  death: () => {
    tone({ f: 440, f2: 55, dur: 0.45, vol: 0.11 });
    noise({ dur: 0.4, vol: 0.16, freq: 900, freq2: 100 });
  },
  fall: () => tone({ f: 950, f2: 60, dur: 0.75, type: 'sine', vol: 0.14 }),
  shield: () => {
    tone({ f: 1500, dur: 0.2, type: 'triangle', vol: 0.09 });
    tone({ f: 2250, dur: 0.15, type: 'sine', vol: 0.05 });
  },
  heal: () => notes([440, 554, 659], { step: 0.07, type: 'sine', vol: 0.1 }),
  hollowed: () => {
    tone({ f: 220, f2: 110, dur: 0.6, type: 'sawtooth', vol: 0.08 });
    tone({ f: 233, f2: 116, dur: 0.6, type: 'sawtooth', vol: 0.06 });
  },
  drift: () => tone({ f: 660, f2: 720, dur: 0.45, type: 'sine', vol: 0.07 }),

  // The world
  rumble: () => noise({ dur: 0.4, vol: 0.22, freq: 280 }),
  collapse: () => {
    noise({ dur: 0.6, vol: 0.3, freq: 220 });
    tone({ f: 60, f2: 35, dur: 0.6, type: 'sine', vol: 0.25 });
  },
  shatter: () => {
    noise({ dur: 0.15, vol: 0.16, filter: 'highpass', freq: 3000 });
    notes([2000, 2600, 3100], { step: 0.03, type: 'triangle', dur: 0.06, vol: 0.05 });
  },
  bomb: () => {
    noise({ dur: 0.6, vol: 0.45, freq: 1500, freq2: 90 });
    tone({ f: 80, f2: 30, dur: 0.5, type: 'sine', vol: 0.35 });
  },
  spawn: () => {
    tone({ f: 120, f2: 480, dur: 0.4, type: 'sawtooth', vol: 0.06 });
    noise({ dur: 0.3, vol: 0.04, filter: 'highpass', freq: 2000 });
  },
  smother: () => {
    tone({ f: 320, f2: 140, dur: 0.15, type: 'sine', vol: 0.08 });
    noise({ dur: 0.12, vol: 0.06, filter: 'highpass', freq: 2500 });
  },
  fizzle: () => noise({ dur: 0.12, vol: 0.1, filter: 'highpass', freq: 3500, freq2: 1500 }),
  drain: () => tone({ f: 320, f2: 110, dur: 0.3, type: 'sawtooth', vol: 0.07 }),
  repulsor: () => {
    noise({ dur: 0.25, vol: 0.2, filter: 'bandpass', freq: 600, freq2: 2200 });
    tone({ f: 200, f2: 620, dur: 0.2, type: 'sine', vol: 0.12 });
  },
  fieldDown: () => tone({ f: 420, f2: 40, dur: 0.8, type: 'sawtooth', vol: 0.11 }),
  fieldUp: () => tone({ f: 80, f2: 420, dur: 0.5, type: 'sawtooth', vol: 0.09 }),

  // Resources and results
  mine: () => {
    tone({ f: 1800, dur: 0.035, type: 'triangle', vol: 0.12 });
    tone({ f: 2400, dur: 0.035, type: 'triangle', vol: 0.1, delay: 0.045 });
    tone({ f: 1046, dur: 0.16, type: 'sine', vol: 0.08, delay: 0.09 });
  },
  recover: () => notes([523, 659, 784, 1046], { step: 0.07, type: 'sine', vol: 0.09 }),
  rescue: () => notes([659, 784, 988], { step: 0.08, type: 'triangle', vol: 0.11 }),
  win: () => {
    notes([523, 659, 784], { step: 0.1, dur: 0.1, vol: 0.09 });
    tone({ f: 1046, dur: 0.4, vol: 0.09, delay: 0.3 });
  },
  lose: () => notes([392, 330, 262, 196], { step: 0.18, type: 'triangle', dur: 0.2, vol: 0.11 }),

  // Bosses
  bossIntro: () => {
    noise({ dur: 1.4, vol: 0.28, freq: 160, freq2: 60 });
    tone({ f: 55, f2: 41, dur: 1.6, type: 'sawtooth', vol: 0.12 });
    tone({ f: 82, f2: 62, dur: 1.6, type: 'sawtooth', vol: 0.08 });
    notes([220, 208, 196], { step: 0.35, type: 'triangle', dur: 0.5, vol: 0.08 });
  },
  bossPhase: () => {
    // A roar: two detuned saws sliding down, over a crash.
    tone({ f: 300, f2: 70, dur: 0.9, type: 'sawtooth', vol: 0.12 });
    tone({ f: 317, f2: 74, dur: 0.9, type: 'sawtooth', vol: 0.09 });
    noise({ dur: 0.8, vol: 0.35, freq: 2400, freq2: 150 });
    tone({ f: 70, f2: 30, dur: 0.7, type: 'sine', vol: 0.3, delay: 0.05 });
  },
  bossDown: () => {
    // A long collapse: three blasts, then a falling tone and a rising chord.
    for (const d of [0, 0.25, 0.5]) {
      noise({ dur: 0.7, vol: 0.4, freq: 1800, freq2: 80, delay: d });
      tone({ f: 90, f2: 28, dur: 0.6, type: 'sine', vol: 0.32, delay: d });
    }
    tone({ f: 600, f2: 40, dur: 1.6, type: 'sawtooth', vol: 0.08, delay: 0.3 });
    [392, 494, 587, 784].forEach((f, i) => tone({ f, dur: 0.5, type: 'triangle', vol: 0.08, delay: 1.1 + i * 0.14 }));
  },
};

export function play(name) {
  if (getSettings().muted || !SOUNDS[name]) return;
  const c = ensureContext();
  if (!c || c.state !== 'running') return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? 0) < REPEAT_GAP_MS) return;
  lastPlayed.set(name, now);
  try {
    SOUNDS[name]();
  } catch {
    /* a failed sound must never break the game */
  }
}

// A game moment: its sound, plus a vibration where it has one (works even when muted).
export function cue(name) {
  play(name);
  haptic(name);
}

// ---------- Game events → sounds ----------

// The engine logs everything that happens; each kind of line has a sound.
const LOG_SOUNDS = [
  [/ falls!/, 'bossDown'],
  [/ reels!/, 'bossPhase'],
  [/erupt from the ground|burst out of the ground|tear the ground open/, 'rumble'],
  [/answer the call/, 'spawn'],
  [/falls into a chasm|collapses under/, 'fall'],
  [/turns Hollowed/, 'hollowed'],
  [/ is dead|destroyed\./, 'death'],
  [/takes \d+ damage \(bump\)/, 'bump'],
  [/takes \d+ damage/, 'hit'],
  [/shield absorbs/, 'shield'],
  [/bomb explodes/, 'bomb'],
  [/tears out of the fog/, 'spawn'],
  [/smothered/, 'smother'],
  [/fizzles|distortion fails/, 'fizzle'],
  [/spire shatters|Shardback shatters/, 'shatter'],
  [/drains the AFG/, 'drain'],
  [/field collapses/, 'fieldDown'],
  [/field returns/, 'fieldUp'],
  [/Mined 1 ore|Recovered \d+ ore/, 'mine'],
  [/template recovered/, 'recover'],
  [/stabilised and evacuated/, 'rescue'],
  [/repulsor fires/, 'repulsor'],
  [/Drifted/, 'drift'],
];
const MAX_PER_BATCH = 4;

// Plays the sounds for a batch of new log entries, spaced out slightly.
export function playForLog(entries) {
  const names = [];
  for (const { text } of entries) {
    const hit = LOG_SOUNDS.find(([re]) => re.test(text));
    if (hit && !names.includes(hit[1])) names.push(hit[1]);
  }
  names.slice(0, MAX_PER_BATCH).forEach((n, i) => setTimeout(() => cue(n), i * 70));
}

// Captions shown during turn resolution that have their own sound.
export function playForCaption(caption) {
  if (!caption) return;
  if (caption === 'Reality shifts') play('rumble');
  else if (caption === 'Hyperactive strikes') cue('hit');
  else if (/^Turn \d+/.test(caption)) play('turnStart');
}
