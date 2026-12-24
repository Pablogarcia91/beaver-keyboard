import { useSyncExternalStore } from 'react';
import { THEME_KEY } from './boot';

type Theme = 'light' | 'dark';
const listeners = new Set<() => void>();

const current = (): Theme =>
  document.documentElement.classList.contains('dark') ? 'dark' : 'light';

function apply(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  listeners.forEach((listener) => listener());
}

export function toggleTheme() {
  const next = current() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // The choice just won't be remembered.
  }
  apply(next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Follow the system until the user picks a side.
  const system = matchMedia('(prefers-color-scheme: dark)');
  const onSystem = () => {
    if (!localStorage.getItem(THEME_KEY)) apply(system.matches ? 'dark' : 'light');
  };
  system.addEventListener('change', onSystem);
  return () => {
    listeners.delete(listener);
    system.removeEventListener('change', onSystem);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, current, (): Theme => 'light');
