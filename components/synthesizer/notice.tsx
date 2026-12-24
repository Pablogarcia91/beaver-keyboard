'use client';

import { dismissNotice, useNotice } from '@/lib/notice';

export function NoticeBar() {
  const notice = useNotice();
  return (
    <div className="notice-area" role="status">
      {notice ? (
        <div key={notice.id} className="notice">
          {notice.text}
          {notice.action ? (
            <button
              type="button"
              className="text-button"
              onClick={() => {
                notice.action?.run();
                dismissNotice();
              }}
            >
              {notice.action.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
