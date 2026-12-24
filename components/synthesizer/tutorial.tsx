'use client';

import { useStore } from '@/lib/store';
import { closeTutorial, startTutorial, useTutorial } from '@/lib/tutorial';
import { Dialog } from './dialog';

export function Tutorial() {
  const phase = useTutorial((t) => t.phase);
  const steps = useTutorial((t) => t.steps);
  const index = useTutorial((t) => t.index);
  const level = useStore((s) => s.level);
  const step = steps[index];

  return (
    <>
      <Dialog open={phase === 'new'} title="Hi, this is Beaver" onClose={closeTutorial}>
        <p className="dialog-text">
          A small synthesizer you can play with your computer keyboard. Want a one-minute tour?
        </p>
        <div className="dialog-actions">
          <button type="button" className="key-button" onClick={closeTutorial}>
            Just play
          </button>
          <button type="button" className="key-button primary" onClick={() => startTutorial(level)}>
            Take the tour
          </button>
        </div>
      </Dialog>

      <Dialog open={phase === 'done'} title="You’ve got it" onClose={closeTutorial}>
        <p className="dialog-text">
          That’s all {steps.length} steps. Switch level at the top whenever you want more to play with.
        </p>
        <div className="dialog-actions">
          <button type="button" className="key-button primary" onClick={closeTutorial}>
            Make some music
          </button>
        </div>
      </Dialog>

      {phase === 'active' && step ? (
        <section className="coach" aria-label="Tutorial" aria-live="polite">
          <span className="coach-count">
            {index + 1}/{steps.length}
          </span>
          <div className="coach-text">
            <h2>{step.title}</h2>
            <p className="for-keys">{step.keys}</p>
            <p className="for-touch">{step.touch}</p>
          </div>
          <button type="button" className="text-button" onClick={closeTutorial}>
            Skip
          </button>
        </section>
      ) : null}
    </>
  );
}
