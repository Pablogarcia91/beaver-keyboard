'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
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
  const root = useRef<HTMLDivElement>(null);

  // The marker glides when someone changes the choice. Before any input, a change
  // is only the saved state arriving on load, so it goes straight there...
  useLayoutEffect(() => {
    const touched = 'input' in document.documentElement.dataset;
    if (root.current) placeMarker(root.current, touched && 'ready' in root.current.dataset);
  }, [value]);

  // ...and jumps when the row itself changes size or first becomes visible.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let width = el.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      placeMarker(el, false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={root}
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
      <span className="segment-marker" aria-hidden="true" />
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

function placeMarker(root: HTMLElement, glide: boolean) {
  const marker = root.querySelector<HTMLElement>('.segment-marker');
  const chosen = root.querySelector<HTMLElement>('[aria-checked="true"], [aria-selected="true"]');
  if (!marker || !chosen?.offsetWidth) return;
  if (!glide) marker.style.transition = 'none';
  marker.style.width = `${chosen.offsetWidth}px`;
  marker.style.transform = `translateX(${chosen.offsetLeft}px)`;
  if (!glide) {
    void marker.offsetWidth; // apply before transitions come back
    marker.style.transition = '';
  }
  root.dataset.ready = '';
}
