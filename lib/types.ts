export type Level = 'basic' | 'intermediate' | 'expert';
export type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle';

/** Seconds, except `sustain` which is a 0-1 level. */
export interface Envelope {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface Effects {
  /** Low-pass cutoff in Hz. */
  cutoff: number;
  /** Low-pass resonance in dB. */
  resonance: number;
  /** Wet amount, 0-1. */
  delay: number;
  /** Wet amount, 0-1. */
  reverb: number;
}

export interface MelodyNote {
  step: number;
  midi: number;
  /** Length in steps (1 = a 16th note). */
  len: number;
}

export interface Melody {
  /** Pattern length in steps: 16 or 32. */
  length: number;
  notes: MelodyNote[];
}

/** 8 pads by 16 steps. Rows are pad slots, so a pattern survives a kit change. */
export type DrumPattern = boolean[][];

export interface DrumInstrument {
  id: string;
  name: string;
}

export interface DrumKit {
  id: string;
  name: string;
  instruments: DrumInstrument[];
}

export interface DrumPreset {
  id: string;
  name: string;
  kitId: string;
  bpm: number;
  pattern: DrumPattern;
}

export interface MelodyPreset extends Melody {
  id: string;
  name: string;
  bpm: number;
  wave: Wave;
}

/** Something played by hand while recording. `pos` and `len` are in steps. */
export interface LoopEvent {
  kind: 'note' | 'drum';
  /** MIDI note, or pad slot for drums. */
  value: number;
  pos: number;
  len: number;
  velocity: number;
}

/** A recorded layer. It keeps the sound it was played with. */
export interface Loop {
  id: string;
  name: string;
  bars: number;
  events: LoopEvent[];
  wave: Wave;
  envelope: Envelope;
  kitId: string;
  on: boolean;
  /** Transport step the loop is aligned to. */
  anchor: number;
}

/** Everything the scheduler needs to know to play one step. */
export interface Playable {
  drums: DrumPattern;
  drumsOn: boolean;
  kitId: string;
  melody: Melody;
  melodyOn: boolean;
  wave: Wave;
  envelope: Envelope;
  swing: number;
  loops: Loop[];
}
