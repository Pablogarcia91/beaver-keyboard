'use client';

import { useEffect, useRef } from 'react';
import { onVisual } from '@/lib/audio/transport';
import { colorOf } from '@/lib/drum-families';
import { instrumentAt } from '@/lib/audio/schedule';
import { getState, useStore } from '@/lib/store';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Quick there, softer back. Interrupts itself, so fast rolls stay readable. */
function tap(el: Element | null, transform: string, duration = 180) {
  el?.animate([{ transform: 'none' }, { transform, offset: 0.25 }, { transform: 'none' }], {
    duration,
    easing: 'ease-out',
  });
}

/**
 * The house drummer. Kicks slap its tail, snares and hats are its paws, and it
 * nods on every beat. It dozes off when nothing is playing.
 */
export function Beaver() {
  const root = useRef<SVGSVGElement>(null);
  const awake = useStore((s) => s.playing || s.active.size > 0);

  useEffect(() => {
    const part = (name: string) => root.current?.querySelector(`[data-part="${name}"]`) ?? null;
    return onVisual((event) => {
      if (reducedMotion()) return;
      if (event.type === 'step' && event.step % 4 === 0) tap(part('head'), 'translateY(3px)', 260);
      if (event.type !== 'hit') return;
      const color = colorOf(instrumentAt(getState().kitId, event.slot));
      if (color === 'orange') tap(part('tail'), 'rotate(-26deg)', 240);
      if (color === 'white') tap(part('left'), 'translateY(-9px) rotate(14deg)');
      if (color === 'blue') tap(part('right'), 'translateY(-7px) rotate(-14deg)', 130);
      if (color === 'green') {
        tap(part('left'), 'translateY(-6px)');
        tap(part('right'), 'translateY(-6px)');
      }
    });
  }, []);

  return (
    <svg ref={root} viewBox="0 0 132 124" className="beaver" data-awake={awake || undefined} aria-hidden="true">
      <g data-part="tail" style={{ transformOrigin: '84px 112px' }}>
        <g transform="rotate(52 84 112)">
          <rect x="72" y="62" width="25" height="50" rx="12.5" fill="#a8431c" />
          <path d="M75 76l19 12M73 88l22 13M94 76 75 88M96 88 73 101" stroke="#d9622f" strokeWidth="1.6" />
        </g>
      </g>
      <ellipse cx="60" cy="96" rx="31" ry="25" fill="#e2622f" />
      <ellipse cx="60" cy="101" rx="19" ry="18" fill="#ffb48f" />
      <ellipse cx="44" cy="118" rx="12" ry="5.5" fill="#a8431c" />
      <ellipse cx="76" cy="118" rx="12" ry="5.5" fill="#a8431c" />
      <g data-part="head" className="beaver-head">
        <circle cx="39" cy="30" r="7.5" fill="#a8431c" />
        <circle cx="81" cy="30" r="7.5" fill="#a8431c" />
        <rect x="29" y="24" width="62" height="54" rx="27" fill="#ff7a45" />
        <ellipse cx="60" cy="63" rx="17" ry="11.5" fill="#ffd2bb" />
        <rect x="53.5" y="69" width="6" height="11" rx="1.6" fill="#f2f2ee" />
        <rect x="60.5" y="69" width="6" height="11" rx="1.6" fill="#f2f2ee" />
        <ellipse cx="60" cy="56" rx="7" ry="4.6" fill="#1a1210" />
        <g className="beaver-open">
          <circle cx="47" cy="46" r="3.6" fill="#1a1210" />
          <circle cx="73" cy="46" r="3.6" fill="#1a1210" />
          <circle cx="48.2" cy="44.8" r="1.1" fill="#f2f2ee" />
          <circle cx="74.2" cy="44.8" r="1.1" fill="#f2f2ee" />
        </g>
        <path
          className="beaver-shut"
          d="M43 46.5q4 3 8 0M69 46.5q4 3 8 0"
          fill="none"
          stroke="#1a1210"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path d="M30 48C30 12 90 12 90 48" fill="none" stroke="#5b9bff" strokeWidth="5" />
        <rect x="23" y="41" width="12" height="21" rx="5.5" fill="#5b9bff" />
        <rect x="85" y="41" width="12" height="21" rx="5.5" fill="#5b9bff" />
      </g>
      <g data-part="left" style={{ transformOrigin: '36px 86px' }}>
        <ellipse cx="36" cy="93" rx="7" ry="11" fill="#ff7a45" transform="rotate(18 36 93)" />
      </g>
      <g data-part="right" style={{ transformOrigin: '84px 86px' }}>
        <ellipse cx="84" cy="93" rx="7" ry="11" fill="#ff7a45" transform="rotate(-18 84 93)" />
      </g>
      <g className="beaver-shut" fill="none" stroke="#5b9bff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M101 28h8l-8 9h8" />
        <path d="M115 12h11l-11 12h11" />
      </g>
    </svg>
  );
}
