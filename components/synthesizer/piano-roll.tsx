'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { setMelodyNotes } from '@/lib/actions';
import { preview } from '@/lib/audio/transport';
import { HIGHEST_NOTE, LOWEST_NOTE, noteAt, placeNote } from '@/lib/melody';
import { clamp, isBlackKey, midiToName } from '@/lib/music';
import { getState, useStore } from '@/lib/store';
import type { MelodyNote } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Playhead } from './playhead';

const PITCHES = Array.from({ length: HIGHEST_NOTE - LOWEST_NOTE + 1 }, (_, i) => HIGHEST_NOTE - i);
const ROWS = PITCHES.length;
const percent = (n: number, of: number) => `${(n / of) * 100}%`;

interface Drag {
  id: number;
  x: number;
  y: number;
  /** Where in the note it was grabbed, in steps. */
  grip: number;
  note: MelodyNote;
  /** The other notes as they were, so passing over one doesn't eat it. */
  rest: MelodyNote[];
  before: MelodyNote[];
  mode: 'move' | 'resize';
  isNew: boolean;
  moved: boolean;
  /** Touches wait to see whether they are a scroll. */
  started: boolean;
}

/**
 * Click to add a note, click it again to remove it, drag it to move it, drag
 * its right end to change its length.
 */
