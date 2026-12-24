export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const STEPS = 16;
export const PADS = 8;

export const midiToFrequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const midiToName = (midi: number) => `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
export const isBlackKey = (midi: number) => NOTE_NAMES[midi % 12].length > 1;
/** MIDI note of the C that starts an octave (C4 = 60). */
export const octaveStart = (octave: number) => 12 * (octave + 1);

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Always-positive remainder. */
export const mod = (value: number, length: number) => ((value % length) + length) % length;

/** Seconds a 16th note lasts. */
export const stepSeconds = (bpm: number) => 60 / bpm / 4;

/** How many whole bars a take should become when the player stops after `elapsed` bars. */
export const barsForTake = (elapsed: number) => Math.max(1, Math.round(elapsed));
