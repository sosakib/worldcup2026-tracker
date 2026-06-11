import { Fixture } from '@shared/types';

/**
 * Live match data layer.
 *
 * The deployed site is static and the Zafronix live feed is not available
 * yet, so live state comes from a deterministic SIMULATION keyed to the real
 * schedule: a match "goes live" at its actual kickoff, the score and events
 * evolve minute by minute (seeded by fixture id - identical for every
 * visitor and across polls), holds FT for two hours, then the card reverts
 * to its normal upcoming/neutral display. No fake history is persisted.
 *
 * Swap in the real feed later by setting VITE_LIVE_API_URL and implementing
 * fetchRemoteLive() against it; everything downstream consumes LiveMatchData.
 */

export type LivePhase = 'first_half' | 'halftime' | 'second_half' | 'finished';

export interface LiveEvent {
  minute: number;
  type: 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'kickoff' | 'halftime' | 'fulltime';
  team: 'home' | 'away' | 'none';
  description: string;
}

export interface LiveStatsData {
  possession: { home: number; away: number };
  shots: { home: number; away: number };
  shotsOnTarget: { home: number; away: number };
  corners: { home: number; away: number };
}

export interface LiveMatchData {
  fixtureId: number;
  phase: LivePhase;
  /** Display clock, e.g. "34'", "45+2'", "HT", "78'", "FT" */
  clock: string;
  elapsed: number;
  homeScore: number;
  awayScore: number;
  scorers: { minute: number; player: string; team: 'home' | 'away' }[];
  events: LiveEvent[];
  stats: LiveStatsData;
  simulated: boolean;
}

// ── Deterministic PRNG (mulberry32) ─────────────────────────────────────────
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Neutral international surname pool for simulated scorers/cards
const SURNAMES = [
  'Silva', 'Hernández', 'Müller', 'Tanaka', 'Johnson', 'Mensah', 'Rossi',
  'Kowalski', 'Andersen', 'Petrov', 'García', 'Kim', 'Diallo', 'Costa',
  'Novak', 'Yamamoto', 'Okafor', 'Larsson', 'Moreau', 'Santos', 'Ali',
  'Fernández', 'Dubois', 'Eriksen', 'Mbeki', 'Park', 'Romero', 'Haddad',
];

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Match timeline in real minutes since kickoff */
const FIRST_HALF_END = 47;   // 45' + ~2' stoppage
const HALFTIME_END = 62;     // 15' break
const SECOND_HALF_END = 111; // 45' + ~4' stoppage
const FT_DISPLAY_WINDOW = 120; // keep FT card state for 2h after the end

export const LIVE_WINDOW_MS = (SECOND_HALF_END + FT_DISPLAY_WINDOW) * 60_000;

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

/** Pre-planned full-match script, deterministic per fixture */
function planMatch(fixture: Fixture) {
  const rng = mulberry32(fixture.id * 2654435761);
  const goalCount = pick(rng, [0, 1, 1, 2, 2, 2, 3, 3, 4]);
  const goals = Array.from({ length: goalCount }, () => ({
    minute: 1 + Math.floor(rng() * 90),
    team: (rng() < 0.5 ? 'home' : 'away') as 'home' | 'away',
    player: `${String.fromCharCode(65 + Math.floor(rng() * 26))}. ${pick(rng, SURNAMES)}`,
  })).sort((a, b) => a.minute - b.minute);

  const cardCount = pick(rng, [1, 2, 2, 3, 3, 4]);
  const cards = Array.from({ length: cardCount }, () => ({
    minute: 5 + Math.floor(rng() * 85),
    team: (rng() < 0.5 ? 'home' : 'away') as 'home' | 'away',
    player: `${String.fromCharCode(65 + Math.floor(rng() * 26))}. ${pick(rng, SURNAMES)}`,
    red: rng() < 0.08,
  })).sort((a, b) => a.minute - b.minute);

  const subs = [58 + Math.floor(rng() * 12), 70 + Math.floor(rng() * 15)].map(minute => ({
    minute,
    team: (rng() < 0.5 ? 'home' : 'away') as 'home' | 'away',
  }));

  const basePossession = 42 + Math.floor(rng() * 17); // 42-58 home
  return { goals, cards, subs, basePossession };
}

