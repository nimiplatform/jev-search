import { useEffect } from 'react';

export const APP_TITLE = 'Jev Search — Picks where to search. Ranks what comes back.';

/** Browser history can retain page titles, so keep the search text out of them. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
