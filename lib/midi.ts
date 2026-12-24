import { hitPad, noteOff, noteOn, wakeAudio } from './audio/transport';
import { createStore } from './create-store';
import { mod, PADS } from './music';

const store = createStore<{ status: 'off' | 'on' | 'denied' | 'unsupported'; inputs: string }>({
  status: 'off',
  inputs: '',
});
export const useMidi = store.useSelect;

const DRUM_CHANNEL = 9; // channel 10, counting from 0
const FIRST_DRUM = 36; // kick, on every drum machine

function onMessage({ data }: MIDIMessageEvent) {
  if (!data || data.length < 3) return;
  const [status, note, velocity] = data;
  const type = status & 0xf0;
  const channel = status & 0x0f;
  const source = `midi-${channel}-${note}`;
  if (type === 0x90 && velocity > 0) {
    if (channel === DRUM_CHANNEL) hitPad(mod(note - FIRST_DRUM, PADS), velocity / 127);
    else noteOn(source, note, velocity / 127);
  } else if (type === 0x80 || type === 0x90) {
    noteOff(source);
  }
}

/** Ask the browser for MIDI access. Call it from a click: it may show a prompt. */
export async function connectMidi() {
  if (!navigator.requestMIDIAccess) return store.set({ status: 'unsupported' });
  wakeAudio();
  try {
    const access = await navigator.requestMIDIAccess();
    const listen = () => {
      const inputs = [...access.inputs.values()].filter((i) => i.state === 'connected');
      for (const input of inputs) input.onmidimessage = onMessage;
      store.set({ status: 'on', inputs: inputs.map((i) => i.name ?? 'MIDI device').join(', ') });
    };
    access.onstatechange = listen; // plugged in or out later
    listen();
  } catch {
    store.set({ status: 'denied' });
  }
}
