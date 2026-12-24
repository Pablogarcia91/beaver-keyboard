import { clsx, type ClassValue } from 'clsx';

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

/** Touches stick to the element they start on; let this one slide over others. */
export function freePointer({ target, pointerId }: { target: EventTarget; pointerId: number }) {
  if (target instanceof Element && target.hasPointerCapture(pointerId)) {
    target.releasePointerCapture(pointerId);
  }
}
