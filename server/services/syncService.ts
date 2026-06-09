import db from '../database/db';
import { worldCupApi } from './worldcupApiService';
import { zafronix } from './zafronixService';

const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

function getConfig(key: string): string | null {
  const row = db.prepare('SELECT value FROM config WHERE key = ?').get(key) as any;
  return row?.value ?? null;
}

function setConfig(key: string, value: string) {
  db.prepare("INSERT OR REPLACE INTO config (key, value, updated_at) VALUES (?, ?, datetime('now'))").run(key, value);
}

function logSync(type: string, status: string, records = 0, error?: string) {
  db.prepare(
    'INSERT INTO sync_log (sync_type, status, records_updated, error_message) VALUES (?, ?, ?, ?)'
  ).run(type, status, records, error || null);
}

function normalizeTeamName(raw: any): string {
  if (!raw) return 'TBD';
  if (typeof raw === 'string') return raw;
  return raw.name || raw.team_name || String(raw);
}

function normalizeFixtureStatus(raw: string): string {
  if (!raw) return 'upcoming';
  const s = raw.toLowerCase();
  if (s.includes('live') || s.includes('progress') || s === 'ht') return 'live';
  if (s.includes('finish') || s.includes('ft') || s === 'aet' || s === 'pen') return 'finished';
  if (s.includes('postpone') || s.includes('cancel')) return 'postponed';
  return 'upcoming';
}

function normalizeStage(raw: string): string {
  if (!raw) return 'group';
  const s = raw.toLowerCase();
  if (s.includes('final') && !s.includes('semi') && !s.includes('quarter')) return 'final';
  if (s.includes('semi')) return 'semi';
  if (s.includes('quarter')) return 'quarter';
  if (s.includes('16')) return 'round_of_16';
  if (s.includes('32')) return 'round_of_32';
  return 'group';
}

async function buildTeamGroupMap(): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  for (const group of GROUPS) {
    try {
      const data = await worldCupApi.getStandings(group);
      const rows = Array.isArray(data) ? data : data?.value || data?.data || [];
      for (const row of rows) {
        const teamId = row.team?.id || row.team_id;
        if (teamId) map.set(teamId, group);
      }
    } catch {}
  }
  return map;
}

export async function syncFixtures(): Promise<number> {
  try {
    const teamGroupMap = await buildTeamGroupMap();

    const data = await worldCupApi.getAllFixtures();
    const fixtures = Array.isArray(data) ? data : data?.value || data?.data || data?.fixtures || [];

    if (!fixtures.length) {
      logSync('fixtures', 'success', 0);
      return 0;
    }

    const upsert = db.prepare(`
      INSERT INTO fixtures (id, home_team_id, away_team_id, home_team_name, away_team_name,
        home_score, away_score, status, stage, group_name, match_date, venue, city,
        match_id_external, last_synced)
      VALUES (@id, @home_team_id, @away_team_id, @home_team_name, @away_team_name,
        @home_score, @away_score, @status, @stage, @group_name, @match_date, @venue, @city,
        @match_id_external, datetime('now'))
      ON CONFLICT(match_id_external) DO UPDATE SET
        home_score = excluded.home_score,
        away_score = excluded.away_score,
        status = excluded.status,
        match_date = excluded.match_date,
        last_synced = datetime('now')
    `);

    const insertMany = db.transaction((items: any[]) => {
      let count = 0;
      for (const f of items) {
        try {
          const externalId = String(f.id || f.match_id || f.fixture_id);
          const homeId: number | null = f.home?.id || f.home_team_id || null;
          const awayId: number | null = f.away?.id || f.away_team_id || null;
          const groupName = f.group || f.group_name ||
            (homeId ? teamGroupMap.get(homeId) : null) ||
            (awayId ? teamGroupMap.get(awayId) : null) || null;

          let matchDate = f.match_date || f.datetime || null;
          if (!matchDate && f.date) {
            const time = f.time || '00:00:00';
            matchDate = `${f.date}T${time}Z`;
          }

          const locationParts = (f.location || '').split(',');
          const venue = locationParts[0]?.trim() || f.venue || f.stadium || null;
          const city = locationParts.slice(1).join(',').trim() || f.city || null;

          const stage = normalizeStage(
            f.stage || f.match_type ||
            (groupName ? 'group' : (f.round === '1' ? 'group' : f.round || ''))
          );

          upsert.run({
            id: f.id || null,
            home_team_id: homeId,
            away_team_id: awayId,
            home_team_name: normalizeTeamName(f.home || f.home_team || f.home_team_name),
            away_team_name: normalizeTeamName(f.away || f.away_team || f.away_team_name),
            home_score: f.home_score ?? f.score?.home ?? null,
            away_score: f.away_score ?? f.score?.away ?? null,
            status: normalizeFixtureStatus(f.status || f.match_status || 'upcoming'),
            stage,
            group_name: groupName,
            match_date: matchDate,
            venue,
            city,
            match_id_external: externalId,
          });
          count++;
        } catch {}
      }
      return count;
    });

    const count = insertMany(fixtures);
    logSync('fixtures', 'success', count);
    upsertTeamsFromFixtures(fixtures, teamGroupMap);
    return count;
  } catch (err: any) {
    logSync('fixtures', 'error', 0, err.message);
    return 0;
  }
}

