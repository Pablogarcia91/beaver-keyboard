import type { DrumPattern, Effects, Envelope, Melody, MelodyNote, Wave } from './types';
import { DRUM_KITS, MAX_BPM, MAX_OCTAVE, MIN_BPM, MIN_OCTAVE, WAVES } from './audio/constants';
import { clamp, PADS, STEPS } from './music';

/** What travels in a link: the beat, the tune and the sound. Not loops or volume. */
export interface SharedSong {
  bpm: number;
  swing: number;
  octave: number;
  kitId: string;
  wave: Wave;
  envelope: Envelope;
  effects: Effects;
  drums: DrumPattern;
  melody: Melody;
}

const VERSION = 1;
const HEADER = 14;
const DRUM_BYTES = PADS * 2;
const MAX_NOTES = 255;

/** Fit a value into one byte and back. Log for times and frequencies. */
const linear = (min: number, max: number) => ({
  pack: (v: number) => Math.round(clamp((v - min) / (max - min), 0, 1) * 255),
  unpack: (b: number) => min + (b / 255) * (max - min),
});
const log = (min: number, max: number) => ({
  pack: (v: number) => Math.round(clamp(Math.log(v / min) / Math.log(max / min), 0, 1) * 255),
  unpack: (b: number) => min * (max / min) ** (b / 255),
});

const unit = linear(0, 1);
const time = log(0.005, 3);
const cutoff = log(60, 16000);
const resonance = linear(0, 20);

export function encodeSong(song: SharedSong): string {
  const { envelope, effects, drums, melody } = song;
  const notes = melody.notes.filter((n) => n.step < melody.length).slice(0, MAX_NOTES);
  const bytes = [
    VERSION,
    clamp(Math.round(song.bpm), MIN_BPM, MAX_BPM),
    unit.pack(song.swing),
    song.octave,
    Math.max(0, DRUM_KITS.findIndex((k) => k.id === song.kitId)),
    Math.max(0, WAVES.findIndex((w) => w.id === song.wave)),
    time.pack(envelope.attack),
    time.pack(envelope.decay),
    unit.pack(envelope.sustain),
    time.pack(envelope.release),
    cutoff.pack(effects.cutoff),
    resonance.pack(effects.resonance),
    unit.pack(effects.delay),
    unit.pack(effects.reverb),
    ...drums.flatMap((row) => {
      const bits = row.reduce((sum, on, step) => sum | (on ? 1 << step : 0), 0);
      return [bits & 255, bits >> 8];
    }),
    melody.length,
    notes.length,
    ...notes.flatMap((n) => [n.step, n.midi, Math.min(n.len, melody.length)]),
  ];
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/** Links come from anywhere, so anything out of range is clamped or refused. */
export function decodeSong(code: string): SharedSong | null {
  let bytes: number[];
  try {
    const text = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    bytes = Array.from(text, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const melodyAt = HEADER + DRUM_BYTES;
  if (bytes[0] !== VERSION || bytes.length < melodyAt + 2) return null;
  const length = bytes[melodyAt] === 32 ? 32 : 16;
  const count = bytes[melodyAt + 1];
  if (bytes.length !== melodyAt + 2 + count * 3) return null;

  const notes: MelodyNote[] = [];
  for (let i = melodyAt + 2; i < bytes.length; i += 3) {
    const [step, midi, len] = bytes.slice(i, i + 3);
    if (step >= length || midi > 127) continue;
    notes.push({ step, midi, len: clamp(len, 1, length - step) });
  }

  return {
    bpm: clamp(bytes[1], MIN_BPM, MAX_BPM),
    swing: unit.unpack(bytes[2]),
    octave: clamp(bytes[3], MIN_OCTAVE, MAX_OCTAVE),
    kitId: (DRUM_KITS[bytes[4]] ?? DRUM_KITS[0]).id,
    wave: (WAVES[bytes[5]] ?? WAVES[0]).id,
    envelope: {
      attack: time.unpack(bytes[6]),
      decay: time.unpack(bytes[7]),
      sustain: unit.unpack(bytes[8]),
      release: time.unpack(bytes[9]),
    },
    effects: {
      cutoff: cutoff.unpack(bytes[10]),
      resonance: resonance.unpack(bytes[11]),
      delay: unit.unpack(bytes[12]),
      reverb: unit.unpack(bytes[13]),
    },
    drums: Array.from({ length: PADS }, (_, slot) => {
      const bits = bytes[HEADER + slot * 2] | (bytes[HEADER + slot * 2 + 1] << 8);
      return Array.from({ length: STEPS }, (_, step) => (bits & (1 << step)) !== 0);
    }),
    melody: { length, notes },
  };
}