/** Convert real elapsed wall-minutes to the displayed match minute + phase */
function matchClock(wallMin: number): { phase: LivePhase; minute: number; clock: string } {
  if (wallMin < FIRST_HALF_END) {
    const m = Math.min(45, Math.floor(wallMin) + 1);
    const clock = wallMin >= 45 ? `45+${Math.floor(wallMin - 44)}'` : `${m}'`;
    return { phase: 'first_half', minute: Math.min(45, Math.floor(wallMin) + 1), clock };
  }
  if (wallMin < HALFTIME_END) return { phase: 'halftime', minute: 45, clock: 'HT' };
  if (wallMin < SECOND_HALF_END) {
    const played = 46 + Math.floor(wallMin - HALFTIME_END);
    const clock = played > 90 ? `90+${played - 90}'` : `${played}'`;
    return { phase: 'second_half', minute: Math.min(90, played), clock };
  }
  return { phase: 'finished', minute: 90, clock: 'FT' };
}

/**
 * Live state for one fixture at `now`, or null when outside the live window
 * (upcoming, or FT display window expired).
 */
export function getLiveState(fixture: Fixture, now = nowMs()): LiveMatchData | null {
  if (!fixture.match_date) return null;
  // Knockout placeholders (TBD vs TBD) never go live
  if (!fixture.home_team_id || !fixture.away_team_id) return null;

  const kickoff = Date.parse(fixture.match_date);
  const wallMin = (now - kickoff) / 60_000;
  if (wallMin < 0 || wallMin > SECOND_HALF_END + FT_DISPLAY_WINDOW) return null;

  const { phase, minute, clock } = matchClock(Math.min(wallMin, SECOND_HALF_END));
  const plan = planMatch(fixture);

  const visibleGoals = plan.goals.filter(g => g.minute <= minute);
  const homeScore = visibleGoals.filter(g => g.team === 'home').length;
  const awayScore = visibleGoals.filter(g => g.team === 'away').length;

  const events: LiveEvent[] = [
    { minute: 1, type: 'kickoff', team: 'none', description: 'Kickoff' },
    ...visibleGoals.map(g => ({
      minute: g.minute, type: 'goal' as const, team: g.team,
      description: `Goal! ${g.player}`,
    })),
    ...plan.cards.filter(c => c.minute <= minute).map(c => ({
      minute: c.minute,
      type: (c.red ? 'red_card' : 'yellow_card') as LiveEvent['type'],
      team: c.team,
      description: `${c.red ? 'Red' : 'Yellow'} card  ${c.player}`,
    })),
    ...plan.subs.filter(s => s.minute <= minute).map(s => ({
      minute: s.minute, type: 'substitution' as const, team: s.team,
      description: 'Substitution',
    })),
  ];
  if (phase !== 'first_half') {
    events.push({ minute: 45, type: 'halftime', team: 'none', description: 'Half-time' });
  }
  if (phase === 'finished') {
    events.push({ minute: 90, type: 'fulltime', team: 'none', description: 'Full-time' });
  }
  events.sort((a, b) => b.minute - a.minute); // newest first

  // Stats drift smoothly with the clock, seeded per fixture
  const progress = minute / 90;
  const shotsTotal = Math.round(4 + progress * 18);
  const homeShotShare = plan.basePossession / 100;
  const shotsHome = Math.round(shotsTotal * homeShotShare);
  const stats: LiveStatsData = {
    possession: { home: plan.basePossession, away: 100 - plan.basePossession },
    shots: { home: shotsHome, away: shotsTotal - shotsHome },
    shotsOnTarget: {
      home: homeScore + Math.round(shotsHome * 0.3),
      away: awayScore + Math.round((shotsTotal - shotsHome) * 0.3),
    },
    corners: {
      home: Math.round(progress * 6 * homeShotShare * 2) ,
      away: Math.round(progress * 5 * (1 - homeShotShare) * 2),
    },
  };

  return {
    fixtureId: fixture.id,
    phase,
    clock,
    elapsed: minute,
    homeScore,
    awayScore,
    scorers: visibleGoals.map(g => ({ minute: g.minute, player: g.player, team: g.team })),
    events,
    stats,
    simulated: true,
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
  return !!live && live.phase !== 'finished';
}
