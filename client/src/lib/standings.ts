import { Fixture, Standing } from '@shared/types';

/**
 * Client-side standings computation.
 *
 * The static standings.json / wallchart.json are exported before the
 * tournament and never updated, so every counter is zero (and the `form`
 * strings are placeholder junk). Real results arrive via the score overlay
 * on fixtures (scoreSync.ts), so the group tables are recomputed here from
 * finished group-stage fixtures instead of trusting the static counters.
 */

interface Tally {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  form: string;
}

function emptyTally(): Tally {
  return { played: 0, won: 0, drawn: 0, lost: 0, goals_for: 0, goals_against: 0, form: '' };
}

function keyFor(teamId: number | undefined, teamName: string): string {
  return teamId != null ? `id:${teamId}` : `name:${teamName.toLowerCase()}`;
}

/**
 * Recompute every group table from finished group fixtures. Returns new
 * Standing rows sorted by points, goal difference, goals for, then name,
 * with positions reassigned. Static counters and form are discarded.
 */
export function recomputeStandings(
  base: Record<string, Standing[]>,
  fixtures: Fixture[]
): Record<string, Standing[]> {
  const tallies = new Map<string, Tally>();

  const played = fixtures
    .filter(f =>
      f.stage === 'group' &&
      f.status === 'finished' &&
      f.home_score != null &&
      f.away_score != null
    )
    // Chronological order so form strings read oldest -> newest
    .sort((a, b) => (a.match_date ?? '').localeCompare(b.match_date ?? ''));

  for (const f of played) {
    const hk = keyFor(f.home_team_id, f.home_team_name);
    const ak = keyFor(f.away_team_id, f.away_team_name);
    const home = tallies.get(hk) ?? emptyTally();
    const away = tallies.get(ak) ?? emptyTally();

    home.played++; away.played++;
    home.goals_for += f.home_score!; home.goals_against += f.away_score!;
    away.goals_for += f.away_score!; away.goals_against += f.home_score!;

    if (f.home_score! > f.away_score!) {
      home.won++; away.lost++; home.form += 'W'; away.form += 'L';
    } else if (f.home_score! < f.away_score!) {
      away.won++; home.lost++; home.form += 'L'; away.form += 'W';
    } else {
      home.drawn++; away.drawn++; home.form += 'D'; away.form += 'D';
    }

    tallies.set(hk, home);
    tallies.set(ak, away);
  }

  const out: Record<string, Standing[]> = {};
  for (const [group, rows] of Object.entries(base)) {
    const rebuilt = rows.map(row => {
      const t =
        tallies.get(keyFor(row.team_id, row.team_name)) ??
        tallies.get(`name:${row.team_name.toLowerCase()}`) ??
        emptyTally();
      return {
        ...row,
        played: t.played,
        won: t.won,
        drawn: t.drawn,
        lost: t.lost,
        goals_for: t.goals_for,
        goals_against: t.goals_against,
        goal_diff: t.goals_for - t.goals_against,
        points: t.won * 3 + t.drawn,
        form: t.form,
      };
    });

    rebuilt.sort((a, b) =>
      b.points - a.points ||
      b.goal_diff - a.goal_diff ||
      b.goals_for - a.goals_for ||
      a.team_name.localeCompare(b.team_name)
    );
    rebuilt.forEach((row, i) => { row.position = i + 1; });
    out[group] = rebuilt;
  }
  return out;
}
