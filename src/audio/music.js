// Background music: short looping chiptune pieces, sequenced and synthesised live with
// the Web Audio API (no audio files). One calm piece for the ship and menus, a mission
// theme for each biome, and a boss theme with a faster version for a boss's final phase.
import { getSettings, onSettingsChange } from '../settings.js';
import { audioContext } from './sfx.js';

const MUSIC_VOLUME = 0.22;
const LOOKAHEAD_S = 0.15;
const TICK_MS = 30;

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

// Four chords per loop, one per bar (MIDI note numbers).
const TRACKS = {
  // Calm and a little uneasy: A minor, F major 7, D minor, E minor.
  ship: {
    bpm: 72,
    chords: [
      [57, 60, 64],
      [53, 57, 60, 64],
      [50, 53, 57],
      [52, 55, 59],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n, 16));
      if (i % 2 === 0) play('arp', chord[(i / 2) % chord.length] + 12, 2);
      if (i === 0 || i === 8) play('bass', chord[0] - 12, 8);
    },
  },
  // Crystal Flats: tense and driving, bright bells over it. A minor, A minor, F major, E major.
  'biome:flats': {
    bpm: 100,
    chords: [
      [57, 60, 64],
      [57, 60, 64],
      [53, 57, 60],
      [52, 56, 59],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n, 16));
      if (i % 2 === 0) play('bass', chord[0] - 12, 1.5);
      play('arp', chord[i % chord.length] + 12, 0.8);
      if (i % 4 === 2) play('hat', 0, 0.3);
      if (i === 0 || i === 8) play('kick', 0, 1);
      if (i === 12) play('snare', 0, 1);
      if (i === 6 || i === 14) play('bell', chord[2] + 24, 3);
    },
  },
  // The Overgrowth: loose and organic, a syncopated groove in D dorian. Dm, G, Dm, C.
  'biome:overgrowth': {
    bpm: 92,
    chords: [
      [50, 53, 57],
      [55, 59, 62],
      [50, 53, 57],
      [48, 52, 55],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n, 16));
      if ([0, 3, 6, 10, 12].includes(i)) play('bass', chord[0] - 12 + (i === 10 ? 7 : 0), 1.5);
      if ([2, 5, 7, 11, 14].includes(i)) play('pluck', chord[(i * 3) % chord.length] + 12 + (i === 14 ? 2 : 0), 1.2);
      if (i % 2 === 1) play('hat', 0, 0.3);
      if (i === 0 || i === 6 || i === 10) play('kick', 0, 1);
      if (i === 12) play('snare', 0, 1);
    },
  },
  // The Fractured Lab: mechanical sixteenths, a sequencer stuck on a loop. Em, Cmaj7, Am, B7.
  'biome:lab': {
    bpm: 112,
    chords: [
      [52, 55, 59],
      [48, 52, 55, 59],
      [45, 48, 52],
      [47, 51, 54, 57],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n, 16));
      const up = [0, 1, 2, 3, 2, 1, 0, 1];
      play('arp', chord[up[i % 8] % chord.length] + 24, 0.5);
      if (i % 4 === 0) play('bass', chord[0] - 12, 1);
      if (i % 4 === 2) play('bass', chord[0], 0.5);
      if (i % 2 === 0) play('hat', 0, 0.3);
      if (i === 0 || i === 8) play('kick', 0, 1);
      if (i === 4 || i === 12) play('snare', 0, 1);
      if (i === 15) play('bell', chord[1] + 36, 1);
    },
  },
  // The Epicentre: slow and heavy, a heartbeat under a tritone. Cm, F# diminished, Ab, G.
  'biome:epicentre': {
    bpm: 84,
    chords: [
      [48, 51, 55],
      [54, 57, 60],
      [44, 48, 51],
      [43, 47, 50],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n + 12, 16));
      if (i === 0 || i === 8) play('bass', chord[0] - 12, 6);
      if (i === 0 || i === 2 || i === 8 || i === 10) play('kick', 0, 1); // lub-dub
      if (i === 6 || i === 13) play('arp', chord[2] + 12 + (i === 13 ? 6 : 0), 1.5);
      if (i === 12) play('snare', 0, 1);
    },
  },
  // Māyā, the finale: eerie whole-tone chords drifting, bells and the heartbeat. C+, D+, E+, D+.
  'biome:maya': {
    bpm: 96,
    chords: [
      [48, 52, 56],
      [50, 54, 58],
      [52, 56, 60],
      [50, 54, 58],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n + 12, 16));
      if (i % 3 === 0) play('bell', chord[(i / 3) % chord.length] + 24 + (i >= 9 ? 12 : 0), 2);
      if (i === 0 || i === 2 || i === 8 || i === 10) play('kick', 0, 1);
      if (i % 4 === 2) play('bass', chord[0] - 12, 2);
      if (i === 15) play('hat', 0, 0.3);
    },
  },
  // Boss fights: heavy and dark. D minor, D minor, B flat, A major.
  boss: {
    bpm: 132,
    chords: [
      [50, 53, 57],
      [50, 53, 57],
      [46, 50, 53],
      [45, 49, 52],
    ],
    step(play, chord, i) {
      if (i === 0) chord.forEach((n) => play('pad', n + 12, 16));
      if (i % 2 === 0) play('bass', chord[0] - 12 + (i % 4 === 2 ? 12 : 0), 1.5);
      play('arp', chord[(i * 2) % chord.length] + 24, 0.6);
      if (i % 4 === 0) play('kick', 0, 1);
      if (i === 4 || i === 12) play('snare', 0, 1);
      if (i % 2 === 1) play('hat', 0, 0.3);
    },
  },
  // A boss's final phase: faster and more frantic, with a Phrygian lurch (D minor, E flat).
  bossRage: {
    bpm: 150,
    chords: [
      [50, 53, 57],
      [51, 55, 58],
      [50, 53, 57],
      [49, 52, 55],
    ],
    step(play, chord, i) {
      if (i === 0 || i === 8) chord.forEach((n) => play('pad', n + 12, 8));
      play('bass', chord[0] - 12 + (i % 2 ? 12 : 0), 0.9);
      play('arp', chord[i % chord.length] + 24 + (i >= 8 ? 12 : 0), 0.5);
      if (i % 4 === 0 || i === 14) play('kick', 0, 1);
      if (i === 4 || i === 12) play('snare', 0, 1);
      if (i % 2 === 1) play('hat', 0, 0.3);
    },
  },
};

