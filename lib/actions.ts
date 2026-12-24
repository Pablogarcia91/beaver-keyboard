import type { Effects, Envelope, Level, MelodyNote, Wave } from './types';
import { DRUM_PRESETS, emptyDrums, MAX_BPM, MAX_OCTAVE, MELODY_PRESETS, MIN_BPM, MIN_OCTAVE, WAVES } from './audio/constants';
import { getEngine } from './audio/transport';
import { clamp } from './music';
import { notify } from './notice';
import { decodeSong, encodeSong } from './share';
import { getState, setState, type State } from './store';
import { emitTutorialEvent } from './tutorial';

export const setLevel = (level: Level) => setState({ level });

export function setBpm(value: number) {
  // A take is measured in beats, so its tempo has to stay put.
  if (getState().recording !== 'off') return;
  const bpm = clamp(Math.round(value), MIN_BPM, MAX_BPM);
  setState({ bpm });
  getEngine()?.setTempo(bpm);
}

export const setSwing = (swing: number) => setState({ swing: clamp(swing, 0, 1) });

export function setVolume(value: number) {
  const volume = clamp(value, 0, 1);
  setState({ volume });
  getEngine()?.setVolume(volume);
}

export function setEffects(patch: Partial<Effects>) {
  const effects = { ...getState().effects, ...patch };
  setState({ effects });
  getEngine()?.setEffects(effects);
  if (patch.cutoff !== undefined) emitTutorialEvent('filter-change');
}

export const setEnvelope = (patch: Partial<Envelope>) =>
  setState({ envelope: { ...getState().envelope, ...patch } });

export function setWave(wave: Wave) {
  setState({ wave });
  emitTutorialEvent('oscillator-cycle');
}

export function nextWave() {
  const index = WAVES.findIndex((w) => w.id === getState().wave);
  setWave(WAVES[(index + 1) % WAVES.length].id);
}

export function shiftOctave(by: 1 | -1) {
  setState({ octave: clamp(getState().octave + by, MIN_OCTAVE, MAX_OCTAVE) });
  emitTutorialEvent('octave-shift');
}

export const setKit = (kitId: string) => setState({ kitId });

export function setDrumStep(slot: number, step: number, on: boolean) {
  const { drums } = getState();
  if (drums[slot][step] === on) return;
  setState({
    drums: drums.map((row, r) => (r === slot ? row.map((v, i) => (i === step ? on : v)) : row)),
  });
  emitTutorialEvent('drum-step-toggled');
}

export function clearDrums() {
  const { drums } = getState();
  if (!drums.some((row) => row.includes(true))) return;
  setState({ drums: emptyDrums() });
  notify('Beat cleared', { label: 'Undo', run: () => setState({ drums }) });
}

export function loadBeat(id: string) {
  const preset = DRUM_PRESETS.find((p) => p.id === id);
  if (!preset) return;
  setState({ kitId: preset.kitId, drums: preset.pattern, drumsOn: true });
  setBpm(preset.bpm);
  if (getState().playing) emitTutorialEvent('beat-played');
}

export function loadMelody(id: string) {
  const preset = MELODY_PRESETS.find((p) => p.id === id);
  if (!preset) return;
  const { drums } = getState();
  setState({
    melody: { length: preset.length, notes: preset.notes },
    melodyOn: true,
    wave: preset.wave,
  });
  // Follow the beat if there is one; otherwise use the tune's own tempo.
  if (!drums.some((row) => row.includes(true))) setBpm(preset.bpm);
  emitTutorialEvent('melody-loaded');
}

export const setMelodyNotes = (notes: MelodyNote[]) =>
  setState({ melody: { ...getState().melody, notes } });

export function clearMelody() {
  const { melody } = getState();
  if (!melody.notes.length) return;
  setMelodyNotes([]);
  notify('Melody cleared', { label: 'Undo', run: () => setState({ melody }) });
}

export function setMelodyLength(length: number) {
  const { melody } = getState();
  setState({ melody: { ...melody, length } });
}

export const toggleLoop = (id: string) =>
  setState({ loops: getState().loops.map((l) => (l.id === id ? { ...l, on: !l.on } : l)) });

export function deleteLoop(id: string) {
  const { loops } = getState();
  const index = loops.findIndex((l) => l.id === id);
  if (index < 0) return;
  const loop = loops[index];
  setState({ loops: loops.filter((l) => l !== loop) });
  notify(`${loop.name} deleted`, {
    label: 'Undo',
    run: () => setState({ loops: getState().loops.toSpliced(index, 0, loop) }),
  });
}


/** Copy a link to the current song, or hand it to the phone's share sheet. */
export async function shareSong(): Promise<boolean> {
  const url = `${location.origin}${location.pathname}#${encodeSong(getState())}`;
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: 'Beaver Keyboard', url });
    } else {
      await navigator.clipboard.writeText(url);
    }
    return true;
  } catch (error) {
    // Closing the share sheet is not a failure.
    if (!(error instanceof DOMException && error.name === 'AbortError')) {
      notify('The link couldn’t be copied. Check that this site may use the clipboard.');
    }
    return false;
  }
}

/** Load the song in the address bar, keeping a way back to the player's own. */
export function openSharedSong() {
  const code = location.hash.slice(1);
  if (!code) return;
  history.replaceState(null, '', location.pathname + location.search);
  const song = decodeSong(code);
  if (!song) return notify('That link is damaged, so there was nothing to load.');
  const { bpm, swing, octave, kitId, wave, envelope, effects, drums, drumsOn, melody, melodyOn, loops } =
    getState();
  const own = { bpm, swing, octave, kitId, wave, envelope, effects, drums, drumsOn, melody, melodyOn, loops };
  const apply = (state: Partial<State>) => {
    setState(state);
    const now = getState();
    getEngine()?.setEffects(now.effects);
    getEngine()?.setTempo(now.bpm);
  };
  apply({
    ...song,
    drumsOn: true,
    melodyOn: true,
    // Your own loops would play on top; keep them, but quiet.
    loops: loops.map((l) => ({ ...l, on: false })),
  });
  notify('Shared song loaded. Press Play.', { label: 'Back to mine', run: () => apply(own) });
}
