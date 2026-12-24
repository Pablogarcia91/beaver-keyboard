import { useCallback, useSyncExternalStore } from 'react';

/** Phones either way up. Keep in step with the same query in globals.css. */
export const COMPACT = '(max-width: 47.9375rem), (max-height: 30rem)';

export function useMedia(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const media = matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
}
