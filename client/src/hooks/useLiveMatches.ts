import { useEffect, useState } from 'react';
import { Fixture } from '@shared/types';
import { LiveMatchData, getLiveMap, getLiveState, nowMs } from '../lib/liveMatch';

const SECOND_HALF_END_MS = 111 * 60_000;

/**
 * Live state for a fixture list. Recomputes every 30s, but only while at
 * least one fixture is inside its live window - otherwise the interval is
 * not armed at all (no idle work, no wasted polling).
 */
export function useLiveMatches(fixtures: Fixture[]): Map<number, LiveMatchData> {
  const [tick, setTick] = useState(0);

  const anyCandidate = fixtures.some(f => {
    if (!f.match_date || !f.home_team_id) return false;
    const delta = nowMs() - Date.parse(f.match_date);
    return delta >= -60_000 && delta <= SECOND_HALF_END_MS;
  });

  useEffect(() => {
    if (!anyCandidate) return;
    const id = setInterval(() => setTick(t => t + 1), 30_000);
    return () => clearInterval(id);
  }, [anyCandidate]);

  void tick; // recompute trigger
  return getLiveMap(fixtures);
}

/**
 * Live state for one fixture (match detail). Faster cadence: the clock and
 * event feed re-derive every 20s while in play; interval cleared otherwise.
 */
export function useLiveMatch(fixture: Fixture | undefined): LiveMatchData | null {
  const [tick, setTick] = useState(0);
  const live = fixture ? getLiveState(fixture) : null;
  const inWindow = !!live;

  useEffect(() => {
    if (!inWindow) return;
    const id = setInterval(() => setTick(t => t + 1), 20_000);
    return () => clearInterval(id);
  }, [inWindow]);

  void tick;
  return live;
}
