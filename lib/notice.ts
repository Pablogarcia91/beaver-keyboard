import { createStore } from './create-store';

interface Notice {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

const none: Notice[] = [];
const store = createStore<{ notices: Notice[] }>({ notices: none });
let timer: ReturnType<typeof setTimeout> | undefined;
let id = 0;

/** At most one, as a list so it can animate out. */
export const useNotices = () => store.useSelect((s) => s.notices);

export function dismissNotice() {
  clearTimeout(timer);
  store.set({ notices: none });
}

/** A short message at the bottom of the screen, optionally with a way back. */
export function notify(text: string, action?: Notice['action']) {
  clearTimeout(timer);
  store.set({ notices: [{ id: ++id, text, action }] });
  timer = setTimeout(dismissNotice, action ? 7000 : 3500);
}
