import type { Effects, Envelope } from '@/lib/types';
import type { Color } from '@/lib/drum-families';

/** The screen's palette. It is an emissive display, so it ignores the theme. */
export const INK: Record<Color | 'dim' | 'grid', string> = {
  blue: '#5b9bff',
  green: '#4fd18b',
  white: '#f2f2ee',
  orange: '#ff7a45',
  dim: '#5a5f67',
  grid: '#23262b',
};

export interface Frame {
  g: CanvasRenderingContext2D;
  /** Size in CSS pixels. */
  w: number;
  h: number;
}

/** Start at a rising zero crossing so a held note stands still. */
function triggerPoint(samples: Float32Array, window: number) {
  for (let i = 1; i < samples.length - window; i++) {
    if (samples[i - 1] <= 0 && samples[i] > 0) return i;
  }
  return 0;
}

export function drawWave({ g, w, h }: Frame, samples: Float32Array) {
  const window = 1200;
  const from = triggerPoint(samples, window);
  g.beginPath();
  for (let x = 0; x <= w; x += 1) {
    const sample = samples[from + Math.floor((x / w) * (window - 1))];
    g.lineTo(x, h / 2 - sample * h * 0.44);
  }
  g.strokeStyle = INK.white;
  g.lineWidth = 2;
  g.lineJoin = 'round';
  g.stroke();
}

export function drawSpectrum({ g, w, h }: Frame, bins: Uint8Array, sampleRate: number) {
  const bars = 48;
  const step = w / bars;
  const binWidth = sampleRate / 2 / bins.length;
  g.fillStyle = INK.white;
  for (let i = 0; i < bars; i++) {
    // Equal steps in pitch, from 40 Hz to 14 kHz.
    const low = 40 * 350 ** (i / bars);
    const high = 40 * 350 ** ((i + 1) / bars);
    let peak = 0;
    for (let b = Math.floor(low / binWidth); b <= Math.ceil(high / binWidth); b++) {
      peak = Math.max(peak, bins[b] ?? 0);
    }
    const height = Math.max(2, (peak / 255) * h * 0.92);
    g.fillRect(i * step, h - height, step - 2, height);
  }
}

/** Response of the Web Audio low-pass filter, in dB. */
function lowpassDb(frequency: number, cutoff: number, resonance: number) {
  const x = frequency / cutoff;
  const q = 10 ** (resonance / 20);
  return -10 * Math.log10((1 - x * x) ** 2 + (x / q) ** 2);
}

export function drawTone({ g, w, h }: Frame, { cutoff, resonance, delay, reverb }: Effects) {
  // Left: what the filter lets through.
  const curveWidth = w * 0.62;
  const toY = (db: number) => h * 0.42 - (db / 60) * h;
  const toX = (hz: number) => (Math.log(hz / 40) / Math.log(18000 / 40)) * curveWidth;

  g.strokeStyle = INK.grid;
  g.lineWidth = 1;
  for (const hz of [100, 1000, 10000]) {
    g.beginPath();
    g.moveTo(Math.round(toX(hz)) + 0.5, 0);
    g.lineTo(Math.round(toX(hz)) + 0.5, h);
    g.stroke();
  }

  g.beginPath();
  for (let x = 0; x <= curveWidth; x += 2) {
    const hz = 40 * (18000 / 40) ** (x / curveWidth);
    g.lineTo(x, Math.min(h, toY(lowpassDb(hz, cutoff, resonance))));
  }
  g.strokeStyle = INK.blue;
  g.lineWidth = 2.5;
  g.stroke();
  g.lineTo(curveWidth, h);
  g.lineTo(0, h);
  g.globalAlpha = 0.16;
  g.fillStyle = INK.blue;
  g.fill();
  g.globalAlpha = 1;

  // The resonance peak: a stem as tall as the boost.
  const peakX = toX(cutoff);
  const peakY = toY(resonance);
  g.strokeStyle = INK.green;
  g.beginPath();
  g.moveTo(peakX, h);
  g.lineTo(peakX, peakY);
  g.stroke();
  g.fillStyle = INK.green;
  g.beginPath();
  g.arc(peakX, peakY, 5, 0, Math.PI * 2);
  g.fill();

  // Right: one hit, its echoes, and the room around it.
  const left = w * 0.68;
  const room = w - left;
  g.beginPath();
  g.moveTo(left, h);
  for (let i = 0; i <= 30; i++) {
    g.lineTo(left + (i / 30) * room, h - reverb * h * 0.72 * (1 - i / 30) ** 2);
  }
  g.lineTo(w, h);
  g.fillStyle = INK.orange;
  g.globalAlpha = 0.85;
  g.fill();
  g.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const height = i === 0 ? h * 0.8 : h * 0.8 * delay * 0.72 ** (i - 1);
    g.fillStyle = i === 0 ? INK.dim : INK.white;
    g.fillRect(left + (i * room) / 5, h - Math.max(height, 2), 4, Math.max(height, 2));
  }
}

export function drawShape({ g, w, h }: Frame, { attack, decay, sustain, release }: Envelope) {
  // Square root, so short times are still visible next to long ones.
  const width = (seconds: number) => Math.sqrt(seconds / 3) * w * 0.3;
  const top = h * 0.08;
  const bottom = h - 2;
  const level = bottom - (bottom - top) * sustain;
  const a = 4 + width(attack);
  const d = a + width(decay);
  const s = w - 4 - width(release);

  const segment = (color: string, x1: number, y1: number, x2: number, y2: number) => {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.stroke();
    g.lineTo(x2, bottom);
    g.lineTo(x1, bottom);
    g.globalAlpha = 0.16;
    g.fillStyle = color;
    g.fill();
    g.globalAlpha = 1;
  };
  segment(INK.blue, 4, bottom, a, top);
  segment(INK.green, a, top, d, level);
  segment(INK.white, d, level, s, level);
  segment(INK.orange, s, level, w - 4, bottom);
}

export function drawBeat({ g, w, h }: Frame, rows: boolean[][], colors: Color[], current: number) {
  const cellW = w / 16;
  const cellH = h / rows.length;
  const size = Math.min(cellW, cellH) * 0.62;
  rows.forEach((row, r) =>
    row.forEach((on, step) => {
      g.fillStyle = on ? INK[colors[r]] : step === current ? INK.dim : INK.grid;
      g.fillRect(
        step * cellW + (cellW - size) / 2,
        r * cellH + (cellH - size) / 2,
        size,
        size
      );
    })
  );
}
