import { useQuery } from '@tanstack/react-query';
import { Standing } from '@shared/types';
import { fetchStandings, fetchWallChart } from '../lib/staticApi';

export function useStandings() {
  return useQuery<{ data: Record<string, Standing[]> }>({
    queryKey: ['standings'],
    queryFn: fetchStandings,
    staleTime: 30 * 60 * 1000,
  });
}

export function useWallChart() {
  return useQuery({
    queryKey: ['wallchart'],
    queryFn: fetchWallChart,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 4 * 60 * 1000,   // live sync for the flowchart
    refetchOnWindowFocus: true,
  });
}
