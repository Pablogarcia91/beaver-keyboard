import { useEffect, useState } from 'react';

interface Shown<T> {
  item: T;
  leaving: boolean;
}

/** Keeps removed items on screen for `ms`, flagged, so they can animate out. */
export function useLingering<T extends { id: string | number }>(items: readonly T[], ms: number) {
  const [state, setState] = useState(() => ({
    items,
    shown: items.map((item): Shown<T> => ({ item, leaving: false })),
  }));

  let { shown } = state;
  if (state.items !== items) {
    const ids = new Set(items.map((i) => i.id));
    shown = items.map((item) => ({ item, leaving: false }));
    state.shown.forEach((old, index) => {
      if (!ids.has(old.item.id)) shown.splice(index, 0, { item: old.item, leaving: true });
    });
    setState({ items, shown });
  }

  useEffect(() => {
    if (!shown.some((s) => s.leaving)) return;
    const timer = setTimeout(
      () => setState((s) => ({ ...s, shown: s.shown.filter((x) => !x.leaving) })),
      ms
    );
    return () => clearTimeout(timer);
  }, [shown, ms]);

  return shown;
}
