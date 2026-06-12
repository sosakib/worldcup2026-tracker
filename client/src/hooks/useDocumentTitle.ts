import { useEffect } from 'react';

const BASE_TITLE = 'FIFA World Cup 2026';

/** Per-page document title: "Results | FIFA World Cup 2026" */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${BASE_TITLE}` : BASE_TITLE;
    return () => { document.title = BASE_TITLE; };
  }, [title]);
}
