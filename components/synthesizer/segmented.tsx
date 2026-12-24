'use client';

import { cn } from '@/lib/utils';

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { id: T; label: string; name?: string; className?: string }[];
  onChange: (value: T) => void;
  /** `tabs` when it switches between panels, `radio` when it sets a value. */
  kind?: 'radio' | 'tabs';
  className?: string;
}

/** A row of mutually exclusive options. Arrow keys move the choice. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  kind = 'radio',
  className,
}: SegmentedProps<T>) {
  const tabs = kind === 'tabs';
  return (
    <div
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={label}
      className={cn('segmented', className)}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')].filter(
          (b) => b.offsetParent
        );
        const from = buttons.findIndex((b) => b.dataset.id === value);
        const next = buttons[(from + by + buttons.length) % buttons.length];
        next.focus();
        onChange(next.dataset.id as T);
      }}
    >
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            data-id={option.id}
            role={tabs ? 'tab' : 'radio'}
            aria-label={option.name}
            {...(tabs
              ? { 'aria-selected': selected, id: `tab-${option.id}`, 'aria-controls': `panel-${option.id}` }
              : { 'aria-checked': selected })}
            tabIndex={selected ? 0 : -1}
            className={cn('segment', option.className)}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
