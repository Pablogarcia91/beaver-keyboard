import { LEVEL_KEY } from './boot';
import { createStore } from './create-store';
import { PADS, STEPS } from './music';
import type { DrumPattern, Effects, Envelope, Level, Loop, Melody, Wave } from './types';
import { DEFAULT_EFFECTS, DEFAULT_ENVELOPE, DRUM_PRESETS } from './audio/constants';

export type Recording = 'off' | 'armed' | 'on' | 'closing';

export interface State {
  // The song: saved between visits.
  bpm: number;
  swing: number;
  kitId: string;
  drums: DrumPattern;
  drumsOn: boolean;
  melody: Melody;
  melodyOn: boolean;
  wave: Wave;
  envelope: Envelope;
  effects: Effects;
  loops: Loop[];
  snap: boolean;
  // The player's setup: saved too.
  octave: number;
  volume: number;
  level: Level;
  // Right now.
  playing: boolean;
  recording: Recording;
  /** MIDI notes sounding, from any source. */
  active: ReadonlySet<number>;
}

const SAVED = [
  'bpm', 'swing', 'kitId', 'drums', 'drumsOn', 'melody', 'melodyOn', 'wave',
  'envelope', 'effects', 'loops', 'snap', 'octave', 'volume', 'level',
] as const satisfies readonly (keyof State)[];

const SONG_KEY = 'beaver-keyboard-song-v2';

/** Something to press Play on the first time. */
const firstBeat = DRUM_PRESETS.find((p) => p.id === 'hip-hop') ?? DRUM_PRESETS[0];

const initial: State = {
  bpm: firstBeat.bpm,
  swing: 0,
  kitId: firstBeat.kitId,
  drums: firstBeat.pattern,
  drumsOn: true,
  melody: { length: 16, notes: [] },
  melodyOn: true,
  wave: 'sawtooth',
  envelope: DEFAULT_ENVELOPE,
  effects: DEFAULT_EFFECTS,
  loops: [],
  snap: true,
  octave: 3,
  volume: 0.7,
  level: 'basic',
  playing: false,
  recording: 'off',
  active: new Set(),
};

const isPattern = (drums: unknown): drums is DrumPattern =>
  Array.isArray(drums) &&
  drums.length === PADS &&
  drums.every((row) => Array.isArray(row) && row.length === STEPS);

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(SONG_KEY) ?? '{}');
    const level = localStorage.getItem(LEVEL_KEY);
    const state = { ...initial };
    for (const key of SAVED) {
      if (saved[key] !== undefined && typeof saved[key] === typeof initial[key]) {
        Object.assign(state, { [key]: saved[key] });
      }
    }
    if (!isPattern(state.drums)) state.drums = initial.drums;
    if (!Array.isArray(state.melody.notes)) state.melody = initial.melody;
    if (!Array.isArray(state.loops)) state.loops = [];
    if (level === 'basic' || level === 'intermediate' || level === 'expert') state.level = level;
    return state;
  } catch {
    return initial;
  }
}

const store = createStore(initial, load);
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function save() {
  const state = store.get();
  try {
    localStorage.setItem(
      SONG_KEY,
      JSON.stringify(Object.fromEntries(SAVED.map((key) => [key, state[key]])))
    );
    localStorage.setItem(LEVEL_KEY, state.level);
  } catch {
    // Private mode or full storage: the app works, it just won't remember.
  }
}

if (typeof window !== 'undefined') {
  // Don't lose an edit made just before closing the tab.
  window.addEventListener('pagehide', () => {
    if (saveTimer) save();
  });
}

export const getState = store.get;
export const useStore = store.useSelect;

export function setState(patch: Partial<State>) {
  store.set(patch);
  if (SAVED.some((key) => key in patch)) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 300);
  }
}
