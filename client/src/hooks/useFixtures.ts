import { useQuery } from '@tanstack/react-query';
import { Fixture } from '@shared/types';
import { fetchAllFixtures, filterFixtures, fetchTeams, FixtureFilters } from '../lib/staticApi';

/**
 * All fixtures load once from static JSON (cached by React Query);
 * filters are applied client-side via `select`, so every filter
 * combination is instant and works on static hosting.
 */
export function useFixtures(params: FixtureFilters = {}) {
  return useQuery<{ data: Fixture[]; count: number }, Error, { data: Fixture[]; count: number }>({
    queryKey: ['fixtures-all'],
    queryFn: fetchAllFixtures,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    select: all => {
      const filtered = filterFixtures(all.data, params);
      return { data: filtered, count: all.count };
    },
  });
}

export function useTeams() {
  return useQuery<{ data: any[] }>({
    queryKey: ['teams'],
    queryFn: fetchTeams,
    staleTime: 30 * 60 * 1000,
  });
}
