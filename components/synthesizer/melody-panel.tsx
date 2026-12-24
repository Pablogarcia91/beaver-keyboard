'use client';

import { clearMelody, loadMelody, setMelodyLength } from '@/lib/actions';
import { MELODY_PRESETS } from '@/lib/audio/constants';
import { setState, useStore } from '@/lib/store';
import type { MelodyNote } from '@/lib/types';
import { PianoRoll } from './piano-roll';
import { Segmented } from './segmented';

const sameNotes = (a: MelodyNote[], b: MelodyNote[]) =>
  a === b ||
  (a.length === b.length &&
    a.every((n, i) => n.step === b[i].step && n.midi === b[i].midi && n.len === b[i].len));

const LENGTHS = [
  { id: '16', label: '1 bar' },
  { id: '32', label: '2 bars' },
] as const;

export function MelodyPanel() {
  const on = useStore((s) => s.melodyOn);
  const melody = useStore((s) => s.melody);
  const tune = MELODY_PRESETS.find((p) => p.length === melody.length && sameNotes(melody.notes, p.notes));

  return (
    <>
      <div className="panel-head">
        <select
          className="picker"
          aria-label="Melody"
          value={tune?.id ?? ''}
          onChange={(e) => loadMelody(e.target.value)}
        >
          <option value="" disabled>
            {melody.notes.length ? 'Your melody' : 'Pick a melody'}
          </option>
          {MELODY_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
            </option>
          ))}
        </select>
        <Segmented
          label="Melody length"
          value={melody.length === 32 ? '32' : '16'}
          options={LENGTHS}
          onChange={(length) => setMelodyLength(Number(length))}
        />
        <p className="panel-note roll-hint">{melody.notes.length ? '' : 'Tap the grid to add notes.'}</p>
        <span className="spacer" />
        <button type="button" className="text-button" onClick={clearMelody}>
          Clear
        </button>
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
