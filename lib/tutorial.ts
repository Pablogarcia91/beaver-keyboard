import { createStore } from './create-store';
import type { Level } from './types';

export type TutorialEvent =
  | 'note-played' | 'drum-hit' | 'beat-played' | 'help-toggle' | 'octave-shift' | 'filter-change'
  | 'drum-step-toggled' | 'recording-start' | 'melody-loaded' | 'oscillator-cycle';

export interface TutorialStep {
  title: string;
  /** Instructions for a computer keyboard, and for a touch screen. */
  keys: string;
  touch: string;
  event: TutorialEvent;
  times?: number;
  level: Level;
}

const STEPS: TutorialStep[] = [
  {
    title: 'Play your first note',
    keys: 'Press Z on your keyboard, or click a piano key.',
    touch: 'Tap any piano key.',
    event: 'note-played',
    level: 'basic',
  },
  {
    title: 'Play a melody',
    keys: 'Try Z X C V B N M. The row above, S D G H J, has the black keys.',
    touch: 'Tap a few more, or slide your finger across them.',
    event: 'note-played',
    times: 4,
    level: 'basic',
  },
  {
    title: 'Hit a drum',
    keys: 'Press any number from 1 to 8, or click a pad.',
    touch: 'Tap a drum pad.',
    event: 'drum-hit',
    level: 'basic',
  },
  {
    title: 'Start a beat',
    keys: 'Pick a beat such as Hip Hop, then press Space.',
    touch: 'Pick a beat such as Hip Hop, then tap Play.',
    event: 'beat-played',
    level: 'basic',
  },
  {
    title: 'Change the octave',
    keys: 'Press the left and right arrows to go lower or higher.',
    touch: 'Tap − or + next to the octave.',
    event: 'octave-shift',
    level: 'intermediate',
  },
  {
    title: 'Turn the filter',
    keys: 'Drag the blue Filter knob up or down while you play.',
    touch: 'Drag the blue Filter knob up or down.',
    event: 'filter-change',
    level: 'intermediate',
  },
  {
    title: 'Change the wave',
    keys: 'Press O to hear the next wave.',
    touch: 'Pick another wave: sin, sqr, saw or tri.',
    event: 'oscillator-cycle',
    level: 'intermediate',
  },
  {
    title: 'Change the beat',
    keys: 'Click a few squares in the drum grid. Drag to paint several.',
    touch: 'Tap a few squares in the drum grid.',
    event: 'drum-step-toggled',
    times: 2,
    level: 'intermediate',
  },
  {
    title: 'Record a loop',
    keys: 'Press L, play something, and press L again.',
    touch: 'Tap Record, play something, and tap it again.',
    event: 'recording-start',
    level: 'expert',
  },
  {
    title: 'Load a melody',
    keys: 'Open Melody and pick a tune.',
    touch: 'Open Melody and pick a tune.',
    event: 'melody-loaded',
    level: 'expert',
  },
];

const ORDER: Level[] = ['basic', 'intermediate', 'expert'];
export const stepsFor = (level: Level) =>
  STEPS.filter((step) => ORDER.indexOf(step.level) <= ORDER.indexOf(level));

interface TutorialState {
  phase: 'new' | 'idle' | 'active' | 'done';
  steps: TutorialStep[];
  index: number;
  count: number;
}

const KEY = 'beaver-keyboard-tutorial';
const idle: TutorialState = { phase: 'idle', steps: [], index: 0, count: 0 };

const store = createStore(idle, () => {
  try {
    const seen = JSON.parse(localStorage.getItem(KEY) ?? '{}').hasSeenTutorial;
    return seen ? idle : { ...idle, phase: 'new' };
  } catch {
    return idle;
  }
});

export const useTutorial = store.useSelect;

function remember() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ hasSeenTutorial: true }));
  } catch {
    // It will offer the tutorial again next time.
  }
}

export function startTutorial(level: Level) {
  remember();
  store.set({ phase: 'active', steps: stepsFor(level), index: 0, count: 0 });
}

export function closeTutorial() {
  remember();
  store.set(idle);
}

/** The instrument reports what the player does; the tutorial moves on when it matches. */
export function emitTutorialEvent(event: TutorialEvent) {
  const { phase, steps, index, count } = store.get();
  const step = steps[index];
  if (phase !== 'active' || step?.event !== event) return;
  if (count + 1 < (step.times ?? 1)) store.set({ count: count + 1 });
  else if (index + 1 < steps.length) store.set({ index: index + 1, count: 0 });
  else store.set({ phase: 'done' });
}
