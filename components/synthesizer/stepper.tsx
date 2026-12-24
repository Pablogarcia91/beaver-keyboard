'use client';

import { useRef, useState } from 'react';
import { MinusIcon, PlusIcon } from './icons';

interface StepperProps {
  label: string;
  value: number;
  less: string;
  more: string;
  onStep: (by: 1 | -1) => void;
  atMin?: boolean;
  atMax?: boolean;
  disabled?: boolean;
}

/** Minus, value, plus. */
export function Stepper({ label, value, less, more, onStep, atMin, atMax, disabled }: StepperProps) {
  // Which way the number should roll. Adjusted while rendering, not after.
  const [last, setLast] = useState({ value, up: true });
  if (last.value !== value) setLast({ value, up: value > last.value });

  return (
    <div role="group" aria-label={label} className="stepper">
      <HoldButton label={less} disabled={disabled || atMin} onStep={() => onStep(-1)}>
        <MinusIcon />
      </HoldButton>
      <span className="stepper-value">
        <span key={value} className="stepper-number" data-up={last.up}>
          {value}
        </span>
        <span className="stepper-label">{label}</span>
      </span>
      <HoldButton label={more} disabled={disabled || atMax} onStep={() => onStep(1)}>
        <PlusIcon />
      </HoldButton>
    </div>
  );
}

/** Steps once per click, and keeps going while held. */
function HoldButton({
  label,
  disabled,
  onStep,
  children,
}: {
  label: string;
  disabled?: boolean;
  onStep: () => void;
  children: React.ReactNode;
}) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const repeated = useRef(false);
  const release = () => clearTimeout(timer.current);

  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      disabled={disabled}
      onPointerDown={() => {
        repeated.current = false;
        const repeat = () => {
          repeated.current = true;
          onStep();
          timer.current = setTimeout(repeat, 80);
        };
        timer.current = setTimeout(repeat, 400);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onClick={() => {
        if (!repeated.current) onStep();
        repeated.current = false;
      }}
    >
      {children}
    </button>
  );
}
