import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Fixture } from '@shared/types';

interface FixturesParams {
  group?: string;
  team_id?: number;
  date?: string;
  stage?: string;
}

export function useFixtures(params: FixturesParams = {}) {
  return useQuery<{ data: Fixture[]; count: number }>({
    queryKey: ['fixtures', params],
    queryFn: async () => {
      const { data } = await axios.get('/api/fixtures', { params });
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useTeams() {
  return useQuery<{ data: any[] }>({
    queryKey: ['teams'],
    queryFn: async () => {
      const { data } = await axios.get('/api/teams');
      return data;
    },
    staleTime: 30 * 60 * 1000,
  });
}
