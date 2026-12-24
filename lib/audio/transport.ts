/**
 * The live instrument: one audio engine, one clock, one place that knows which
 * notes are held. Drums, melody and loops are all scheduled from the same step
 * counter, so they cannot drift apart.
 */
import type { LoopEvent } from '@/lib/types';
import { barsForTake, clamp, stepSeconds, STEPS } from '@/lib/music';
import { notify } from '@/lib/notice';
import { getState, setState, type State } from '@/lib/store';
import { emitTutorialEvent } from '@/lib/tutorial';
import { MAX_LOOPS } from './constants';
import { Engine, type Voice } from './engine';
import { instrumentAt, scheduleStep, type VisualEvent } from './schedule';

const TICK_MS = 25;
/** How far ahead sounds are queued. Longer when hidden: browsers slow timers down. */
const LOOKAHEAD = 0.12;
const LOOKAHEAD_HIDDEN = 1.5;

let context: AudioContext | null = null;
let engine: Engine | null = null;

export const getEngine = () => engine;

/** Create or wake the engine. Must first be called from a user gesture. */
export function wakeAudio(): Engine {
  if (!engine || !context) {
    // Play through the iPhone's silent switch, like any music app.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    context = new AudioContext({ latencyHint: 'interactive' });
    engine = new Engine(context);
    const s = getState();
    engine.setVolume(s.volume);
    engine.setEffects(s.effects);
    engine.setTempo(s.bpm);
  }
  if (context.state !== 'running') void context.resume();
  return engine;
}

/* ---------- What the screen listens to ---------- */

type VisualListener = (event: VisualEvent | { type: 'stop'; at: number }) => void;
const visualListeners = new Set<VisualListener>();
let visualQueue: VisualEvent[] = [];
let visualFrame = 0;

export function onVisual(listener: VisualListener) {
  visualListeners.add(listener);
  return () => {
    visualListeners.delete(listener);
  };
}

const emitVisual: VisualListener = (event) => visualListeners.forEach((l) => l(event));

const activeCount = new Map<number, number>();

function showNote(midi: number, delta: 1 | -1) {
  const count = Math.max(0, (activeCount.get(midi) ?? 0) + delta);
  if (count) activeCount.set(midi, count);
  else activeCount.delete(midi);
}

const publishActive = () => setState({ active: new Set(activeCount.keys()) });

/** Reveal queued events when they are heard, not when they are scheduled. */
function flushVisuals() {
  visualFrame = 0;
  if (!context) return;
  const now = context.currentTime - outputDelay();
  const due = visualQueue.filter((e) => e.at <= now).sort((a, b) => a.at - b.at);
  if (due.length) {
    visualQueue = visualQueue.filter((e) => e.at > now);
    let notes = false;
    for (const event of due) {
      if (event.type === 'on' || event.type === 'off') {
        showNote(event.midi, event.type === 'on' ? 1 : -1);
        notes = true;
      }
      emitVisual(event);
    }
    if (notes) publishActive();
  }
  followTake(now);
  if (visualQueue.length || getState().playing) requestFlush();
}

function requestFlush() {
  if (!visualFrame) visualFrame = requestAnimationFrame(flushVisuals);
}

const outputDelay = () => (context ? context.outputLatency || context.baseLatency || 0 : 0);

/* ---------- Clock ---------- */

let timer: ReturnType<typeof setInterval> | undefined;
let nextStep = 0;
let nextTime = 0;

function tick() {
  if (!context || !engine) return;
  const now = context.currentTime;
  const horizon = now + (document.hidden ? LOOKAHEAD_HIDDEN : LOOKAHEAD);
  while (nextTime < horizon) {
    const s = getState();
    const duration = stepSeconds(s.bpm);
    // After a stall, skip what was missed instead of playing it all at once.
    if (nextTime > now - 0.02) {
      visualQueue.push(...scheduleStep(engine, withTake(s), nextStep, nextTime, duration));
      if (needsMetronome(s) && nextStep % 4 === 0) engine.click(nextTime, nextStep % STEPS === 0);
    }
    nextTime += duration;
    nextStep++;
  }
  requestFlush();
}

/** A take with nothing to follow gets a click, which is never recorded. */
const needsMetronome = (s: State) =>
  s.recording !== 'off' && !(s.drumsOn && s.drums.some((row) => row.includes(true)));

export function play() {
  if (getState().playing) return;
  const { ctx } = wakeAudio();
  nextStep = 0;
  nextTime = ctx.currentTime + 0.06;
  setState({
    playing: true,
    loops: getState().loops.map((loop) => (loop.anchor ? { ...loop, anchor: 0 } : loop)),
  });
  tick();
  if (getState().drums.some((row) => row.includes(true))) emitTutorialEvent('beat-played');
  timer = setInterval(tick, TICK_MS);
}

export function stop() {
  if (!getState().playing) return;
  clearInterval(timer);
  if (take) finishTake(Math.ceil(takeBars(clockNow())) || 1);
  engine?.cutSequenced();
  // Settle the lit keys: count pending starts first so every end has its pair.
  for (const event of visualQueue) if (event.type === 'on') showNote(event.midi, 1);
  for (const event of visualQueue) if (event.type === 'off') showNote(event.midi, -1);
  visualQueue = [];
  publishActive();
  setState({ playing: false });
  emitVisual({ type: 'stop', at: 0 });
}

export const togglePlay = () => (getState().playing ? stop() : play());

/* ---------- Playing by hand ---------- */

interface Held {
  voice: Voice;
  midi: number;
  event?: LoopEvent;
}
const held = new Map<string, Held>();

