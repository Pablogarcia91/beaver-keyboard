'use client';

import { useEffect, useRef } from 'react';
import { DRUM_KITS, WAVES } from '@/lib/audio/constants';
import { getEngine, onVisual } from '@/lib/audio/transport';
import { colorOf } from '@/lib/drum-families';
import { midiToName } from '@/lib/music';
import { getScreen, toggleSpectrum, useScreen } from '@/lib/screen';
import { getState, useStore } from '@/lib/store';
import { Beaver } from './beaver';
import { drawBeat, drawShape, drawSpectrum, drawTone, drawWave } from './draw';

export function Screen() {
  const view = useScreen((s) => s.view);
  const spectrum = useScreen((s) => s.spectrum);

  return (
    <div className="screen">
      <Display />
      <Readout />
      <Beaver />
      <button
        type="button"
        className="screen-switch"
        aria-label={spectrum ? 'Show the waveform' : 'Show the spectrum'}
        onClick={toggleSpectrum}
      >
        {view === 'wave' ? (spectrum ? 'spectrum' : 'wave') : view}
      </button>
    </div>
  );
}

/** The note being played, or what is loaded when nothing is. */
function Readout() {
  const active = useStore((s) => s.active);
  const wave = useStore((s) => s.wave);
  const kitId = useStore((s) => s.kitId);
  const names = [...active].sort((a, b) => a - b).slice(0, 4).map(midiToName);

  return (
    <div className="readout" aria-hidden="true">
      <span className="readout-note" data-count={names.length}>
        {names.length ? names.join(' ') : '––'}
      </span>
      <span className="readout-info">
        {WAVES.find((w) => w.id === wave)?.name} / {DRUM_KITS.find((k) => k.id === kitId)?.name}
      </span>
    </div>
  );
}

function Display() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;

    const samples = new Float32Array(2048);
    const bins = new Uint8Array(1024);
    let w = 0;
    let h = 0;
    let step = -1;
    let still = false; // a flat line is already on screen
    let last: unknown[] = [];

    const observer = new ResizeObserver(([entry]) => {
      ({ width: w, height: h } = entry.contentRect);
      // Everything is drawn in CSS pixels; only this line knows the density.
      const dpr = window.devicePixelRatio || 1;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      g.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);
      still = false;
      last = [];
    });
    observer.observe(el);

    const offVisual = onVisual((event) => {
      if (event.type === 'step') step = event.step % 16;
      if (event.type === 'stop') step = -1;
    });

    let frame = 0;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!w || !h) return;
      const { view, spectrum } = getScreen();
      const s = getState();
      const target = { g, w, h };

      if (view === 'wave') {
        const engine = getEngine();
        engine?.analyser.getFloatTimeDomainData(samples);
        const silent = !samples.some((v) => Math.abs(v) > 0.0005);
        const key = [view, spectrum];
        if (silent && still && key.every((v, i) => v === last[i])) return;
        still = silent;
        last = key;
        g.clearRect(0, 0, w, h);
        if (spectrum && engine) {
          engine.analyser.getByteFrequencyData(bins);
          drawSpectrum(target, bins, engine.ctx.sampleRate);
        } else drawWave(target, samples);
        return;
      }

      const key = view === 'tone' ? [view, s.effects] : view === 'shape' ? [view, s.envelope] : [view, s.drums, step];
      if (key.length === last.length && key.every((v, i) => v === last[i])) return;
      last = key;
      still = false;
      g.clearRect(0, 0, w, h);
      if (view === 'tone') drawTone(target, s.effects);
      else if (view === 'shape') drawShape(target, s.envelope);
      else {
        const kit = DRUM_KITS.find((k) => k.id === s.kitId) ?? DRUM_KITS[0];
        drawBeat(target, s.drums, kit.instruments.map((i) => colorOf(i.id)), step);
      }
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      offVisual();
    };
  }, []);

  return <canvas ref={canvas} className="screen-canvas" aria-hidden="true" />;
}
