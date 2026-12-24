'use client';

import { connectMidi, useMidi } from '@/lib/midi';
import { Dialog } from './dialog';
import { MidiIcon } from './icons';

const SHORTCUTS: [string[], string][] = [
  [['Z', '–', 'M'], 'White keys, lower octave'],
  [['S', 'D', 'G', 'H', 'J'], 'Black keys, lower octave'],
  [['Q', '–', 'I'], 'White keys, upper octave'],
  [['1', '–', '8'], 'Drum pads'],
  [['Space'], 'Play and stop'],
  [['L'], 'Record a loop, in Expert'],
  [['O'], 'Next wave'],
  [['←', '→'], 'Octave down and up'],
  [['↓', '↑'], 'Volume down and up'],
  [['?'], 'This help'],
];

const TIPS = [
  'Drag a knob up or down. Hold Shift for fine control, double-click to reset it.',
  'Drag across the drum grid to paint several steps at once.',
  'Your beat, melody, loops and sound are saved in this browser.',
];

export function HelpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} title="Shortcuts" onClose={onClose}>
      <dl className="shortcuts">
        {SHORTCUTS.map(([keys, action]) => (
          <div key={action}>
            <dt>
              {keys.map((key) => (key === '–' ? ' – ' : <kbd key={key}>{key}</kbd>))}
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
      <MidiRow />
      <ul className="tips">
        {TIPS.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </Dialog>
  );
}

const MIDI_TEXT = {
  off: 'Play with a MIDI keyboard connected to this computer.',
  denied: 'The browser blocked MIDI. Allow it in the site settings, then try again.',
  unsupported: 'This browser can’t use MIDI keyboards. Chrome, Edge and Firefox can.',
} as const;

function MidiRow() {
  const status = useMidi((s) => s.status);
  const inputs = useMidi((s) => s.inputs);
  const text =
    status === 'on' ? (inputs ? `Listening to ${inputs}.` : 'Ready. Plug in a MIDI keyboard.') : MIDI_TEXT[status];
  return (
    <div className="share-row">
      <p className="dialog-text" role="status">
        {text}
      </p>
      {status === 'off' || status === 'denied' ? (
        <button type="button" className="key-button" onClick={connectMidi}>
          <MidiIcon />
          Connect
        </button>
      ) : null}
    </div>
  );
}
