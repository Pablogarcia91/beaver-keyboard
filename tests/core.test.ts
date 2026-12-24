import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_EFFECTS, DEFAULT_ENVELOPE, DRUM_PRESETS, MELODY_PRESETS } from '@/lib/audio/constants';
import { noteAt, placeNote } from '@/lib/melody';
import { barsForTake, midiToFrequency, midiToName } from '@/lib/music';
import { decodeSong, encodeSong, type SharedSong } from '@/lib/share';
import { encodeWav } from '@/lib/wav';

const song: SharedSong = {
  bpm: 97,
  swing: 0.4,
  octave: 4,
  kitId: 'electronic',
  wave: 'triangle',
  envelope: DEFAULT_ENVELOPE,
  effects: DEFAULT_EFFECTS,
  drums: DRUM_PRESETS[1].pattern,
  melody: { length: 32, notes: MELODY_PRESETS[0].notes },
};

test('a shared song survives the round trip', () => {
  const code = encodeSong(song);
  assert.match(code, /^[\w-]+$/);
  const back = decodeSong(code);
  assert.ok(back);
  for (const key of ['bpm', 'octave', 'kitId', 'wave'] as const) assert.equal(back[key], song[key]);
  assert.deepEqual(back.drums, song.drums);
  assert.deepEqual(back.melody, song.melody);
  assert.ok(Math.abs(back.effects.cutoff / song.effects.cutoff - 1) < 0.02);
  assert.ok(Math.abs(back.envelope.attack / song.envelope.attack - 1) < 0.02);
  assert.ok(Math.abs(back.swing - song.swing) < 0.01);
});

test('every built-in beat and melody can be shared', () => {
  for (const { pattern } of DRUM_PRESETS) {
    assert.deepEqual(decodeSong(encodeSong({ ...song, drums: pattern }))?.drums, pattern);
  }
  for (const { length, notes } of MELODY_PRESETS) {
    assert.deepEqual(decodeSong(encodeSong({ ...song, melody: { length, notes } }))?.melody, { length, notes });
  }
});

test('damaged links are refused, and hostile ones stay in range', () => {
  const code = encodeSong(song);
  for (const bad of ['', 'x', '%%%', code.slice(0, -4), `${code}AAAA`, 'AAAA']) {
    assert.equal(decodeSong(bad), null, bad);
  }
  const wild = btoa(String.fromCharCode(1, ...new Array(29).fill(255), 16, 1, 3, 60, 255));
  const back = decodeSong(wild.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''));
  assert.ok(back);
  assert.equal(back.bpm, 240);
  assert.equal(back.octave, 6);
  assert.equal(back.kitId, '808');
  assert.deepEqual(back.melody.notes, [{ step: 3, midi: 60, len: 13 }]);
});

test('notes of the same pitch never overlap', () => {
  const long = placeNote([], { step: 0, midi: 60, len: 8 }, 16);
  const split = placeNote(long, { step: 4, midi: 60, len: 2 }, 16);
  assert.deepEqual(split, [
    { step: 0, midi: 60, len: 4 },
    { step: 4, midi: 60, len: 2 },
  ]);
  assert.equal(placeNote(split, { step: 0, midi: 60, len: 16 }, 16).length, 1);
  assert.equal(placeNote(split, { step: 4, midi: 62, len: 1 }, 16).length, 3);
  assert.equal(placeNote([], { step: 14, midi: 60, len: 9 }, 16)[0].len, 2);
  assert.equal(noteAt(split, 5, 60)?.step, 4);
  assert.equal(noteAt(split, 6, 60), undefined);
});

test('takes snap to the nearest whole bar, never to zero', () => {
  assert.deepEqual([0.1, 1.4, 1.6, 3.9].map(barsForTake), [1, 1, 2, 4]);
});

test('notes have the right pitch and name', () => {
  assert.equal(midiToFrequency(69), 440);
  assert.equal(midiToName(60), 'C4');
  assert.equal(midiToName(70), 'A#4');
});

test('WAV files have a valid header and clip instead of wrapping', () => {
  const wav = new DataView(encodeWav([new Float32Array([0, 1, 2]), new Float32Array([0, -1, -2])], 44100));
  assert.equal(wav.byteLength, 44 + 12);
  assert.equal(wav.getUint32(24, true), 44100);
  assert.equal(wav.getUint16(22, true), 2);
  assert.equal(wav.getUint32(40, true), 12);
  assert.equal(wav.getInt16(48, true), 32767);
  assert.equal(wav.getInt16(52, true), 32767);
  assert.equal(wav.getInt16(54, true), -32767);
});
