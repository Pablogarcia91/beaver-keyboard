import { Dialog } from './dialog';

const SHORTCUTS: [string[], string][] = [
  [['Z', '–', 'M'], 'White keys, lower octave'],
  [['S', 'D', 'G', 'H', 'J'], 'Black keys, lower octave'],
  [['Q', '–', 'I'], 'White keys, upper octave'],
  [['1', '–', '8'], 'Drum pads'],
  [['Space'], 'Play and stop'],
  [['L'], 'Record a loop'],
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
      <ul className="tips">
        {TIPS.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </Dialog>
  );
}
