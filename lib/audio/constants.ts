import type { DrumKit, DrumPattern, DrumPreset, Effects, Envelope, MelodyPreset, Wave } from '@/lib/types';
import { PADS, STEPS } from '@/lib/music';

/** Physical key -> semitones above the current octave's C. Two rows, like a piano. */
export const NOTE_KEYS: Record<string, number> = {
  KeyZ: 0, KeyS: 1, KeyX: 2, KeyD: 3, KeyC: 4, KeyV: 5, KeyG: 6, KeyB: 7, KeyH: 8, KeyN: 9, KeyJ: 10, KeyM: 11,
  KeyQ: 12, KeyW: 14, KeyE: 16, KeyR: 17, KeyT: 19, KeyY: 21, KeyU: 23, KeyI: 24,
};

/** Semitones above C -> letter printed on the key. */
export const KEY_LABELS: Record<number, string> = Object.fromEntries(
  Object.entries(NOTE_KEYS).map(([code, semitone]) => [semitone, code.slice(3)])
);

export const WAVES: { id: Wave; label: string; name: string }[] = [
  { id: 'sine', label: 'sin', name: 'Sine' },
  { id: 'square', label: 'sqr', name: 'Square' },
  { id: 'sawtooth', label: 'saw', name: 'Sawtooth' },
  { id: 'triangle', label: 'tri', name: 'Triangle' },
];

export const MIN_OCTAVE = 1;
export const MAX_OCTAVE = 6;
export const MIN_BPM = 40;
export const MAX_BPM = 240;
export const MAX_LOOPS = 6;

export const DEFAULT_ENVELOPE: Envelope = { attack: 0.01, decay: 0.3, sustain: 0.7, release: 0.3 };
export const DEFAULT_EFFECTS: Effects = { cutoff: 8000, resonance: 1, delay: 0, reverb: 0.15 };

export const DRUM_KITS: DrumKit[] = [
  {
    id: '808',
    name: '808',
    instruments: [
      { id: 'kick', name: 'Kick' },
      { id: 'snare', name: 'Snare' },
      { id: 'hihat-closed', name: 'Hat' },
      { id: 'hihat-open', name: 'Open hat' },
      { id: 'clap', name: 'Clap' },
      { id: 'tom-low', name: 'Low tom' },
      { id: 'tom-mid', name: 'Mid tom' },
      { id: 'tom-high', name: 'High tom' },
    ],
  },
  {
    id: 'acoustic',
    name: 'Acoustic',
    instruments: [
      { id: 'kick', name: 'Kick' },
      { id: 'snare', name: 'Snare' },
      { id: 'hihat-closed', name: 'Hat' },
      { id: 'hihat-open', name: 'Open hat' },
      { id: 'clap', name: 'Clap' },
      { id: 'ride', name: 'Ride' },
      { id: 'crash', name: 'Crash' },
      { id: 'rim', name: 'Rim' },
    ],
  },
  {
    id: 'electronic',
    name: 'Electronic',
    instruments: [
      { id: 'kick', name: 'Kick' },
      { id: 'snare', name: 'Snare' },
      { id: 'hihat-closed', name: 'Hat' },
      { id: 'hihat-open', name: 'Open hat' },
      { id: 'clap', name: 'Clap' },
      { id: 'perc-1', name: 'Perc 1' },
      { id: 'perc-2', name: 'Perc 2' },
      { id: 'fx', name: 'FX' },
    ],
  },
];

export const emptyDrums = (): DrumPattern =>
  Array.from({ length: PADS }, () => new Array<boolean>(STEPS).fill(false));

const steps = (...active: number[]) =>
  Array.from({ length: STEPS }, (_, i) => active.includes(i));

function buildPattern(kitId: string, rows: Record<string, boolean[]>): DrumPattern {
  const kit = DRUM_KITS.find((k) => k.id === kitId)!;
  return kit.instruments.map((inst) => rows[inst.id] ?? steps());
}

