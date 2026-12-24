'use client';

import { useState } from 'react';
import { notify } from '@/lib/notice';
import { DownloadIcon } from './icons';

interface DownloadButtonProps {
  label: string;
  className: string;
  onDownload: () => Promise<void>;
  children?: React.ReactNode;
}

/** Rendering takes a moment; don't let a second click start it again. */
export function DownloadButton({ label, className, onDownload, children }: DownloadButtonProps) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      aria-busy={busy}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await onDownload();
        } catch {
          notify('The audio file couldn’t be made. Try again with fewer loops.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <DownloadIcon />
      {children}
    </button>
  );
}
