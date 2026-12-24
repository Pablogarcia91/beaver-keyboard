'use client';

import { useLingering } from '@/hooks/use-lingering';
import { deleteLoop, toggleLoop } from '@/lib/actions';
import { downloadLoop } from '@/lib/audio/render';
import { STEPS } from '@/lib/music';
import { setState, useStore } from '@/lib/store';
import type { Loop } from '@/lib/types';
import { DownloadButton } from './download-button';
import { TrashIcon } from './icons';

export function LoopsPanel() {
  const loops = useStore((s) => s.loops);
  const shown = useLingering(loops, 180);
  const snap = useStore((s) => s.snap);

  return (
    <>
      <div className="panel-head">
        <p className="panel-note">Loops record what you play by hand, on top of the beat.</p>
        <span className="spacer" />
        <button
          type="button"
          className="text-button"
          aria-pressed={snap}
          title="Move recorded notes onto the grid"
          onClick={() => setState({ snap: !snap })}
        >
          Snap to grid
        </button>
      </div>
      {shown.length ? (
        <ul className="loops">
          {shown.map(({ item, leaving }) => (
            <li key={item.id} className="loop-slot" data-leaving={leaving || undefined} inert={leaving}>
              <LoopRow loop={item} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">
          Press Record, play a few keys or pads, then press it again. The loop ends on the nearest bar and keeps
          playing.
        </p>
      )}
    </>
  );
}

function LoopRow({ loop }: { loop: Loop }) {
  return (
    <div className="loop">
      <button type="button" className="loop-toggle" aria-pressed={loop.on} onClick={() => toggleLoop(loop.id)}>
        <span className="loop-light" />
        <span className="loop-name">{loop.name}</span>
        <span className="loop-bars">{loop.bars === 1 ? '1 bar' : `${loop.bars} bars`}</span>
      </button>
      <LoopPicture loop={loop} />
      <DownloadButton
        className="icon-button"
        label={`Download ${loop.name} as WAV`}
        onDownload={() => downloadLoop(loop)}
      />
      <button
        type="button"
        className="icon-button"
        aria-label={`Delete ${loop.name}`}
        onClick={() => deleteLoop(loop.id)}
      >
        <TrashIcon />
      </button>
    </div>
  );
}

/** The take itself: notes by pitch, drum hits along the bottom. */
function LoopPicture({ loop }: { loop: Loop }) {
  const notes = loop.events.filter((e) => e.kind === 'note').map((e) => e.value);
  const low = Math.min(...notes);
  const span = Math.max(1, Math.max(...notes) - low);
  return (
    <svg className="loop-picture" viewBox={`0 0 ${loop.bars * STEPS} 10`} preserveAspectRatio="none" aria-hidden="true">
      {loop.events.map((e, i) =>
        e.kind === 'note' ? (
          <rect key={i} x={e.pos} width={Math.max(0.4, e.len - 0.15)} y={6 - ((e.value - low) / span) * 5.5} height="1.4" />
        ) : (
          <rect key={i} x={e.pos} width="0.5" y="8.4" height="1.6" className="loop-hit" />
        )
      )}
    </svg>
  );
}
