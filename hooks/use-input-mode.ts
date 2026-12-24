import { useEffect } from 'react';

/**
 * Notes whether the last action came from the keyboard. Shortcuts are used too
 * often to wait for an animation, so globals.css turns them off in that mode.
 */
export function useInputMode() {
  useEffect(() => {
    const { dataset } = document.documentElement;
    const keys = () => {
      dataset.input = 'keys';
    };
    const pointer = () => {
      dataset.input = 'pointer';
    };
    window.addEventListener('keydown', keys, true);
    window.addEventListener('pointerdown', pointer, true);
    return () => {
      window.removeEventListener('keydown', keys, true);
      window.removeEventListener('pointerdown', pointer, true);
    };
  }, []);
}
