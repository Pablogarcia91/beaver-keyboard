'use client';

import { useRef } from 'react';
import { clamp } from '@/lib/music';

interface KnobProps {
  label: string;
  /** Full name for screen readers, when the printed label is an abbreviation. */
  name?: string;
  value: number;
  min: number;
  max: number;
  reset: number;
  /** `log` spreads frequencies and times the way we hear them. */
  scale?: 'linear' | 'log';
  color: 'blue' | 'green' | 'white' | 'orange' | 'plain';
  format: (value: number) => string;
  onChange: (value: number) => void;
}

const SWEEP = 270;
const PIXELS_FOR_FULL_TURN = 160;

export function Knob({
  label,
  name = label,
  value,
  min,
  max,
  reset,
  scale = 'linear',
  color,
  format,
  onChange,
}: KnobProps) {
  const toTurn = (v: number) =>
    scale === 'log' ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min);
  const fromTurn = (t: number) =>
    scale === 'log' ? min * (max / min) ** t : min + t * (max - min);

  const turn = clamp(toTurn(value), 0, 1);
  const drag = useRef<{ id: number; y: number; turn: number } | null>(null);
  const set = (t: number) => onChange(fromTurn(clamp(t, 0, 1)));

  return (
    <div className="knob" data-color={color}>
      <div
        role="slider"
        tabIndex={0}
        aria-label={name}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Number(value.toPrecision(4))}
        aria-valuetext={format(value)}
        aria-orientation="vertical"
        className="knob-cap"
        style={{ '--turn': `${(turn - 0.5) * SWEEP}deg` } as React.CSSProperties}
        onPointerDown={(e) => {
          if (drag.current || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, y: e.clientY, turn };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          // Accumulate so holding Shift mid-drag slows down without a jump.
          d.turn = clamp(
            d.turn + (d.y - e.clientY) / (PIXELS_FOR_FULL_TURN * (e.shiftKey ? 5 : 1)),
            0,
            1
          );
          d.y = e.clientY;
          set(d.turn);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onDoubleClick={() => onChange(reset)}
        onKeyDown={(e) => {
          const move: Record<string, number> = {
            ArrowUp: turn + 0.02,
            ArrowRight: turn + 0.02,
            ArrowDown: turn - 0.02,
            ArrowLeft: turn - 0.02,
            PageUp: turn + 0.1,
            PageDown: turn - 0.1,
            Home: 0,
            End: 1,
          };
          if (!(e.key in move)) return;
          e.preventDefault();
          set(move[e.key]);
        }}
      >
        <span className="knob-mark" />
      </div>
      <span className="knob-label">{label}</span>
      <span className="knob-value">{format(value)}</span>
    </div>
  );
}
