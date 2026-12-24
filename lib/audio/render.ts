import type { Loop, Playable } from '@/lib/types';
import { stepSeconds, STEPS } from '@/lib/music';
import { getState } from '@/lib/store';
import { encodeWav } from '@/lib/wav';
import { Engine } from './engine';
import { scheduleStep } from './schedule';

const SAMPLE_RATE = 44100;
const MAX_BARS = 8;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** Bars until everything lines up again. */
export function barsInMix(song: Playable): number {
  const parts = song.loops.filter((l) => l.on).map((l) => l.bars);
  if (song.melodyOn && song.melody.notes.length) parts.push(song.melody.length / STEPS);
  return Math.min(MAX_BARS, parts.reduce((all, n) => (all * n) / gcd(all, n), 1));
}

/**
 * Render `bars` bars that repeat without a seam: it plays twice and keeps the
 * second pass, whose start already holds the tails of the end.
 */
async function render(song: Playable, bars: number): Promise<Blob> {
  const { bpm, effects, volume } = getState();
  const step = stepSeconds(bpm);
  const frames = Math.round(bars * STEPS * step * SAMPLE_RATE);
  const ctx = new OfflineAudioContext(2, frames * 2, SAMPLE_RATE);
  const engine = new Engine(ctx);
  engine.setVolume(Math.max(volume, 0.5)); // a muted player still wants a file
  engine.setEffects(effects);
  engine.setTempo(bpm);
  for (let i = 0; i < bars * STEPS * 2; i++) scheduleStep(engine, song, i, i * step, step);

  const audio = await ctx.startRendering();
  const channels = [0, 1].map((c) => audio.getChannelData(c).subarray(frames));
  return new Blob([encodeWav(channels, SAMPLE_RATE)], { type: 'audio/wav' });
}

function save(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

export async function downloadLoop(loop: Loop) {
  const song = {
    ...getState(),
    drumsOn: false,
    melodyOn: false,
    loops: [{ ...loop, on: true, anchor: 0 }],
  };
  const name = loop.name.toLowerCase().replaceAll(' ', '-');
  save(await render(song, loop.bars), `beaver-${name}-${song.bpm}bpm.wav`);
}

export async function downloadMix() {
  const state = getState();
  const song = { ...state, loops: state.loops.map((l) => ({ ...l, anchor: 0 })) };
  save(await render(song, barsInMix(song)), `beaver-mix-${song.bpm}bpm.wav`);
}
