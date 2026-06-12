import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Fixture } from '@shared/types';
import { fetchAllFixtures } from '../lib/staticApi';
import { hasMatchEnded } from '../lib/liveMatch';

const POLL_MS = 5 * 60_000;

/**
 * Finished matches for the Results page, newest first.
 *
 * Shares the 'fixtures-all' cache with the rest of the app, but adds a
 * 5-minute poll while mounted so results landing mid-session appear without
 * a reload (scoreSync's TTL is shorter than this interval, so each poll
 * really refetches the score API). Matches that finish during the session
 * are reported in `newIds` so the UI can highlight them.
 */
export function useResults() {
  const query = useQuery({
    queryKey: ['fixtures-all'],
    queryFn: fetchAllFixtures,
    staleTime: 30 * 60 * 1000,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });

  const fixtures: Fixture[] = query.data?.data ?? [];

  const finished = useMemo(
    () =>
      fixtures
        .filter(f => hasMatchEnded(f))
        .sort((a, b) => (b.match_date ?? '').localeCompare(a.match_date ?? '')),
    [fixtures]
  );

  // First successful load seeds the baseline; anything finishing after that
  // (via polling) is "new" for the rest of the session.
  const seenIds = useRef<Set<number> | null>(null);
  const [newIds, setNewIds] = useState<ReadonlySet<number>>(new Set());

  useEffect(() => {
    if (!query.isSuccess) return;
    const ids = new Set(finished.map(f => f.id));
    if (seenIds.current === null) {
      seenIds.current = ids;
      return;
    }
    const fresh = [...ids].filter(id => !seenIds.current!.has(id));
    if (fresh.length > 0) {
      fresh.forEach(id => seenIds.current!.add(id));
      setNewIds(prev => new Set([...prev, ...fresh]));
    }
  }, [finished, query.isSuccess]);

  return { finished, newIds, isLoading: query.isLoading, isError: query.isError };
}
