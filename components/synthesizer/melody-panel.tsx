'use client';

import { loadMelody } from '@/lib/actions';
import { MELODY_PRESETS } from '@/lib/audio/constants';
import { setState, useStore } from '@/lib/store';
import { PianoRoll } from './piano-roll';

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
              aria-pressed={notes === preset.notes}
              onClick={() => loadMelody(preset.id)}
            >
              {preset.name}
            </button>
          ))}
        </div>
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
