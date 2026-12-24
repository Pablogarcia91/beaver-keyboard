'use client';

import { memo, useEffect, useRef } from 'react';
import { KEY_LABELS } from '@/lib/audio/constants';
import { noteOff, noteOn } from '@/lib/audio/transport';
import { isBlackKey, midiToName, octaveStart } from '@/lib/music';
import { useStore } from '@/lib/store';
import { cn, freePointer } from '@/lib/utils';

const KEYS = Array.from({ length: 25 }, (_, semitone) => semitone);
/** White keys to the left of each semitone. */
const WHITES_BEFORE = KEYS.map((s) => KEYS.filter((k) => k < s && !isBlackKey(k)).length);

const keyAt = (x: number, y: number) => {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-midi]');
  return el ? Number(el.dataset.midi) : null;
};

/**
 * One set of pointer handlers for the whole keyboard, so every finger is
 * tracked separately and can slide from key to key.
 */
export function Keyboard() {
  const octave = useStore((s) => s.octave);
  const start = octaveStart(octave);
  const pointers = useRef(new Map<number, number | null>());

  const press = (id: number, midi: number | null) => {
    if (pointers.current.get(id) === midi) return;
    pointers.current.set(id, midi);
    if (midi === null) noteOff(`pointer-${id}`);
    else noteOn(`pointer-${id}`, midi);
  };

  // A pointer can be let go anywhere, including outside the window.
  useEffect(() => {
    const active = pointers.current;
    const end = (e: PointerEvent) => {
      if (active.delete(e.pointerId)) noteOff(`pointer-${e.pointerId}`);
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, []);

  return (
    <div
      role="group"
      aria-label="Piano keyboard"
      className="keyboard"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // Touch pointers stick to their first key unless released.
        freePointer(e);
        press(e.pointerId, keyAt(e.clientX, e.clientY));
      }}
      onPointerMove={(e) => {
        if (pointers.current.has(e.pointerId)) press(e.pointerId, keyAt(e.clientX, e.clientY));
      }}
      onPointerLeave={(e) => {
        if (pointers.current.has(e.pointerId)) press(e.pointerId, null);
      }}
      onKeyDown={(e) => {
        const key = (e.target as HTMLElement).closest<HTMLElement>('[data-midi]');
        if (!key) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!e.repeat) noteOn('focus', Number(key.dataset.midi));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          const next = Number(key.dataset.midi) + (e.key === 'ArrowRight' ? 1 : -1);
          e.currentTarget.querySelector<HTMLElement>(`[data-midi="${next}"]`)?.focus();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') noteOff('focus');
      }}
      onBlur={() => noteOff('focus')}
      onContextMenu={(e) => e.preventDefault()}
    >
      {KEYS.map((semitone) => (
        <Key key={semitone} semitone={semitone} midi={start + semitone} />
      ))}
    </div>
  );
}

const Key = memo(function Key({ semitone, midi }: { semitone: number; midi: number }) {
  const active = useStore((s) => s.active.has(midi));
  const black = isBlackKey(semitone);
  return (
    <button
      type="button"
      data-midi={midi}
      data-upper={semitone > 12 || undefined}
      data-active={active || undefined}
      tabIndex={semitone === 0 ? 0 : -1}
      aria-label={midiToName(midi)}
      className={cn('key', black ? 'key-black' : 'key-white')}
      style={{ '--i': WHITES_BEFORE[semitone] } as React.CSSProperties}
    >
      <span className="key-label">{KEY_LABELS[semitone]}</span>
    </button>
  );
});
