'use client';

import { useState } from 'react';
import { shareSong } from '@/lib/actions';
import { downloadMix } from '@/lib/audio/render';
import { Dialog } from './dialog';
import { DownloadButton } from './download-button';
import { IconSwap } from './icon-swap';
import { CheckIcon, LinkIcon } from './icons';

export function ShareDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  return (
    <Dialog open={open} title="Share your song" onClose={onClose}>
      <div className="share-row">
        <div>
          <h3>Link</h3>
          <p className="dialog-text">Opens your beat, melody and sound. Recorded loops stay with you.</p>
        </div>
        <button
          type="button"
          className="key-button"
          onClick={async () => {
            if (!(await shareSong())) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          <IconSwap on={copied} a={<LinkIcon />} b={<CheckIcon />} />
          <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
        </button>
      </div>
      <div className="share-row">
        <div>
          <h3>Audio</h3>
          <p className="dialog-text">A WAV of everything that’s on, loops included. It repeats without a gap.</p>
        </div>
        <DownloadButton className="key-button" label="Download" onDownload={downloadMix}>
          Download
        </DownloadButton>
      </div>
    </Dialog>
  );
}