let gain = null;
let track = null; // the track that should be playing
let step = 0;
let nextTime = 0;
let timer = null;

function voice(ctx, kind, note, steps, when, stepDur) {
  const dur = steps * stepDur;
  if (kind === 'hat' || kind === 'snare') {
    const { noiseBuffer } = audioContext();
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = kind === 'hat' ? 'highpass' : 'bandpass';
    filter.frequency.value = kind === 'hat' ? 6000 : 1800;
    const g = ctx.createGain();
    g.gain.value = 0; // a gain starts at 1, which let a full-volume click through at the note's start
    g.gain.setValueAtTime(kind === 'hat' ? 0.05 : 0.08, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + (kind === 'hat' ? 0.04 : 0.12));
    src.connect(filter).connect(g).connect(gain);
    src.start(when);
    src.stop(when + 0.15);
    return;
  }
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  g.gain.value = 0;
  const settings = {
    pad: { type: 'triangle', vol: 0.035, attack: 0.3 },
    arp: { type: 'square', vol: 0.025, attack: 0.005 },
    pluck: { type: 'triangle', vol: 0.05, attack: 0.003 },
    bell: { type: 'sine', vol: 0.04, attack: 0.003 },
    bass: { type: 'triangle', vol: 0.09, attack: 0.01 },
    kick: { type: 'sine', vol: 0.18, attack: 0.002 },
  }[kind];
  osc.type = settings.type;
  if (kind === 'kick') {
    osc.frequency.setValueAtTime(130, when);
    osc.frequency.exponentialRampToValueAtTime(40, when + 0.15);
  } else {
    osc.frequency.setValueAtTime(midi(note), when);
  }
  const length = kind === 'kick' ? 0.18 : dur;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(settings.vol, when + settings.attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + length);
  osc.connect(g).connect(gain);
  osc.start(when);
  osc.stop(when + length + 0.05);
}

function schedule() {
  const { ctx } = audioContext();
  if (!ctx || ctx.state !== 'running' || !track || !getSettings().music) return;
  if (!gain) {
    gain = ctx.createGain();
    gain.gain.value = MUSIC_VOLUME;
    gain.connect(ctx.destination);
  }
  const t = TRACKS[track] ?? TRACKS['biome:flats']; // the training and any unknown biome
  const stepDur = 60 / t.bpm / 4; // sixteenth notes
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + LOOKAHEAD_S) {
    const chord = t.chords[Math.floor(step / 16) % t.chords.length];
    t.step((kind, note, steps) => voice(ctx, kind, note, steps, nextTime, stepDur), chord, step % 16);
    step = (step + 1) % (16 * t.chords.length);
    nextTime += stepDur;
  }
}

// Choose what should play ('ship', 'biome:<biome>', 'boss', 'bossRage' or null). Starts once audio is unlocked.
export function setMusic(name) {
  if (name === track) return;
  track = name;
  step = 0;
  nextTime = 0;
  if (!timer) timer = setInterval(schedule, TICK_MS);
}

onSettingsChange((s) => {
  if (gain) gain.gain.value = s.music ? MUSIC_VOLUME : 0;
});
