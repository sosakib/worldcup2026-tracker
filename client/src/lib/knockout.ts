import { Standing, Fixture } from '@shared/types';

interface ThirdPlaceEntry {
  group: string;
  team_name: string;
  team_id?: number;
  points: number;
  goal_diff: number;
  goals_for: number;
  goals_against: number;
  played: number;
}

/** Resolved team identity — name plus the id that makes status/live logic work. */
interface ResolvedTeam {
  name: string;
  id?: number;
}

const WINNER_RE = /^Winner ([A-L])$/;
const RUNNER_RE = /^Runner-up ([A-L])$/;
const BEST3_RE = /^Best 3rd \(([A-L/]+)\)$/;

function parsePool(label: string): string[] | null {
  const m = label.match(BEST3_RE);
  return m ? m[1].split('/') : null;
}

function groupHasPlayed(groupFixtures: Fixture[]): boolean {
  return groupFixtures.some(
    f => f.stage === 'group' && f.status === 'finished' && f.home_score != null
  );
}

function groupComplete(groupFixtures: Fixture[]): boolean {
  return groupFixtures.filter(
    f => f.stage === 'group' && f.status === 'finished' && f.home_score != null
  ).length >= 6;
}

function rankThirdPlaceTeams(
  standings: Record<string, Standing[]>,
  fixtures: Fixture[],
  requireComplete: boolean
): ThirdPlaceEntry[] {
  const thirds: ThirdPlaceEntry[] = [];

  for (const [group, rows] of Object.entries(standings)) {
    const gFixtures = fixtures.filter(f => f.group_name === group);
    if (requireComplete && !groupComplete(gFixtures)) continue;
    if (!requireComplete && !groupHasPlayed(gFixtures)) continue;
    const third = rows.find(r => r.position === 3);
    if (!third || third.played === 0) continue;
    thirds.push({
      group,
      team_name: third.team_name,
      team_id: third.team_id,
      points: third.points,
      goal_diff: third.goal_diff,
      goals_for: third.goals_for,
      goals_against: third.goals_against,
      played: third.played,
    });
  }

  thirds.sort((a, b) =>
    b.points - a.points ||
    b.goal_diff - a.goal_diff ||
    b.goals_for - a.goals_for ||
    a.team_name.localeCompare(b.team_name)
  );

  return thirds;
}

/**
 * Resolve "Winner X" / "Runner-up X" / "Best 3rd (pool)" to a concrete team
 * (name + id). Shows the current position holder once any match in that group
 * has been played. Returns undefined while still a genuine placeholder.
 */
function resolveLabel(
  label: string,
  standings: Record<string, Standing[]>,
  fixtures: Fixture[],
  thirdPlaceMap: Map<string, ResolvedTeam>
): ResolvedTeam | undefined {
  let m: RegExpMatchArray | null;

  m = label.match(WINNER_RE);
  if (m) {
    const group = m[1];
    const gFixtures = fixtures.filter(f => f.group_name === group);
    if (!groupHasPlayed(gFixtures)) return undefined;
    const row = standings[group]?.[0];
    if (!row || row.played === 0) return undefined;
    return { name: row.team_name, id: row.team_id };
  }

  m = label.match(RUNNER_RE);
  if (m) {
    const group = m[1];
    const gFixtures = fixtures.filter(f => f.group_name === group);
    if (!groupHasPlayed(gFixtures)) return undefined;
    const row = standings[group]?.[1];
    if (!row || row.played === 0) return undefined;
    return { name: row.team_name, id: row.team_id };
  }

  const pool = parsePool(label);
  if (pool) return thirdPlaceMap.get(label);

  return undefined;
}

/**
 * Build map from "Best 3rd (pool)" labels → resolved team (name + id).
 * Ranks current third-place teams, picks top 8 (or all available),
 * greedily assigns each to first available pool-matching slot.
 */
