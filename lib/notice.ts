import { createStore } from './create-store';

interface Notice {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

const store = createStore<{ notice: Notice | null }>({ notice: null });
let timer: ReturnType<typeof setTimeout> | undefined;
let id = 0;

export const useNotice = () => store.useSelect((s) => s.notice);

export function dismissNotice() {
  clearTimeout(timer);
  store.set({ notice: null });
}

/** A short message at the bottom of the screen, optionally with a way back. */
export function notify(text: string, action?: Notice['action']) {
  clearTimeout(timer);
  store.set({ notice: { id: ++id, text, action } });
  timer = setTimeout(dismissNotice, action ? 7000 : 3500);
}
