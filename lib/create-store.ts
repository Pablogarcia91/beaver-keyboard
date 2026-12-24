import { useSyncExternalStore } from 'react';

/**
 * A tiny external store. Audio callbacks can read and write it outside React,
 * and components re-render only when the slice they select changes.
 *
 * `server` is what the prerendered HTML shows; `client` is the restored state.
 */
export function createStore<S extends object>(server: S, client: () => S = () => server) {
  let state = typeof window === 'undefined' ? server : client();
  const listeners = new Set<() => void>();

  const get = () => state;
  const set = (patch: Partial<S>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  /** The selector must return a stable reference (no new objects). */
  const useSelect = <T>(select: (state: S) => T): T =>
    useSyncExternalStore(
      subscribe,
      () => select(state),
      () => select(server)
    );

  return { get, set, subscribe, useSelect };
}
