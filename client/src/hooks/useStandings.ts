import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Standing } from '@shared/types';

export function useStandings() {
  return useQuery<{ data: Record<string, Standing[]> }>({
    queryKey: ['standings'],
    queryFn: async () => {
      const { data } = await axios.get('/api/standings');
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useWallChart() {
  return useQuery({
    queryKey: ['wallchart'],
    queryFn: async () => {
      const { data } = await axios.get('/api/wallchart');
      return data;
    },
    staleTime: 2 * 60 * 1000,
  });
}
