import type { MelodyNote } from './types';
import { clamp } from './music';

export const LOWEST_NOTE = 36; // C2
export const HIGHEST_NOTE = 84; // C6

const covers = (n: MelodyNote, step: number, midi: number) =>
  n.midi === midi && step >= n.step && step < n.step + n.len;

export const noteAt = (notes: MelodyNote[], step: number, midi: number) =>
  notes.find((n) => covers(n, step, midi));

/**
 * Put a note down, trimming or removing whatever it lands on in the same row,
 * so two notes of the same pitch never overlap.
 */
export function placeNote(notes: MelodyNote[], note: MelodyNote, length: number): MelodyNote[] {
  const step = clamp(note.step, 0, length - 1);
  const placed = {
    step,
    midi: clamp(note.midi, LOWEST_NOTE, HIGHEST_NOTE),
    len: clamp(note.len, 1, length - step),
  };
  const end = placed.step + placed.len;
  const rest = notes.flatMap((n) => {
    if (n.midi !== placed.midi || n.step + n.len <= placed.step || n.step >= end) return [n];
    return n.step < placed.step ? [{ ...n, len: placed.step - n.step }] : [];
  });
  return [...rest, placed].sort((a, b) => a.step - b.step || a.midi - b.midi);
}
