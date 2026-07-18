import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Fixture } from '@shared/types';
import { fetchAllFixtures } from '../lib/staticApi';
import { ROUNDS, ROUND_INDEX, RoundKey } from '../lib/bracketTreeLayout';

export interface KnockoutRound {
  key: RoundKey;
  fixtures: Fixture[];   // sorted by match_number; index in array = bracket slot
}

export interface KnockoutBracketData {
  rounds: KnockoutRound[];
  champion: string | undefined;
  /** team name → Set of fixture ids the team has appeared in */
  teamFixtureIds: Map<string, Set<number>>;
  /** fixture id → { roundIdx, slotIdx } */
  fixtureSlot: Map<number, { roundIdx: number; slotIdx: number }>;
  /** official match_number → Fixture, for adjacency-graph lookups */
  byMatchNumber: Map<number, Fixture>;
  isLoading: boolean;
  isError: boolean;
}

const KNOCKOUT_STAGES = new Set<string>([
  'round_of_32', 'round_of_16', 'quarter', 'semi', 'third_place', 'final',
]);

export function useKnockoutFixtures(): KnockoutBracketData {
  const { data, isLoading, isError } = useQuery<{ data: Fixture[] }>({
    queryKey: ['fixtures-all'],
    queryFn: fetchAllFixtures,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 4 * 60 * 1000,   // live poll — keeps the flowchart in sync
    refetchOnWindowFocus: true,
  });

  return useMemo(() => {
    const empty: KnockoutBracketData = {
      rounds: [],
      champion: undefined,
      teamFixtureIds: new Map(),
      fixtureSlot: new Map(),
      byMatchNumber: new Map(),
      isLoading,
      isError,
    };
    if (!data?.data) return empty;

    const knockout = data.data.filter(f => KNOCKOUT_STAGES.has(f.stage));

    // Group by round, sort each round by match_number (bracket slot order).
    const byRound = new Map<RoundKey, Fixture[]>();
    for (const rk of ROUNDS) byRound.set(rk, []);
    for (const f of knockout) {
      const rk = f.stage as RoundKey;
      if (byRound.has(rk)) byRound.get(rk)!.push(f);
    }
    for (const rk of ROUNDS) {
      byRound.get(rk)!.sort((a, b) => (a.match_number ?? 0) - (b.match_number ?? 0));
    }

    const rounds: KnockoutRound[] = ROUNDS.map(rk => ({
      key: rk,
      fixtures: byRound.get(rk)!,
    }));

    // Build team→fixture and fixture→slot look-up tables.
    const teamFixtureIds = new Map<string, Set<number>>();
    const fixtureSlot = new Map<number, { roundIdx: number; slotIdx: number }>();

    const addTeam = (name: string, id: number) => {
      if (!name || name === 'TBD') return;
      if (!teamFixtureIds.has(name)) teamFixtureIds.set(name, new Set());
      teamFixtureIds.get(name)!.add(id);
    };

    for (const round of rounds) {
      const roundIdx = ROUND_INDEX[round.key];
      round.fixtures.forEach((f, slotIdx) => {
        fixtureSlot.set(f.id, { roundIdx, slotIdx });
        addTeam(f.home_team_name, f.id);
        addTeam(f.away_team_name, f.id);
      });
    }

    // Third place lives outside the championship-path `rounds` grouping
    // (its stage key isn't a RoundKey) but must still participate in
    // hover-journey highlighting, so its teams join the lookup here.
    for (const f of knockout) {
      if (f.stage === 'third_place') {
        addTeam(f.home_team_name, f.id);
        addTeam(f.away_team_name, f.id);
      }
    }

    // Champion = winner_name of the Final fixture, if decided.
    const finalFixture = rounds.find(r => r.key === 'final')?.fixtures[0];
    const champion = finalFixture?.winner_name ?? undefined;

    const byMatchNumber = new Map<number, Fixture>();
    for (const f of knockout) {
      if (f.match_number != null) byMatchNumber.set(f.match_number, f);
    }

    return { rounds, champion, teamFixtureIds, fixtureSlot, byMatchNumber, isLoading, isError };
  }, [data, isLoading, isError]);
}
