import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Fixture } from '@shared/types';
import { fetchAllFixtures } from '../lib/staticApi';
import { hasMatchEnded } from '../lib/liveMatch';
import { getSyncStatus, ScoreSyncStatus } from '../lib/scoreSync';

const POLL_MS = 4 * 60_000;

export function useResults() {
  const query = useQuery({
    queryKey: ['fixtures-all'],
    queryFn: fetchAllFixtures,
    staleTime: 2 * 60 * 1000,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnMount: 'always' as const,
    refetchOnWindowFocus: true,
  });

  // The `?? []` fallback used to live outside useMemo, handing it a fresh
  // array literal as a dependency on every render where data hasn't loaded
  // yet — defeating the memoization it was meant to provide. Depending on
  // `query.data` directly (a stable reference once loaded) fixes that.
  const finished = useMemo(() => {
    const fixtures: Fixture[] = query.data?.data ?? [];
    return fixtures
      .filter(f => hasMatchEnded(f))
      .sort((a, b) => (b.match_date ?? '').localeCompare(a.match_date ?? ''));
  }, [query.data]);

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

  const syncStatus: ScoreSyncStatus = query.isSuccess ? getSyncStatus() : 'stale';

  return { finished, newIds, isLoading: query.isLoading, isError: query.isError, syncStatus };
}