export const DRUM_PRESETS: DrumPreset[] = [
  {
    id: 'basic-rock',
    name: 'Rock',
    kitId: 'acoustic',
    bpm: 120,
    pattern: buildPattern('acoustic', {
      'kick':         steps(0, 8),
      'snare':        steps(4, 12),
      'hihat-closed': steps(0, 2, 4, 6, 8, 10, 12, 14),
    }),
  },
  {
    id: 'hip-hop',
    name: 'Hip Hop',
    kitId: '808',
    bpm: 90,
    pattern: buildPattern('808', {
      'kick':         steps(0, 3, 7, 10),
      'snare':        steps(4, 12),
      'hihat-closed': steps(0, 2, 4, 6, 8, 10, 12, 14),
      'hihat-open':   steps(5, 13),
    }),
  },
  {
    id: 'house',
    name: 'House',
    kitId: 'electronic',
    bpm: 128,
    pattern: buildPattern('electronic', {
      'kick':         steps(0, 4, 8, 12),
      'clap':         steps(4, 12),
      'hihat-closed': steps(2, 6, 10, 14),
      'hihat-open':   steps(3, 11),
      'perc-1':       steps(0, 7, 14),
    }),
  },
  {
    id: 'reggaeton',
    name: 'Reggaeton',
    kitId: '808',
    bpm: 95,
    pattern: buildPattern('808', {
      'kick':         steps(0, 3, 4, 7, 8, 11, 12, 15),
      'snare':        steps(3, 7, 11, 15),
      'hihat-closed': steps(0, 2, 4, 6, 8, 10, 12, 14),
      'clap':         steps(4, 12),
    }),
  },
  {
    id: 'bossa-nova',
    name: 'Bossa Nova',
    kitId: 'acoustic',
    bpm: 140,
    pattern: buildPattern('acoustic', {
      'kick':         steps(0, 3, 6, 10),
      'rim':          steps(2, 5, 8, 11, 14),
      'hihat-closed': steps(0, 2, 4, 6, 8, 10, 12, 14),
      'snare':        steps(12),
    }),
  },
  {
    id: 'trap',
    name: 'Trap',
    kitId: '808',
    bpm: 140,
    pattern: buildPattern('808', {
      'kick':         steps(0, 7, 8),
      'snare':        steps(4, 12),
      'hihat-closed': steps(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      'hihat-open':   steps(6, 14),
      'clap':         steps(4, 12),
    }),
  },
  {
    id: 'funk',
    name: 'Funk',
    kitId: 'acoustic',
    bpm: 100,
    pattern: buildPattern('acoustic', {
      'kick':         steps(0, 3, 6, 10, 14),
      'snare':        steps(4, 12),
      'hihat-closed': steps(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15),
      'hihat-open':   steps(7, 15),
      'ride':         steps(0, 4, 8, 12),
    }),
  },
  {
    id: 'disco',
    name: 'Disco',
    kitId: 'electronic',
    bpm: 120,
    pattern: buildPattern('electronic', {
      'kick':         steps(0, 4, 8, 12),
      'snare':        steps(4, 12),
      'hihat-closed': steps(0, 2, 4, 6, 8, 10, 12, 14),
      'hihat-open':   steps(1, 3, 5, 7, 9, 11, 13, 15),
      'clap':         steps(4, 12),
    }),
  },
];

export const MELODY_PRESETS: MelodyPreset[] = [
  {
    id: 'twinkle',
    name: 'Twinkle',
    bpm: 120,
    wave: 'sine',
    length: 32,
    notes: [
      { step: 0, midi: 60, len: 2 },
      { step: 2, midi: 60, len: 2 },
      { step: 4, midi: 67, len: 2 },
      { step: 6, midi: 67, len: 2 },
      { step: 8, midi: 69, len: 2 },
      { step: 10, midi: 69, len: 2 },
      { step: 12, midi: 67, len: 4 },
      { step: 16, midi: 65, len: 2 },
      { step: 18, midi: 65, len: 2 },
      { step: 20, midi: 64, len: 2 },
      { step: 22, midi: 64, len: 2 },
      { step: 24, midi: 62, len: 2 },
      { step: 26, midi: 62, len: 2 },
      { step: 28, midi: 60, len: 4 },
    ],
  },
  {
    id: 'synth-arp',
    name: 'Synth Arp',
    bpm: 130,
    wave: 'sawtooth',
    length: 16,
    notes: [
      { step: 0, midi: 60, len: 1 },
      { step: 1, midi: 64, len: 1 },
      { step: 2, midi: 67, len: 1 },
      { step: 3, midi: 72, len: 1 },
      { step: 4, midi: 67, len: 1 },
      { step: 5, midi: 64, len: 1 },
      { step: 6, midi: 60, len: 1 },
      { step: 7, midi: 55, len: 1 },
      { step: 8, midi: 57, len: 1 },
      { step: 9, midi: 60, len: 1 },
      { step: 10, midi: 64, len: 1 },
      { step: 11, midi: 69, len: 1 },
      { step: 12, midi: 64, len: 1 },
      { step: 13, midi: 60, len: 1 },
      { step: 14, midi: 57, len: 1 },
      { step: 15, midi: 52, len: 1 },
    ],
  },
  {
    id: 'bass-line',
    name: 'Bass Line',
    bpm: 110,
    wave: 'square',
    length: 16,
    notes: [
      { step: 0, midi: 48, len: 2 },
      { step: 2, midi: 48, len: 1 },
      { step: 4, midi: 52, len: 2 },
      { step: 6, midi: 55, len: 1 },
      { step: 8, midi: 57, len: 2 },
      { step: 10, midi: 57, len: 1 },
      { step: 12, midi: 55, len: 2 },
      { step: 14, midi: 53, len: 2 },
    ],
  },
  {
    id: 'minor-melody',
    name: 'Minor',
    bpm: 100,
    wave: 'triangle',
    length: 32,
    notes: [
      { step: 0, midi: 69, len: 2 },
      { step: 2, midi: 71, len: 2 },
      { step: 4, midi: 72, len: 4 },
      { step: 8, midi: 71, len: 2 },
      { step: 10, midi: 69, len: 2 },
      { step: 12, midi: 67, len: 4 },
      { step: 16, midi: 65, len: 2 },
      { step: 18, midi: 64, len: 2 },
      { step: 20, midi: 62, len: 4 },
      { step: 24, midi: 64, len: 2 },
      { step: 26, midi: 65, len: 2 },
      { step: 28, midi: 64, len: 4 },
    ],
  },
  {
    id: 'techno-seq',
    name: 'Techno',
    bpm: 135,
    wave: 'sawtooth',
    length: 16,
    notes: [
      { step: 0, midi: 48, len: 1 },
      { step: 2, midi: 48, len: 1 },
      { step: 3, midi: 51, len: 1 },
      { step: 4, midi: 48, len: 1 },
      { step: 6, midi: 48, len: 1 },
      { step: 7, midi: 46, len: 1 },
      { step: 8, midi: 48, len: 1 },
      { step: 10, midi: 48, len: 1 },
      { step: 11, midi: 51, len: 1 },
      { step: 12, midi: 53, len: 1 },
      { step: 13, midi: 51, len: 1 },
      { step: 14, midi: 48, len: 1 },
      { step: 15, midi: 46, len: 1 },
    ],
  },
  {
    id: 'happy-scale',
    name: 'Major Scale',
    bpm: 120,
    wave: 'sine',
    length: 16,
    notes: [
      { step: 0, midi: 60, len: 2 },
      { step: 2, midi: 62, len: 2 },
      { step: 4, midi: 64, len: 2 },
      { step: 6, midi: 65, len: 2 },
      { step: 8, midi: 67, len: 2 },
      { step: 10, midi: 69, len: 2 },
      { step: 12, midi: 71, len: 2 },
      { step: 14, midi: 72, len: 2 },
    ],
  },
];
