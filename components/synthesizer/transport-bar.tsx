'use client';

import { setBpm, setSwing, setVolume, setWave, shiftOctave } from '@/lib/actions';
import { MAX_BPM, MAX_LOOPS, MAX_OCTAVE, MIN_BPM, MIN_OCTAVE, WAVES } from '@/lib/audio/constants';
import { togglePlay, toggleRecording } from '@/lib/audio/transport';
import { getState, useStore } from '@/lib/store';
import { IconSwap } from './icon-swap';
import { PlayIcon, RecordIcon, StopIcon } from './icons';
import { Knob } from './knob';
import { Segmented } from './segmented';
import { Stepper } from './stepper';

const RECORD_LABEL = {
  off: 'Record',
  armed: 'Ready',
  on: 'Stop',
  closing: 'Ending',
} as const;

export function TransportBar() {
  const playing = useStore((s) => s.playing);
  const recording = useStore((s) => s.recording);
  const full = useStore((s) => s.loops.length >= MAX_LOOPS);
  const bpm = useStore((s) => s.bpm);
  const octave = useStore((s) => s.octave);
  const wave = useStore((s) => s.wave);
  const swing = useStore((s) => s.swing);
  const volume = useStore((s) => s.volume);

  return (
    <div className="transport">
      <button type="button" className="key-button play-button" data-on={playing || undefined} onClick={togglePlay}>
        <IconSwap on={playing} a={<PlayIcon />} b={<StopIcon />} />
        <span className="button-text">{playing ? 'Stop' : 'Play'}</span>
      </button>
      <button
        type="button"
        className="key-button record-button lvl-3"
        data-state={recording}
        disabled={recording === 'off' && full}
        title={full ? `${MAX_LOOPS} loops is the limit. Delete one to record more.` : undefined}
        onClick={toggleRecording}
      >
        <IconSwap on={recording === 'on'} a={<RecordIcon />} b={<StopIcon />} />
        <span className="button-text">{RECORD_LABEL[recording]}</span>
      </button>
      <Stepper
        label="bpm"
        value={bpm}
        less="Slower"
        more="Faster"
        atMin={bpm <= MIN_BPM}
        atMax={bpm >= MAX_BPM}
        disabled={recording !== 'off'}
        onStep={(by) => setBpm(getState().bpm + by)}
      />
      <Stepper
        label="octave"
        value={octave}
        less="Octave down"
        more="Octave up"
        atMin={octave <= MIN_OCTAVE}
        atMax={octave >= MAX_OCTAVE}
        onStep={shiftOctave}
      />
      <Segmented label="Wave" value={wave} options={WAVES} onChange={setWave} className="lvl-2 waves" />
      <div className="transport-knobs">
        <div className="lvl-3">
          <Knob
            label="swing"
            value={swing}
            min={0}
            max={1}
            reset={0}
            color="plain"
            format={(v) => `${Math.round(v * 100)}%`}
            onChange={setSwing}
          />
        </div>
        <Knob
          label="volume"
          value={volume}
          min={0}
          max={1}
          reset={0.7}
          color="plain"
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={setVolume}
        />
      </div>
    </div>
  );
}