function upsertTeamsFromFixtures(fixtures: any[], teamGroupMap: Map<number, string>) {
  const upsert = db.prepare(`
    INSERT OR IGNORE INTO teams (id, name, group_name)
    VALUES (@id, @name, @group_name)
  `);
  const seen = new Set<number>();
  const insertMany = db.transaction((items: any[]) => {
    for (const f of items) {
      for (const side of [f.home, f.away]) {
        if (side?.id && !seen.has(side.id)) {
          seen.add(side.id);
          upsert.run({ id: side.id, name: side.name, group_name: teamGroupMap.get(side.id) || null });
        }
      }
    }
  });
  insertMany(fixtures);
}

/**
 * Sync standings from Zafronix 2026 tournament data.
 * teams[].groupStage has the standings data.
 */
export async function syncStandings(): Promise<number> {
  let total = 0;

  try {
    const tournament = await zafronix.getTournament(2026);
    const teams: any[] = tournament?.teams || [];

    if (!teams.length) {
      console.warn('[Sync] Zafronix returned 0 teams for 2026');
      logSync('standings', 'success', 0);
      return 0;
    }

    // Group teams by group letter
    const byGroup = new Map<string, any[]>();
    for (const team of teams) {
      const group = team.groupStage?.group;
      if (group) {
        if (!byGroup.has(group)) byGroup.set(group, []);
        byGroup.get(group)!.push(team);
      }
    }

    for (const [group, groupTeams] of byGroup) {
      db.prepare('DELETE FROM standings WHERE group_name = ?').run(group);

      const insert = db.prepare(`
        INSERT INTO standings (group_name, team_id, team_name, played, won, drawn, lost,
          goals_for, goals_against, goal_diff, points, form, position, updated_at)
        VALUES (@group_name, @team_id, @team_name, @played, @won, @drawn, @lost,
          @goals_for, @goals_against, @goal_diff, @points, @form, @position, datetime('now'))
      `);

      const sorted = [...groupTeams].sort((a, b) =>
        (b.groupStage?.points || 0) - (a.groupStage?.points || 0)
      );

      const insertGroup = db.transaction((items: any[]) => {
        items.forEach((team, idx) => {
          const gs = team.groupStage || {};
          insert.run({
            group_name: group,
            team_id: null,
            team_name: team.name,
            played: gs.played || 0,
            won: gs.won || 0,
            drawn: gs.drawn || 0,
            lost: gs.lost || 0,
            goals_for: gs.goalsFor || 0,
            goals_against: gs.goalsAgainst || 0,
            goal_diff: (gs.goalsFor || 0) - (gs.goalsAgainst || 0),
            points: gs.points || 0,
            form: null,
            position: gs.position ?? idx + 1,
          });
        });
      });

      insertGroup(sorted);
      total += sorted.length;
    }

    // Enrich teams table with Zafronix metadata
    upsertTeamsFromZafronix(teams);

    logSync('standings', 'success', total);
  } catch (err: any) {
    console.warn('[Sync] Zafronix standings failed:', err.message);
    logSync('standings', 'error', 0, err.message);
  }

  return total;
}

