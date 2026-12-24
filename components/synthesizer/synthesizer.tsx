'use client';

import { useEffect, useState } from 'react';
import { useInputMode } from '@/hooks/use-input-mode';
import { useKeyboardInput } from '@/hooks/use-keyboard-input';
import { COMPACT, useMedia } from '@/hooks/use-media';
import { openSharedSong, setLevel } from '@/lib/actions';
import { toggleRecording } from '@/lib/audio/transport';
import { dismissNotice, notify } from '@/lib/notice';
import { getState, useStore } from '@/lib/store';
import { toggleTheme, useTheme } from '@/lib/theme';
import { startTutorial, useTutorial } from '@/lib/tutorial';
import type { Level } from '@/lib/types';
import { DrumPanel, Pads } from './drum-panel';
import { HelpDialog } from './help-dialog';
import { IconSwap } from './icon-swap';
import { MoonIcon, SunIcon } from './icons';
import { Keyboard } from './keyboard';
import { LoopsPanel } from './loops-panel';
import { MelodyPanel } from './melody-panel';
import { NoticeBar } from './notice';
import { Screen } from './screen';
import { Segmented } from './segmented';
import { ShareDialog } from './share-dialog';
import { SoundPanel, SoundTab } from './sound-panel';
import { TransportBar } from './transport-bar';
import { Tutorial } from './tutorial';

const LEVELS = [
  { id: 'basic', label: 'Basic' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'expert', label: 'Expert' },
] as const;

type Panel = 'keys' | 'drums' | 'melody' | 'loops' | 'sound';
const PANELS: { id: Panel; label: string; className?: string }[] = [
  { id: 'keys', label: 'Keys', className: 'compact-only' },
  { id: 'drums', label: 'Drums' },
  { id: 'melody', label: 'Melody', className: 'lvl-3' },
  { id: 'loops', label: 'Loops', className: 'lvl-3' },
  { id: 'sound', label: 'Sound', className: 'compact-only' },
];

/** What Expert made keeps sounding in the other levels, so say where to find it. */
function changeLevel(level: Level) {
  const { level: from, recording, melody, melodyOn, loops } = getState();
  if (from === 'expert' && level !== 'expert') {
    if (recording === 'armed' || recording === 'on') toggleRecording();
    const parts = [melodyOn && melody.notes.length && 'melody', loops.some((l) => l.on) && 'loops'].filter(Boolean);
    if (parts.length) notify(`Your ${parts.join(' and ')} will keep playing. Change ${parts.join() === 'melody' ? 'it' : 'them'} in Expert.`);
  }
  if (level === 'expert') dismissNotice();
  setLevel(level);
}

export function Synthesizer() {
  const level = useStore((s) => s.level);
  const theme = useTheme();
  const touring = useTutorial((t) => t.phase === 'active');
  const [shareOpen, setShareOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [chosen, setPanel] = useState<Panel>();
  const compact = useMedia(COMPACT);
  useInputMode();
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

  const available = (id: Panel) => {
    if (level === 'basic') return id === 'drums';
    if (id === 'melody' || id === 'loops') return level === 'expert';
    return compact || (id !== 'keys' && id !== 'sound');
  };
  const fallback = compact && available('keys') ? 'keys' : 'drums';
  const panel = chosen && available(chosen) ? chosen : fallback;

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          Beaver <span>Keyboard</span>
        </h1>
        <Segmented label="Level" value={level} options={LEVELS} onChange={changeLevel} />
        <div className="topbar-actions">
          {touring ? null : (
            <button type="button" className="text-button" onClick={() => startTutorial(level)}>
              Tour
            </button>
          )}
          <button type="button" className="text-button" onClick={() => setShareOpen(true)}>
            Share
          </button>
          <button type="button" className="text-button for-keys" onClick={() => setHelpOpen(true)}>
            Shortcuts
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'}
            onClick={toggleTheme}
          >
            <IconSwap on={theme === 'dark'} a={<MoonIcon />} b={<SunIcon />} />
          </button>
        </div>
      </header>

      <main className="device" data-panel={panel}>
        <div className="deck">
          <Screen />
          <div className="lvl-2 roomy-only">
            <SoundPanel />
          </div>
        </div>
        <TransportBar />
        <section className="panel">
          <Segmented label="Track" kind="tabs" value={panel} options={PANELS} onChange={setPanel} className="lvl-2 panel-tabs" />
          <div role="tabpanel" id="panel-keys" aria-labelledby="tab-keys" hidden={panel !== 'keys'}>
            <Pads />
          </div>
          <div role="tabpanel" id="panel-drums" aria-labelledby="tab-drums" hidden={panel !== 'drums'}>
            <DrumPanel />
          </div>
          <div role="tabpanel" id="panel-melody" aria-labelledby="tab-melody" hidden={panel !== 'melody'}>
            <MelodyPanel />
          </div>
          <div role="tabpanel" id="panel-loops" aria-labelledby="tab-loops" hidden={panel !== 'loops'}>
            <LoopsPanel />
          </div>
          <div role="tabpanel" id="panel-sound" aria-labelledby="tab-sound" hidden={panel !== 'sound'}>
            <SoundTab />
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