export function PianoRoll() {
  const melody = useStore((s) => s.melody);
  const scroller = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState({ step: 0, midi: 60 });
  const [said, setSaid] = useState('');
  const { length } = melody;
  const notes = melody.notes.filter((n) => n.step < length);

  // Open on the notes there are, or around middle C.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const show = () => {
      const top = Math.max(66, ...getState().melody.notes.map((n) => n.midi)) + 1;
      el.scrollTop = ((HIGHEST_NOTE - top) / ROWS) * el.scrollHeight;
    };
    // The panel has no height until its tab is first opened.
    const observer = new ResizeObserver(() => {
      if (!el.clientHeight) return;
      show();
      observer.disconnect();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const locate = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    const column = clamp(((e.clientX - box.left) / box.width) * length, 0, length - 0.01);
    const row = clamp(Math.floor(((e.clientY - box.top) / box.height) * ROWS), 0, ROWS - 1);
    return { column, step: Math.floor(column), midi: HIGHEST_NOTE - row, stepWidth: box.width / length };
  };

  /** Shows where a click would put a note. Moves with the mouse, so not state. */
  const hover = (e?: React.PointerEvent) => {
    const el = ghost.current;
    if (!el) return;
    const at = e?.pointerType === 'mouse' && !drag.current ? locate(e) : null;
    el.hidden = !at || noteAt(notes, at.step, at.midi) !== undefined;
    if (!at) return;
    el.style.left = percent(at.step, length);
    el.style.top = percent(HIGHEST_NOTE - at.midi, ROWS);
  };

  const begin = (d: Drag) => {
    d.started = true;
    if (!d.isNew) return;
    setMelodyNotes(placeNote(d.rest, d.note, length));
    preview(d.note.midi);
  };

  return (
    <div ref={scroller} className="roll">
      <div className="roll-names" aria-hidden="true">
        {PITCHES.filter((midi) => midi % 12 === 0).map((midi) => (
          <span key={midi} style={{ top: percent(HIGHEST_NOTE - midi, ROWS) }}>
            {midiToName(midi)}
          </span>
        ))}
      </div>
      <div
        role="application"
        aria-label="Melody editor"
        aria-describedby="roll-help"
        tabIndex={0}
        className="roll-canvas"
        style={{ '--steps': length } as React.CSSProperties}
        onPointerDown={(e) => {
          if (drag.current || e.button !== 0) return;
          const { column, step, midi, stepWidth } = locate(e);
          const all = getState().melody.notes;
          const hit = noteAt(notes, step, midi);
          const note = hit ?? { step, midi, len: 1 };
          const toEnd = (note.step + note.len - column) * stepWidth;
          drag.current = {
            id: e.pointerId,
            x: e.clientX,
            y: e.clientY,
            grip: step - note.step,
            note,
            rest: all.filter((n) => n !== hit),
            before: all,
            mode: !hit || toEnd < Math.min(8, stepWidth * 0.4) ? 'resize' : 'move',
            isNew: !hit,
            moved: false,
            started: false,
          };
          e.currentTarget.setPointerCapture(e.pointerId);
          hover();
          if (e.pointerType !== 'touch') begin(drag.current);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return hover(e);
          if (d.id !== e.pointerId) return;
          if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
          if (!d.started) begin(d);
          d.moved = true;
          const { step, midi } = locate(e);
          const next =
            d.mode === 'resize'
              ? { ...d.note, len: Math.max(1, step - d.note.step + 1) }
              : { ...d.note, midi, step: clamp(step - d.grip, 0, length - 1) };
          if (next.midi === d.note.midi && next.step === d.note.step && next.len === d.note.len) return;
          if (next.midi !== d.note.midi) preview(next.midi);
          d.note = next;
          setMelodyNotes(placeNote(d.rest, next, length));
        }}
        onPointerLeave={() => hover()}
        onPointerUp={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          drag.current = null;
          if (!d.started) begin(d);
          if (!d.isNew && !d.moved) setMelodyNotes(d.rest);
        }}
        onPointerCancel={(e) => {
          // The browser took over to scroll: put everything back.
          if (drag.current?.id === e.pointerId && drag.current.started) setMelodyNotes(drag.current.before);
          drag.current = null;
        }}
        onKeyDown={(e) => {
          const under = noteAt(notes, cursor.step, cursor.midi);
          const all = getState().melody.notes;
          const say = (text: string) => setSaid(text);
          const go = (step: number, midi: number) => {
            const next = {
              step: clamp(step, 0, length - 1),
              midi: clamp(midi, LOWEST_NOTE, HIGHEST_NOTE),
            };
            setCursor(next);
            const there = noteAt(notes, next.step, next.midi);
            say(`${midiToName(next.midi)}, step ${next.step + 1}${there ? `, note, ${there.len} long` : ''}`);
            const el = scroller.current;
            const row = el?.querySelector<HTMLElement>('.roll-cursor');
            requestAnimationFrame(() => row?.scrollIntoView({ block: 'nearest' }));
          };
          const resize = (by: number) => {
            if (!under) return;
            const len = clamp(under.len + by, 1, length - under.step);
            setMelodyNotes(placeNote(all.filter((n) => n !== under), { ...under, len }, length));
            say(`${len} long`);
          };
          const actions: Record<string, () => void> = {
            ArrowLeft: () => (e.shiftKey ? resize(-1) : go(cursor.step - 1, cursor.midi)),
            ArrowRight: () => (e.shiftKey ? resize(1) : go(cursor.step + 1, cursor.midi)),
            ArrowUp: () => go(cursor.step, cursor.midi + (e.shiftKey ? 12 : 1)),
            ArrowDown: () => go(cursor.step, cursor.midi - (e.shiftKey ? 12 : 1)),
            Enter: () => {
              if (under) {
                setMelodyNotes(all.filter((n) => n !== under));
                say('Removed');
              } else {
                setMelodyNotes(placeNote(all, { ...cursor, len: 1 }, length));
                preview(cursor.midi);
                say(`${midiToName(cursor.midi)} added`);
              }
            },
            Backspace: () => under && setMelodyNotes(all.filter((n) => n !== under)),
            Delete: () => under && setMelodyNotes(all.filter((n) => n !== under)),
          };
          if (!actions[e.key]) return;
          e.preventDefault();
          actions[e.key]();
        }}
      >
        <Rows />
        <div
          ref={ghost}
          hidden
          className="roll-ghost"
          style={{ width: percent(1, length), height: percent(1, ROWS) }}
        />
        {notes.map((note) => (
          <div
            key={`${note.step}-${note.midi}`}
            className={cn('roll-note', note.len === 1 && 'is-short')}
            style={{
              left: percent(note.step, length),
              width: percent(Math.min(note.len, length - note.step), length),
              top: percent(HIGHEST_NOTE - note.midi, ROWS),
              height: percent(1, ROWS),
            }}
          />
        ))}
        <div
          className="roll-cursor"
          style={{
            left: percent(cursor.step, length),
            width: percent(1, length),
            top: percent(HIGHEST_NOTE - cursor.midi, ROWS),
            height: percent(1, ROWS),
          }}
        />
        <Playhead steps={length} />
      </div>
      <p id="roll-help" className="sr-only">
        Arrow keys move, Enter adds or removes a note, Shift with left or right changes its length.
      </p>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/** Darker rows for the black keys, like the piano turned on its side. */
const Rows = memo(function Rows() {
  return (
    <div className="roll-rows" aria-hidden="true">
      {PITCHES.map((midi) => (
        <div key={midi} className={cn(isBlackKey(midi) && 'is-black', midi % 12 === 0 && 'is-c')} />
      ))}
    </div>
  );
});
