'use client';

import { useEffect, useState } from 'react';
import { useKeyboardInput } from '@/hooks/use-keyboard-input';
import { openSharedSong, setLevel } from '@/lib/actions';
import { useStore } from '@/lib/store';
import { toggleTheme, useTheme } from '@/lib/theme';
import { startTutorial, useTutorial } from '@/lib/tutorial';
import { DrumPanel } from './drum-panel';
import { HelpDialog } from './help-dialog';
import { MoonIcon, SunIcon } from './icons';
import { Keyboard } from './keyboard';
import { LoopsPanel } from './loops-panel';
import { MelodyPanel } from './melody-panel';
import { NoticeBar } from './notice';
import { Screen } from './screen';
import { Segmented } from './segmented';
import { ShareDialog } from './share-dialog';
import { SoundPanel } from './sound-panel';
import { TransportBar } from './transport-bar';
import { Tutorial } from './tutorial';

const LEVELS = [
  { id: 'basic', label: 'Basic' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'expert', label: 'Expert' },
] as const;

type Panel = 'drums' | 'melody' | 'loops';
const PANELS: { id: Panel; label: string; className?: string }[] = [
  { id: 'drums', label: 'Drums' },
  { id: 'melody', label: 'Melody', className: 'lvl-3' },
  { id: 'loops', label: 'Loops', className: 'lvl-2' },
];

export function Synthesizer() {
  const level = useStore((s) => s.level);
  const theme = useTheme();
  const touring = useTutorial((t) => t.phase === 'active');
  const [shareOpen, setShareOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [chosen, setPanel] = useState<Panel>('drums');
  useKeyboardInput(() => setHelpOpen((open) => !open));

  // Levels hide things in CSS (see .lvl-2, .lvl-3), so the first paint is
  // already right and nothing stops playing when you switch.
  useEffect(() => {
    document.documentElement.dataset.level = level;
  }, [level]);

  // A shared link works on arrival and when pasted into an open tab.
  useEffect(() => {
    openSharedSong();
    window.addEventListener('hashchange', openSharedSong);
    return () => window.removeEventListener('hashchange', openSharedSong);
  }, []);

  const hidden = level === 'basic' || (level === 'intermediate' && chosen === 'melody');
  const panel = hidden ? 'drums' : chosen;

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          Beaver <span>Keyboard</span>
        </h1>
        <Segmented label="Level" value={level} options={LEVELS} onChange={setLevel} />
        <div className="topbar-actions">
          {touring ? null : (
            <button type="button" className="text-button" onClick={() => startTutorial(level)}>
              Tour
            </button>
          )}
          <button type="button" className="text-button" onClick={() => setShareOpen(true)}>
            Share
          </button>
          <button type="button" className="text-button" onClick={() => setHelpOpen(true)}>
            Shortcuts
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      <main className="device">
        <div className="deck">
          <Screen />
          <div className="lvl-2">
            <SoundPanel />
          </div>
        </div>
        <TransportBar />
        <section className="panel" data-panel={panel}>
          <Segmented label="Track" kind="tabs" value={panel} options={PANELS} onChange={setPanel} className="lvl-2 panel-tabs" />
          <div role="tabpanel" id="panel-drums" aria-labelledby="tab-drums" hidden={panel !== 'drums'}>
            <DrumPanel />
          </div>
          <div role="tabpanel" id="panel-melody" aria-labelledby="tab-melody" hidden={panel !== 'melody'}>
            <MelodyPanel />
          </div>
          <div role="tabpanel" id="panel-loops" aria-labelledby="tab-loops" hidden={panel !== 'loops'}>
            <LoopsPanel />
          </div>
        </section>
        <Keyboard />
      </main>

      <Tutorial />
      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      <NoticeBar />
    </div>
  );
}
