import { createStore } from './create-store';

export type View = 'wave' | 'tone' | 'shape' | 'beat';

const store = createStore<{ view: View; spectrum: boolean }>({ view: 'wave', spectrum: false });
let timer: ReturnType<typeof setTimeout> | undefined;

export const useScreen = store.useSelect;
export const getScreen = store.get;
export const subscribeScreen = store.subscribe;

/** Show what is being adjusted, then drift back to the sound itself. */
export function showOnScreen(view: Exclude<View, 'wave'>) {
  if (store.get().view !== view) store.set({ view });
  clearTimeout(timer);
  timer = setTimeout(() => store.set({ view: 'wave' }), 2500);
}

export function toggleSpectrum() {
  clearTimeout(timer);
  store.set({ view: 'wave', spectrum: !store.get().spectrum });
}
