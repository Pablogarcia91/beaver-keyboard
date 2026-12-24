'use client';

import { useEffect, useEffectEvent } from 'react';
import { nextWave, setVolume, shiftOctave } from '@/lib/actions';
import { NOTE_KEYS } from '@/lib/audio/constants';
import { hitPad, noteOff, noteOn, releaseAll, togglePlay, toggleRecording } from '@/lib/audio/transport';
import { octaveStart } from '@/lib/music';
import { getState } from '@/lib/store';

/** Controls that use these keys themselves when focused. */
const OWNS_KEYS = 'input, textarea, select, [role="slider"], [role="application"], [role="radio"], [role="tab"]';

const matches = (target: EventTarget | null, selector: string) =>
  target instanceof Element && target.closest(selector) !== null;

/** The computer keyboard as an instrument. Browser shortcuts and Tab are left alone. */
export function useKeyboardInput(onHelp: () => void) {
  const help = useEffectEvent(onHelp);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // macOS never sends keyup for a key held together with Cmd.
      if (e.metaKey || e.ctrlKey) return releaseAll();
      if (e.altKey || e.defaultPrevented) return;
      if (e.key === '?') {
        e.preventDefault();
        return help();
      }
      if (document.querySelector('dialog[open]') || matches(e.target, 'input, textarea')) return;

      const semitone = NOTE_KEYS[e.code];
      if (semitone !== undefined) {
        e.preventDefault();
        if (!e.repeat) noteOn(e.code, octaveStart(getState().octave) + semitone);
        return;
      }
      const digit = /^Digit([1-8])$/.exec(e.code);
      if (digit) {
        e.preventDefault();
        if (!e.repeat) hitPad(Number(digit[1]) - 1);
        return;
      }
      if (e.code === 'Space') {
        // Keep Space for the focused control when someone is navigating by keyboard.
        if (matches(e.target, 'button:focus-visible, a:focus-visible, [role="application"]')) return;
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        if (!e.repeat) togglePlay();
        return;
      }
      if (e.code === 'KeyO' && !e.repeat) return nextWave();
      if (e.code === 'KeyL' && !e.repeat && getState().level === 'expert') return toggleRecording();

      if (matches(e.target, OWNS_KEYS)) return;
      const arrows: Record<string, () => void> = {
        ArrowLeft: () => shiftOctave(-1),
        ArrowRight: () => shiftOctave(1),
        ArrowUp: () => setVolume(getState().volume + 0.05),
        ArrowDown: () => setVolume(getState().volume - 0.05),
      };
      if (arrows[e.key]) {
        e.preventDefault();
        arrows[e.key]();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => noteOff(e.code);
    const onHide = () => {
      if (document.hidden) releaseAll();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
}
