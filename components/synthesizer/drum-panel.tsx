'use client';

import { memo, useEffect, useRef } from 'react';
import { clearDrums, loadBeat, setDrumStep, setKit } from '@/lib/actions';
import { DRUM_KITS, DRUM_PRESETS } from '@/lib/audio/constants';
import { hitPad, onVisual } from '@/lib/audio/transport';
import { STEPS } from '@/lib/music';
import { setState, useStore } from '@/lib/store';
import { Playhead } from './playhead';
import { Segmented } from './segmented';

const KITS = DRUM_KITS.map((kit) => ({ id: kit.id, label: kit.name }));
const slots = [0, 1, 2, 3, 4, 5, 6, 7];

/** Kicks orange, snares and claps white, cymbals blue, everything else green. */
const FAMILY: Record<string, string> = {
  kick: 'orange',
  snare: 'white',
  clap: 'white',
  rim: 'white',
  'hihat-closed': 'blue',
  'hihat-open': 'blue',
  ride: 'blue',
  crash: 'blue',
};

export function DrumPanel() {
  const kitId = useStore((s) => s.kitId);
  const drums = useStore((s) => s.drums);
  const on = useStore((s) => s.drumsOn);
  const kit = DRUM_KITS.find((k) => k.id === kitId) ?? DRUM_KITS[0];

  return (
    <>
      <div className="panel-head">
        <Segmented label="Drum kit" value={kitId} options={KITS} onChange={setKit} />
        <div role="group" aria-label="Beats" className="chips">
          {DRUM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="chip"
              aria-pressed={drums === preset.pattern}
              onClick={() => loadBeat(preset.id)}
            >
              {preset.name}
            </button>
          ))}
        </div>
        <button type="button" className="text-button lvl-2" onClick={clearDrums}>
          Clear
        </button>
        <button
          type="button"
          className="text-button"
          aria-pressed={!on}
          onClick={() => setState({ drumsOn: !on })}
        >
          Mute
        </button>
      </div>

      <div className="pads lvl-1-only">
        {slots.map((slot) => (
          <Pad key={slot} slot={slot} name={kit.instruments[slot].name} family={FAMILY[kit.instruments[slot].id]} />
        ))}
      </div>

      <StepGrid names={kit.instruments.map((i) => i.name)} families={kit.instruments.map((i) => FAMILY[i.id])} />
    </>
  );
}

function Pad({ slot, name, family = 'green' }: { slot: number; name: string; family?: string }) {
  const ref = useRef<HTMLButtonElement>(null);

  // Light up whether it was hit by hand or by the sequencer.
  useEffect(
    () =>
      onVisual((event) => {
        if (event.type !== 'hit' || event.slot !== slot) return;
        const el = ref.current;
        if (!el) return;
        el.dataset.hit = '';
        setTimeout(() => delete el.dataset.hit, 70);
      }),
    [slot]
  );

  return (
    <button
      ref={ref}
      type="button"
      className="pad"
      data-color={family}
      aria-label={`${name}, pad ${slot + 1}`}
      onPointerDown={(e) => {
        if (e.button === 0) hitPad(slot);
      }}
      // Pointer hits already sounded; this is Enter or Space.
      onClick={(e) => {
        if (e.detail === 0) hitPad(slot);
      }}
    >
      <span className="pad-name">{name}</span>
      <span className="pad-key">{slot + 1}</span>
    </button>
  );
}

const cellAt = (x: number, y: number) => {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-step]');
  return el ? { slot: Number(el.dataset.slot), step: Number(el.dataset.step) } : null;
};

function StepGrid({ names, families }: { names: string[]; families: (string | undefined)[] }) {
  const drums = useStore((s) => s.drums);
  /** What a drag paints: the opposite of the first square touched. */
  const paint = useRef<boolean | null>(null);

  const paintAt = (x: number, y: number) => {
    const cell = cellAt(x, y);
    if (cell && paint.current !== null) setDrumStep(cell.slot, cell.step, paint.current);
  };

  return (
    <div
      role="grid"
      aria-label="Drum pattern, 16 steps"
      className="steps lvl-2"
      onPointerDown={(e) => {
        const cell = cellAt(e.clientX, e.clientY);
        if (!cell || e.button !== 0) return;
        (e.target as Element).releasePointerCapture?.(e.pointerId);
        paint.current = !drums[cell.slot][cell.step];
        paintAt(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) paintAt(e.clientX, e.clientY);
        else paint.current = null;
      }}
      onPointerUp={() => {
        paint.current = null;
      }}
      onKeyDown={(e) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-step]');
        if (!el) return;
        const slot = Number(el.dataset.slot);
        const step = Number(el.dataset.step);
        const to: Record<string, [number, number]> = {
          ArrowLeft: [slot, step - 1],
          ArrowRight: [slot, step + 1],
          ArrowUp: [slot - 1, step],
          ArrowDown: [slot + 1, step],
          Home: [slot, 0],
          End: [slot, STEPS - 1],
        };
        if (!to[e.key]) return;
        e.preventDefault();
        const [r, c] = to[e.key];
        e.currentTarget.querySelector<HTMLElement>(`[data-slot="${r}"][data-step="${c}"]`)?.focus();
      }}
    >
      {slots.map((slot) => (
        <StepRow key={slot} slot={slot} name={names[slot]} family={families[slot]} row={drums[slot]} />
      ))}
      <Playhead steps={STEPS} />
    </div>
  );
}

const StepRow = memo(function StepRow({
  slot,
  name,
  family = 'green',
  row,
}: {
  slot: number;
  name: string;
  family?: string;
  row: boolean[];
}) {
  return (
    <div role="row" className="step-row" data-color={family}>
      <div role="rowheader" className="step-head">
        <Pad slot={slot} name={name} family={family} />
      </div>
      {row.map((on, step) => (
        <div role="gridcell" key={step} className="step-cell">
          <button
            type="button"
            className="step"
            data-slot={slot}
            data-step={step}
            aria-pressed={on}
            aria-label={`${name}, step ${step + 1}`}
            tabIndex={slot === 0 && step === 0 ? 0 : -1}
            onClick={(e) => {
              if (e.detail === 0) setDrumStep(slot, step, !on);
            }}
          />
        </div>
      ))}
    </div>
  );
});
