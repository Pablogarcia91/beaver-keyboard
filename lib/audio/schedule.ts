import type { Loop, Playable } from '@/lib/types';
import { mod, STEPS } from '@/lib/music';
import { DRUM_KITS } from './constants';
import type { Engine } from './engine';

/** What the screen should show, and when it will be heard. */
export type VisualEvent =
  | { type: 'step'; at: number; step: number }
  | { type: 'hit'; at: number; slot: number }
  | { type: 'on' | 'off'; at: number; midi: number };

export const instrumentAt = (kitId: string, slot: number) =>
  (DRUM_KITS.find((k) => k.id === kitId) ?? DRUM_KITS[0]).instruments[slot].id;

/** Off-beat 16ths slide late; at 1 they sit halfway to the next step. */
const swingOffset = (step: number, swing: number) => (step % 2 ? swing * 0.5 : 0);

/**
 * Queue every sound that starts on one 16th step. Used by the live clock and by
 * the offline WAV render, so both always sound the same.
 */
export function scheduleStep(
  engine: Engine,
  song: Playable,
  step: number,
  time: number,
  stepDuration: number
): VisualEvent[] {
  const events: VisualEvent[] = [{ type: 'step', at: time, step }];
  const swung = time + swingOffset(step, song.swing) * stepDuration;

  const hit = (kitId: string, slot: number, at: number, velocity: number) => {
    engine.drums.play(instrumentAt(kitId, slot), kitId, velocity, at);
    events.push({ type: 'hit', at, slot });
  };
  const note = (
    midi: number,
    at: number,
    steps: number,
    sound: Pick<Loop, 'wave' | 'envelope'>,
    velocity: number
  ) => {
    // End just before the next step so a repeated note is struck again.
    const end = at + Math.max(0.2, steps - 0.08) * stepDuration;
    engine.playSequenced(midi, sound.wave, sound.envelope, { at, end, velocity });
    events.push({ type: 'on', at, midi }, { type: 'off', at: end, midi });
  };

  if (song.drumsOn) {
    song.drums.forEach((row, slot) => {
      if (row[step % STEPS]) hit(song.kitId, slot, swung, 0.8);
    });
  }

  if (song.melodyOn) {
    const local = step % song.melody.length;
    for (const n of song.melody.notes) {
      if (n.step === local) note(n.midi, swung, n.len, song, 0.7);
    }
  }

  for (const loop of song.loops) {
    if (!loop.on || step < loop.anchor) continue;
    const local = mod(step - loop.anchor, loop.bars * STEPS);
    for (const e of loop.events) {
      if (Math.floor(e.pos) !== local) continue;
      const onGrid = e.pos === local;
      const at = onGrid ? swung : time + (e.pos - local) * stepDuration;
      if (e.kind === 'drum') hit(loop.kitId, e.value, at, e.velocity);
      else note(e.value, at, e.len, loop, e.velocity);
    }
  }

  return events;
}
