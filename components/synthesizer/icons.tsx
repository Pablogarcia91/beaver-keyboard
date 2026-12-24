/** 16px icons. Always decorative: the button around them carries the label. */
const icon = (children: React.ReactNode) =>
  function Icon({ className }: { className?: string }) {
    return (
      <svg
        viewBox="0 0 16 16"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        {children}
      </svg>
    );
  };

export const PlayIcon = icon(<path d="M5 3.2v9.6L12.8 8z" fill="currentColor" />);
export const StopIcon = icon(<rect x="4" y="4" width="8" height="8" rx="1" fill="currentColor" />);
export const RecordIcon = icon(<circle cx="8" cy="8" r="4.5" fill="currentColor" />);
export const MinusIcon = icon(<path d="M4 8h8" />);
export const PlusIcon = icon(<path d="M4 8h8M8 4v8" />);
export const ChevronIcon = icon(<path d="m4.5 6.5 3.5 3.5 3.5-3.5" />);
export const CloseIcon = icon(<path d="m4.5 4.5 7 7m0-7-7 7" />);
export const TrashIcon = icon(<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5 5 13h6l.5-8.5" />);
export const DownloadIcon = icon(<path d="M8 2.5v7.5m0 0L5 7m3 3 3-3M3 13h10" />);
export const LinkIcon = icon(
  <path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 0 0-3.7-3.7l-.7.7M9.2 6.8a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 0 0 3.7 3.7l.7-.7" />
);
export const CheckIcon = icon(<path d="m3.5 8.5 3 3 6-7" />);
export const SunIcon = icon(
  <>
    <circle cx="8" cy="8" r="2.8" />
    <path d="M8 1.5v1M8 13.5v1M1.5 8h1M13.5 8h1M3.4 3.4l.7.7M11.9 11.9l.7.7M12.6 3.4l-.7.7M4.1 11.9l-.7.7" />
  </>
);
export const MoonIcon = icon(<path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8z" />);
export const MidiIcon = icon(
  <>
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v.01M5 8v.01M11 8v.01M5.9 5.9v.01M10.1 5.9v.01" strokeWidth="1.8" />
  </>
);
