'use client';

import { useEffect, useRef } from 'react';
import { midiToName } from '@/lib/music';
import { useStore } from '@/lib/store';
import { Playhead } from './playhead';

const LOW = 36; // C2
const HIGH = 84; // C6
const ROWS = HIGH - LOW + 1;
const ROW_HEIGHT = 16;

export function PianoRoll() {
  const melody = useStore((s) => s.melody);
  const scroller = useRef<HTMLDivElement>(null);

  // Bring a newly loaded tune into view.
  const top = Math.max(60, ...melody.notes.map((n) => n.midi));
  useEffect(() => {
    scroller.current?.scrollTo({ top: (HIGH - top - 1) * ROW_HEIGHT });
  }, [top]);

  return (
    <div ref={scroller} className="roll">
      <div className="roll-canvas" style={{ height: ROWS * ROW_HEIGHT }}>
        {melody.notes.map((note) => (
          <div
            key={`${note.step}-${note.midi}`}
            className="roll-note"
            title={midiToName(note.midi)}
            style={{
              left: `${(note.step / melody.length) * 100}%`,
              width: `${(note.len / melody.length) * 100}%`,
              top: (HIGH - note.midi) * ROW_HEIGHT,
              height: ROW_HEIGHT,
            }}
          />
        ))}
        <Playhead steps={melody.length} />
      </div>
    </div>
  );
}
