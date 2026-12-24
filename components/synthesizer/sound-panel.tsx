'use client';

import { setEffects, setEnvelope, setSwing, setWave } from '@/lib/actions';
import { DEFAULT_EFFECTS, DEFAULT_ENVELOPE, WAVES } from '@/lib/audio/constants';
import { showOnScreen } from '@/lib/screen';
import { useStore } from '@/lib/store';
import { Knob } from './knob';
import { Segmented } from './segmented';

/** Any contact with a group brings its picture up on the screen. */
const shows = (view: 'tone' | 'shape') => ({
  onPointerDown: () => showOnScreen(view),
  onPointerMove: (e: React.PointerEvent) => {
    if (e.buttons) showOnScreen(view);
  },
  onKeyDown: () => showOnScreen(view),
});

const percent = (v: number) => `${Math.round(v * 100)}%`;
const hertz = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${Math.round(v)} Hz`);
const time = (v: number) => (v >= 1 ? `${v.toFixed(1)} s` : `${Math.round(v * 1000)} ms`);

/**
 * Each knob has the colour of the part of the screen it moves. The shape of the
 * note is for Expert.
 */
export function SoundPanel() {
  const effects = useStore((s) => s.effects);
  const envelope = useStore((s) => s.envelope);

  return (
    <div className="sound">
      <div role="group" aria-label="Tone" className="knob-row" {...shows('tone')}>
        <Knob label="filter" value={effects.cutoff} min={60} max={16000} scale="log" color="blue"
          reset={DEFAULT_EFFECTS.cutoff} format={hertz} onChange={(cutoff) => setEffects({ cutoff })} />
        <Knob label="reso" name="resonance" value={effects.resonance} min={0} max={20} color="green"
          reset={DEFAULT_EFFECTS.resonance} format={(v) => v.toFixed(1)} onChange={(resonance) => setEffects({ resonance })} />
        <Knob label="delay" value={effects.delay} min={0} max={1} color="white"
          reset={DEFAULT_EFFECTS.delay} format={percent} onChange={(delay) => setEffects({ delay })} />
        <Knob label="reverb" value={effects.reverb} min={0} max={1} color="orange"
          reset={DEFAULT_EFFECTS.reverb} format={percent} onChange={(reverb) => setEffects({ reverb })} />
      </div>
      <div role="group" aria-label="Shape" className="knob-row lvl-3" {...shows('shape')}>
        <Knob label="attack" value={envelope.attack} min={0.005} max={2} scale="log" color="blue"
          reset={DEFAULT_ENVELOPE.attack} format={time} onChange={(attack) => setEnvelope({ attack })} />
        <Knob label="decay" value={envelope.decay} min={0.005} max={2} scale="log" color="green"
          reset={DEFAULT_ENVELOPE.decay} format={time} onChange={(decay) => setEnvelope({ decay })} />
        <Knob label="sustain" value={envelope.sustain} min={0} max={1} color="white"
          reset={DEFAULT_ENVELOPE.sustain} format={percent} onChange={(sustain) => setEnvelope({ sustain })} />
        <Knob label="release" value={envelope.release} min={0.02} max={3} scale="log" color="orange"
          reset={DEFAULT_ENVELOPE.release} format={time} onChange={(release) => setEnvelope({ release })} />
      </div>
    </div>
  );
}

/** On a phone the sound has a tab of its own, with what the bar has no room for. */
export function SoundTab() {
  const wave = useStore((s) => s.wave);
  const swing = useStore((s) => s.swing);
  return (
    <div className="sound-tab">
      <Segmented label="Wave" value={wave} options={WAVES} onChange={setWave} />
      <SoundPanel />
      <div className="lvl-3">
        <Knob label="swing" value={swing} min={0} max={1} reset={0} color="plain" format={percent} onChange={setSwing} />
      </div>
    </div>
  );
}
