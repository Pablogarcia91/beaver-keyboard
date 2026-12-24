'use client';

import { useEffect, useRef } from 'react';
import { getEngine } from '@/lib/audio/transport';
import { midiToName } from '@/lib/music';
import { useStore } from '@/lib/store';

export function Screen() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const active = useStore((s) => s.active);
  const last = [...active].at(-1);

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const samples = new Float32Array(2048);
    let frame = 0;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { clientWidth: w, clientHeight: h } = el;
      const dpr = window.devicePixelRatio || 1;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      // Drawing below is in CSS pixels; this is the only place that knows about dpr.
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      samples.fill(0);
      getEngine()?.analyser.getFloatTimeDomainData(samples);
      g.beginPath();
      for (let i = 0; i < samples.length; i++) {
        g.lineTo((i / (samples.length - 1)) * w, h / 2 - samples[i] * h * 0.45);
      }
      g.strokeStyle = '#4ECB71';
      g.lineWidth = 1.5;
      g.stroke();
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="screen">
      <canvas ref={canvas} className="screen-canvas" />
      <span className="screen-note">{last === undefined ? '' : midiToName(last)}</span>
    </div>
  );
}
