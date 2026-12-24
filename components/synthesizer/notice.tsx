'use client';

import { useLingering } from '@/hooks/use-lingering';
import { dismissNotice, useNotices } from '@/lib/notice';

export function NoticeBar() {
  const shown = useLingering(useNotices(), 150);
  return (
    <div className="notice-area" role="status">
      {shown.map(({ item, leaving }) => (
        <div key={item.id} className="notice" data-leaving={leaving || undefined} inert={leaving}>
          {item.text}
          {item.action ? (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                item.action?.run();
                dismissNotice();
              }}
            >
              {item.action.label}
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
