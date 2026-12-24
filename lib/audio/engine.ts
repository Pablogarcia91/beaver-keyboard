import type { Effects, Envelope, Wave } from '@/lib/types';
import { clamp, midiToFrequency, stepSeconds } from '@/lib/music';
import { DrumSampler } from './drum-sampler';

const MIN_RAMP = 0.005; // shorter ramps click
const SMOOTH = 0.015;

/** Square and saw carry far more energy than sine, so level them by ear. */
const WAVE_GAIN: Record<Wave, number> = {
  sine: 0.5,
  triangle: 0.5,
  sawtooth: 0.26,
  square: 0.22,
};

export interface Voice {
  release(at?: number): void;
  /** Silence at once, even if a later release is already scheduled. */
  cut(): void;
}

/**
 * The whole sound path. It accepts any BaseAudioContext, so the same code plays
 * live and renders WAV files offline.
 *
 * voices + drums -> filter -> dry / delay / reverb -> volume -> limiter -> out
 */
export class Engine {
  readonly analyser: AnalyserNode;
  readonly drums: DrumSampler;
  private readonly input: GainNode;
  private readonly filter: BiquadFilterNode;
  private readonly delay: DelayNode;
  private readonly delayWet: GainNode;
  private readonly reverbWet: GainNode;
  private readonly volume: GainNode;
  private readonly sequenced = new Set<Voice>();

  constructor(readonly ctx: BaseAudioContext) {
    this.input = ctx.createGain();
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';

    this.delay = ctx.createDelay(2);
    const feedback = ctx.createGain();
    feedback.gain.value = 0.38;
    this.delayWet = ctx.createGain();
    this.delayWet.gain.value = 0;

    const reverb = ctx.createConvolver();
    reverb.buffer = impulseResponse(ctx, 2.2);
    this.reverbWet = ctx.createGain();
    this.reverbWet.gain.value = 0;

    this.volume = ctx.createGain();

    // Two stages: a compressor that evens out chords, then a soft clipper that
    // guarantees the output never goes past full scale.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 8;
    compressor.ratio.value = 12;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.12;
    const clipInput = ctx.createGain();
    clipInput.gain.value = 1 / CLIP_RANGE;
    const clipper = ctx.createWaveShaper();
    clipper.curve = softClipCurve();

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;

    this.input.connect(this.filter);
    this.filter.connect(this.volume);
    this.filter.connect(this.delay);
    this.delay.connect(feedback).connect(this.delay);
    this.delay.connect(this.delayWet).connect(this.volume);
    this.filter.connect(reverb).connect(this.reverbWet).connect(this.volume);
    this.volume
      .connect(compressor)
      .connect(clipInput)
      .connect(clipper)
      .connect(this.analyser)
      .connect(ctx.destination);

    this.drums = new DrumSampler(ctx, this.input);
  }

  playNote(
    midi: number,
    wave: Wave,
    envelope: Envelope,
    { at = this.ctx.currentTime, velocity = 0.8 }: { at?: number; velocity?: number } = {}
  ): Voice {
    const start = Math.max(at, this.ctx.currentTime);
    const attack = Math.max(envelope.attack, MIN_RAMP);
    const decay = Math.max(envelope.decay, MIN_RAMP);
    const release = Math.max(envelope.release, MIN_RAMP);

    const osc = this.ctx.createOscillator();
    osc.type = wave;
    osc.frequency.value = midiToFrequency(midi);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(1, start + attack);
    env.gain.linearRampToValueAtTime(envelope.sustain, start + attack + decay);

    const level = this.ctx.createGain();
    level.gain.value = WAVE_GAIN[wave] * clamp(velocity / 0.8, 0.1, 1.25);

    osc.connect(env).connect(level).connect(this.input);
    osc.start(start);

    const levelAt = (time: number) => {
      const t = time - start;
      if (t <= 0) return 0;
      if (t < attack) return t / attack;
      if (t < attack + decay) return 1 - ((t - attack) / decay) * (1 - envelope.sustain);
      return envelope.sustain;
    };

    let released = false;
    const voice: Voice = {
      cut: () => {
        level.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        osc.stop(this.ctx.currentTime + 0.12);
      },
      release: (at = this.ctx.currentTime) => {
        if (released) return;
        released = true;
        const end = Math.max(at, this.ctx.currentTime, start + MIN_RAMP);
        // Replacing the pending ramp with one that lands on the exact level at
        // `end` keeps the curve continuous, even when scheduled in advance.
        env.gain.cancelScheduledValues(end);
        env.gain.linearRampToValueAtTime(levelAt(end), end);
        env.gain.setTargetAtTime(0, end, release / 5);
        osc.stop(end + release + 0.02);
      },
    };
    osc.onended = () => {
      level.disconnect();
      this.sequenced.delete(voice);
    };
    return voice;
  }

  /** A note whose end is known up front. */
  playSequenced(
    midi: number,
    wave: Wave,
    envelope: Envelope,
    options: { at: number; end: number; velocity: number }
  ): void {
    const voice = this.playNote(midi, wave, envelope, options);
    voice.release(options.end);
    this.sequenced.add(voice);
  }

  cutSequenced(): void {
    for (const voice of this.sequenced) voice.cut();
    this.sequenced.clear();
  }

  /** Metronome tick. Skips the effects so it stays crisp. */
  click(at: number, accent: boolean): void {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.value = accent ? 1760 : 1175;
    gain.gain.setValueAtTime(0.18, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    osc.connect(gain).connect(this.volume);
    osc.start(at);
    osc.stop(at + 0.06);
  }

  setVolume(value: number): void {
    // Squared so the middle of the knob sounds like half as loud.
    this.set(this.volume.gain, value * value * 1.6);
  }

  setEffects({ cutoff, resonance, delay, reverb }: Effects): void {
    this.set(this.filter.frequency, cutoff);
    this.set(this.filter.Q, resonance);
    this.set(this.delayWet.gain, delay * 0.8);
    this.set(this.reverbWet.gain, reverb * 1.4);
  }

  /** Echoes land on dotted eighths, so they stay in time with the beat. */
  setTempo(bpm: number): void {
    this.set(this.delay.delayTime, Math.min(stepSeconds(bpm) * 3, 2));
  }

  private set(param: AudioParam, value: number): void {
    const now = this.ctx.currentTime;
    if (now === 0) param.value = value;
    else param.setTargetAtTime(value, now, SMOOTH);
  }
}

const CLIP_RANGE = 4;

/** Straight line up to 0.7, then bends towards (never past) 0.98. */
function softClipCurve(): Float32Array<ArrayBuffer> {
  const size = 4097;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const x = ((i / (size - 1)) * 2 - 1) * CLIP_RANGE;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28));
  }
  return curve;
}

/** Decaying stereo noise: a small synthetic room. */
function impulseResponse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let low = 0;
    for (let i = 0; i < length; i++) {
      low += 0.35 * (Math.random() * 2 - 1 - low); // darker than white noise
      data[i] = low * (1 - i / length) ** 3;
    }
  }
  return buffer;
}
