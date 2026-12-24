'use client';

import { loadMelody } from '@/lib/actions';
import { MELODY_PRESETS } from '@/lib/audio/constants';
import { setState, useStore } from '@/lib/store';
import type { MelodyNote } from '@/lib/types';
import { PianoRoll } from './piano-roll';

const sameNotes = (a: MelodyNote[], b: MelodyNote[]) =>
  a === b ||
  (a.length === b.length &&
    a.every((n, i) => n.step === b[i].step && n.midi === b[i].midi && n.len === b[i].len));

export function MelodyPanel() {
  const on = useStore((s) => s.melodyOn);
  const notes = useStore((s) => s.melody.notes);

  return (
    <>
      <div className="panel-head">
        <div role="group" aria-label="Melodies" className="chips">
          {MELODY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="chip"
              aria-pressed={sameNotes(notes, preset.notes)}
              onClick={() => loadMelody(preset.id)}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <span className="spacer" />
        <button
          type="button"
          className="text-button"
          aria-pressed={!on}
          onClick={() => setState({ melodyOn: !on })}
        >
          Mute
        </button>
      </div>
      <PianoRoll />
    </>
  );
}