function upsertTeamsFromZafronix(teams: any[]) {
  // Add columns if missing
  for (const col of ['iso_code TEXT', 'flag_url TEXT', 'logo_url TEXT', 'stadium_url TEXT', 'short_name TEXT', 'confederation TEXT']) {
    try { db.prepare(`ALTER TABLE teams ADD COLUMN ${col}`).run(); } catch {}
  }
  try {
    db.prepare('CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_name ON teams(name)').run();
  } catch {}

  const upsert = db.prepare(`
    INSERT INTO teams (name, short_name, iso_code, flag_url, group_name, confederation)
    VALUES (@name, @short_name, @iso_code, @flag_url, @group_name, @confederation)
    ON CONFLICT(name) DO UPDATE SET
      iso_code = excluded.iso_code,
      flag_url = excluded.flag_url,
      group_name = COALESCE(excluded.group_name, teams.group_name),
      confederation = excluded.confederation,
      short_name = COALESCE(excluded.short_name, teams.short_name)
  `);

  const insertAll = db.transaction((items: any[]) => {
    for (const team of items) {
      try {
        const iso = team.iso?.toLowerCase() || team.flag?.iso?.toLowerCase() || null;
        const flagUrl = team.flag?.flagUrl || (iso ? `https://flagcdn.com/w40/${iso}.png` : null);
        upsert.run({
          name: team.name,
          short_name: team.code || null,
          iso_code: iso,
          flag_url: flagUrl,
          group_name: team.groupStage?.group || null,
          confederation: team.confederation || null,
        });
      } catch {}
    }
  });
  insertAll(teams);
}

export async function syncGoalscorers(): Promise<void> {
  try {
    const data = await worldCupApi.getGoalscorers();
    const players = Array.isArray(data) ? data : data?.value || data?.data || data?.players || [];
    if (!players.length) return;

    db.prepare('DELETE FROM player_stats').run();
    const insert = db.prepare(`
      INSERT INTO player_stats (player_name, team_name, goals, assists, yellow_cards, red_cards)
      VALUES (@player_name, @team_name, @goals, @assists, @yellow_cards, @red_cards)
    `);
    const insertMany = db.transaction((items: any[]) => {
      for (const p of items) {
        insert.run({
          player_name: p.player || p.name || p.player_name || 'Unknown',
          team_name: normalizeTeamName(p.team || p.team_name),
          goals: p.goals || p.total_goals || 0,
          assists: p.assists || 0,
          yellow_cards: p.yellow_cards || 0,
          red_cards: p.red_cards || 0,
        });
      }
    });
    insertMany(players);
  } catch {}
}

export async function runInitialSync(): Promise<void> {
  console.log('[Sync] Starting initial sync...');
  setConfig('sync_status', 'syncing');

  try {
    const fixtureCount = await syncFixtures();
    console.log(`[Sync] Fixtures: ${fixtureCount}`);

    const standingsCount = await syncStandings();
    console.log(`[Sync] Standings: ${standingsCount}`);

    await syncGoalscorers();
    console.log('[Sync] Goalscorers done');

    setConfig('initial_sync_done', 'true');
    setConfig('initial_sync_at', new Date().toISOString());
    setConfig('sync_status', 'idle');
    logSync('initial', 'success', fixtureCount + standingsCount);
    console.log('[Sync] Initial sync complete');
  } catch (err: any) {
    setConfig('sync_status', 'error');
    logSync('initial', 'error', 0, err.message);
    console.error('[Sync] Initial sync failed:', err.message);
  }
}

export function getSyncStatus() {
  const lastLog = db.prepare(
    'SELECT * FROM sync_log ORDER BY synced_at DESC LIMIT 1'
  ).get() as any;

  return {
    last_sync: getConfig('initial_sync_at'),
    status: (getConfig('sync_status') as any) || 'idle',
    initial_sync_done: getConfig('initial_sync_done') === 'true',
    error_message: lastLog?.status === 'error' ? lastLog.error_message : undefined,
    next_sync: null,
  };
}

export { getConfig, setConfig };
