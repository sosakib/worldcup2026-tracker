import { Fixture } from '@shared/types';

/**
 * Live match status layer.
 *
 * The deployed site is static and no live score feed is wired up yet, so
 * this only derives match STATUS (in-play / clock) from the scheduled
 * kickoff time - it never fabricates a score, scorers, or events. Real
 * scores come solely from fixture.home_score / fixture.away_score once a
 * future data sync populates them.
 *
 * Swap in a real feed later by setting VITE_LIVE_API_URL and implementing
 * fetchRemoteLive() against it; everything downstream consumes LiveMatchData.
 */

export type LivePhase = 'first_half' | 'halftime' | 'second_half';

export interface LiveMatchData {
  fixtureId: number;
  phase: LivePhase;
  /** Display clock, e.g. "34'", "45+2'", "HT", "78'" */
  clock: string;
  elapsed: number;
}

/** Match timeline in real minutes since kickoff */
const FIRST_HALF_END = 47;   // 45' + ~2' stoppage
const HALFTIME_END = 62;     // 15' break
const SECOND_HALF_END = 111; // 45' + ~4' stoppage

/** Optional time override for testing: ?simNow=2026-06-12T19:30:00Z */
export function nowMs(): number {
  try {
    const p = new URLSearchParams(window.location.search).get('simNow');
    if (p) {
      const t = Date.parse(p);
      if (!Number.isNaN(t)) return t;
    }
  } catch { /* SSR/capture safety */ }
  return Date.now();
}

/** Convert real elapsed wall-minutes to the displayed match minute + phase */
function matchClock(wallMin: number): { phase: LivePhase; minute: number; clock: string } {
  if (wallMin < FIRST_HALF_END) {
    const m = Math.min(45, Math.floor(wallMin) + 1);
    const clock = wallMin >= 45 ? `45+${Math.floor(wallMin - 44)}'` : `${m}'`;
    return { phase: 'first_half', minute: m, clock };
  }
  if (wallMin < HALFTIME_END) return { phase: 'halftime', minute: 45, clock: 'HT' };
  const played = 46 + Math.floor(wallMin - HALFTIME_END);
  const clock = played > 90 ? `90+${played - 90}'` : `${played}'`;
  return { phase: 'second_half', minute: Math.min(90, played), clock };
}

/**
 * Live state for one fixture at `now`, or null when outside the live window
 * (upcoming, or the match's normal playing time has elapsed).
 */
export function getLiveState(fixture: Fixture, now = nowMs()): LiveMatchData | null {
  // Data-flagged terminal states win over the wall clock; without this a
  // match the score API already marked finished would render in the Live
  // rail AND the archive while inside its scheduled window.
  if (fixture.status === 'finished' || fixture.status === 'postponed') return null;
  if (!fixture.match_date) return null;
  // Knockout placeholders (TBD vs TBD) never go live
  if (!fixture.home_team_id || !fixture.away_team_id) return null;

  const kickoff = Date.parse(fixture.match_date);
  const wallMin = (now - kickoff) / 60_000;
  if (wallMin < 0 || wallMin >= SECOND_HALF_END) return null;

  const { phase, minute, clock } = matchClock(wallMin);

  return {
    fixtureId: fixture.id,
    phase,
    clock,
    elapsed: minute,
  };
}

/** Live states for a list of fixtures (skips non-candidates cheaply) */
export function getLiveMap(fixtures: Fixture[], now = nowMs()): Map<number, LiveMatchData> {
  const map = new Map<number, LiveMatchData>();
  for (const f of fixtures) {
    const live = getLiveState(f, now);
    if (live) map.set(f.id, live);
  }
  return map;
}

/** True while the match is actually in play (badge-worthy) */
export function isInPlay(live: LiveMatchData | null | undefined): boolean {
  return !!live;
}

/**
 * True once a fixture has concluded: either the data marks it finished, or
 * its scheduled playing time has fully elapsed (time-based full time). The
 * score may still be unknown until a data sync writes home_score/away_score.
 */
export function hasMatchEnded(fixture: Fixture, now = nowMs()): boolean {
  if (fixture.status === 'finished') return true;
  if (fixture.status === 'postponed') return false;
  if (!fixture.match_date) return false;
  // Knockout placeholders (TBD vs TBD) can't have been played
  if (!fixture.home_team_id || !fixture.away_team_id) return false;
  return (now - Date.parse(fixture.match_date)) / 60_000 >= SECOND_HALF_END;
}