/** `source` identifies the finger or key, so releasing it always ends its own note. */
export function noteOn(source: string, midi: number, velocity = 0.8) {
  noteOff(source);
  const s = getState();
  const voice = wakeAudio().playNote(midi, s.wave, s.envelope, { velocity });
  held.set(source, { voice, midi, event: capture('note', midi, velocity) });
  showNote(midi, 1);
  publishActive();
  emitTutorialEvent('note-played');
}

export function noteOff(source: string) {
  const note = held.get(source);
  if (!note) return;
  held.delete(source);
  note.voice.release();
  if (note.event) closeEvent(note.event);
  showNote(note.midi, -1);
  publishActive();
}

export function releaseAll() {
  for (const source of [...held.keys()]) noteOff(source);
}

export function hitPad(slot: number, velocity = 0.8) {
  const { kitId } = getState();
  const { drums } = wakeAudio();
  drums.play(instrumentAt(kitId, slot), kitId, velocity);
  capture('drum', slot, velocity);
  emitVisual({ type: 'hit', at: 0, slot });
  emitTutorialEvent('drum-hit');
}

/** Let someone hear a note they are drawing. It never ends up in a take. */
export function preview(midi: number) {
  const s = getState();
  wakeAudio().playNote(midi, s.wave, s.envelope, { velocity: 0.6 }).release(clockTime() + 0.16);
}

const clockTime = () => context?.currentTime ?? 0;

/* ---------- Recording ---------- */

interface Take {
  startStep: number;
  startTime: number;
  bpm: number;
  events: LoopEvent[];
  /** Set once the player has pressed stop. */
  bars: number | null;
}
let take: Take | null = null;

const clockNow = () => (context ? context.currentTime - outputDelay() : 0);
const takePosition = (t: Take, now: number) => (now - t.startTime) / stepSeconds(t.bpm);
const takeBars = (now: number) => (take ? takePosition(take, now) / STEPS : 0);

export function toggleRecording() {
  const { recording, loops, playing, bpm } = getState();
  if (recording === 'off') {
    if (loops.length >= MAX_LOOPS) return;
    if (!playing) {
      setState({ recording: 'on' }); // before playing, so the first beat clicks too
      play();
    }
    // From a standstill that is the first beat; otherwise the next bar line.
    const startStep = playing ? Math.ceil(nextStep / STEPS) * STEPS : 0;
    const startTime = nextTime + (startStep - nextStep) * stepSeconds(bpm);
    take = { startStep, startTime, bpm, events: [], bars: null };
    if (playing) setState({ recording: 'armed' });
    emitTutorialEvent('recording-start');
    return;
  }
  if (!take || recording === 'closing') return;
  const elapsed = takeBars(clockNow());
  if (elapsed <= 0) {
    take = null;
    setState({ recording: 'off' });
    return;
  }
  const bars = barsForTake(elapsed);
  if (bars <= elapsed) finishTake(bars);
  else {
    take.bars = bars;
    setState({ recording: 'closing' });
  }
}

/** Runs every frame: moves the take from armed to recording to done. */
function followTake(now: number) {
  if (!take) return;
  const { recording } = getState();
  if (recording === 'armed' && now >= take.startTime) setState({ recording: 'on' });
  if (take.bars && takeBars(now) >= take.bars) finishTake(take.bars);
}

/** Add what was just played to the take, if one is running. */
function capture(kind: LoopEvent['kind'], value: number, velocity: number) {
  if (!take) return;
  const raw = takePosition(take, clockNow());
  if (raw < -1) return; // still waiting for the bar line
  const pos = Math.max(0, getState().snap ? Math.round(raw) : raw);
  const event: LoopEvent = { kind, value, pos, len: 1, velocity };
  take.events.push(event);
  return event;
}

function closeEvent(event: LoopEvent) {
  if (!take?.events.includes(event)) return;
  const len = takePosition(take, clockNow()) - event.pos;
  event.len = Math.max(getState().snap ? 1 : 0.25, getState().snap ? Math.round(len) : len);
}

/** Fold a take into `bars` whole bars. */
function loopEvents(t: Take, bars: number): LoopEvent[] {
  const length = bars * STEPS;
  const lastStart = length - 0.5;
  return t.events
    .filter((e) => e.pos < length + 0.5)
    .map((e) => {
      // Played a hair before the loop point: it belongs to the first beat.
      const pos = e.pos > lastStart ? 0 : e.pos;
      return { ...e, pos, len: clamp(e.len, 0.25, length - pos) };
    });
}

function finishTake(bars: number) {
  if (!take) return;
  const done = take;
  for (const note of held.values()) if (note.event) closeEvent(note.event);
  take = null;
  const events = loopEvents(done, bars);
  const s = getState();
  if (!events.length) notify('Nothing recorded. Play some keys or pads while it’s running.');
  setState({
    recording: 'off',
    loops: events.length ? [...s.loops, takeToLoop(s, done, events, bars)] : s.loops,
  });
}

const takeToLoop = (s: State, t: Take, events: LoopEvent[], bars: number) => ({
  id: `loop-${Date.now()}`,
  name: `Loop ${1 + Math.max(0, ...s.loops.map((l) => Number(l.name.split(' ')[1]) || 0))}`,
  bars,
  events,
  wave: s.wave,
  envelope: s.envelope,
  kitId: s.kitId,
  on: true,
  anchor: t.startStep,
});

/**
 * The scheduler works ahead of time, so when a take is about to end its first
 * notes must be queued before the loop officially exists.
 */
function withTake(s: State): State {
  if (!take?.bars || nextStep < take.startStep + take.bars * STEPS) return s;
  return {
    ...s,
    loops: [...s.loops, takeToLoop(s, take, loopEvents(take, take.bars), take.bars)],
  };
}
