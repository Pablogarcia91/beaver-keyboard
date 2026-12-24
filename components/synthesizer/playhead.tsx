'use client';

import { useEffect, useRef } from 'react';
import { onVisual } from '@/lib/audio/transport';

/** The moving column. Written straight to the DOM: it changes up to 16 times a second. */
export function Playhead({ steps }: { steps: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      onVisual((event) => {
        const el = ref.current;
        if (!el) return;
        if (event.type === 'step') {
          el.dataset.on = '';
          el.style.transform = `translateX(${(event.step % steps) * 100}%)`;
        } else if (event.type === 'stop') {
          delete el.dataset.on;
        }
      }),
    [steps]
  );

  return (
    <div className="playhead-track" aria-hidden="true">
      <div ref={ref} className="playhead" style={{ '--count': steps } as React.CSSProperties} />
    </div>
  );
}