function buildThirdPlaceMap(
  standings: Record<string, Standing[]>,
  fixtures: Fixture[],
  knockoutMatches: any[]
): Map<string, ResolvedTeam> {
  const ranked = rankThirdPlaceTeams(standings, fixtures, false);
  const qualifying = ranked.slice(0, 8);

  const slots: { label: string; pool: string[] }[] = [];
  for (const match of knockoutMatches) {
    for (const side of ['home_team_name', 'away_team_name'] as const) {
      const label = match[side];
      if (!label) continue;
      const pool = parsePool(label);
      if (pool) slots.push({ label, pool });
    }
  }

  const result = new Map<string, ResolvedTeam>();
  const assigned = new Set<string>();

  for (const entry of qualifying) {
    for (const slot of slots) {
      if (result.has(slot.label)) continue;
      if (!slot.pool.includes(entry.group)) continue;
      if (assigned.has(entry.group)) continue;
      result.set(slot.label, { name: entry.team_name, id: entry.team_id });
      assigned.add(entry.group);
      break;
    }
  }

  return result;
}

/**
 * Resolve placeholder labels on a flat fixture array (Fixtures / Results / Match Detail).
 * Critically also populates home_team_id / away_team_id so downstream status
 * logic (hasMatchEnded, getLiveState) treats a resolved knockout fixture as a
 * real, playable match instead of a TBD placeholder.
 */
export function resolveFixtureLabels(
  fixtures: Fixture[],
  standings: Record<string, Standing[]>
): Fixture[] {
  const knockoutFixtures = fixtures.filter(f => f.stage !== 'group');
  if (knockoutFixtures.length === 0) return fixtures;

  const thirdPlaceMap = buildThirdPlaceMap(standings, fixtures, knockoutFixtures);

  return fixtures.map(f => {
    if (f.stage === 'group') return f;

    const resolved = { ...f } as any;
    let changed = false;

    const home = resolveLabel(f.home_team_name, standings, fixtures, thirdPlaceMap);
    if (home) {
      resolved.home_team_name = home.name;
      if (home.id != null) resolved.home_team_id = home.id;
      changed = true;
    }

    const away = resolveLabel(f.away_team_name, standings, fixtures, thirdPlaceMap);
    if (away) {
      resolved.away_team_name = away.name;
      if (away.id != null) resolved.away_team_id = away.id;
      changed = true;
    }

    return changed ? resolved : f;
  });
}

/**
 * Resolve knockout bracket placeholder labels to actual team names
 * based on current standings (Wall Chart bracket). Works progressively —
 * shows current position holders as soon as any group match has been played.
 */
export function resolveKnockoutTeams(
  knockout: any,
  standings: Record<string, Standing[]>,
  fixtures: Fixture[]
): any {
  if (!knockout) return knockout;

  const r32 = knockout.round_of_32 || [];
  const thirdPlaceMap = buildThirdPlaceMap(standings, fixtures, r32);

  const resolveMatch = (match: any) => {
    if (!match) return match;
    const resolved = { ...match };

    const home = resolveLabel(match.home_team_name, standings, fixtures, thirdPlaceMap);
    if (home) {
      resolved.home_team_name = home.name;
      if (home.id != null) resolved.home_team_id = home.id;
      resolved._original_home = match.home_team_name;
    }
    const away = resolveLabel(match.away_team_name, standings, fixtures, thirdPlaceMap);
    if (away) {
      resolved.away_team_name = away.name;
      if (away.id != null) resolved.away_team_id = away.id;
      resolved._original_away = match.away_team_name;
    }
    return resolved;
  };

  const resolveRound = (matches: any[]) =>
    Array.isArray(matches) ? matches.map(resolveMatch) : matches;

  return {
    ...knockout,
    round_of_32: resolveRound(knockout.round_of_32),
    round_of_16: resolveRound(knockout.round_of_16),
    quarter_finals: resolveRound(knockout.quarter_finals),
    semi_finals: resolveRound(knockout.semi_finals),
    final: knockout.final ? resolveMatch(knockout.final) : knockout.final,
    champion: knockout.champion,
  };
}
