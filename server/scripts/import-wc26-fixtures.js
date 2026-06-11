/**
 * Replace all 104 fixtures with the real, complete schedule from the
 * rezarahiminia/worldcup2026 dataset (football.matches.json / .teams.json /
 * .stadiums.json), instead of the partial-API + generated-placeholder mix.
 *
 * Source dataset uses stadium-local kickoff times; this script converts each
 * to UTC using a fixed per-stadium offset (no DST changes during the
 * tournament window: Mexico CST UTC-6, US/CA Central CDT UTC-5,
 * Eastern EDT UTC-4, Pacific PDT UTC-7).
 *
 * Round-of-16 onward keep 'TBD' placeholders (pairings depend on group
 * results); Round of 32 gets short placeholder labels in the existing
 * "Winner A" / "Runner-up B" / "Best 3rd (...)" style.
 *
 * New rows use id = 9100000 + source id, match_id_external = 'wc26-<id>'.
 *
 * Run: node scripts/import-wc26-fixtures.js
 */
const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, '..', 'server', 'database', 'worldcup.db'));

const matches = require('./data/wc26.matches.json');
const sourceTeams = require('./data/wc26.teams.json');

// stadium_id -> [venue, city, utcOffsetHours] (offset = local minus UTC)
const STADIUMS = {
  1: ['Estadio Azteca', 'Mexico City', -6],
  2: ['Estadio Akron', 'Zapopan', -6],
  3: ['Estadio BBVA', 'Monterrey', -6],
  4: ['AT&T Stadium', 'Arlington', -5],
  5: ['NRG Stadium', 'Houston', -5],
  6: ['Arrowhead Stadium', 'Kansas City', -5],
  7: ['Mercedes-Benz Stadium', 'Atlanta', -4],
  8: ['Hard Rock Stadium', 'Miami Gardens', -4],
  9: ['Gillette Stadium', 'Foxborough', -4],
  10: ['Lincoln Financial Field', 'Philadelphia', -4],
  11: ['MetLife Stadium', 'East Rutherford', -4],
  12: ['BMO Field', 'Toronto', -4],
  13: ['BC Place', 'Vancouver', -7],
  14: ['Lumen Field', 'Seattle', -7],
  15: ["Levi's Stadium", 'Santa Clara', -7],
  16: ['SoFi Stadium', 'Inglewood', -7],
};

// Source team name -> our teams.name (only where they differ)
const NAME_ALIASES = {
  'United States': 'USA',
  'Curaçao': 'Curacao',
  'Democratic Republic of the Congo': 'DR Congo',
};

const STAGE_MAP = {
  group: 'group',
  r32: 'round_of_32',
  r16: 'round_of_16',
  qf: 'quarter',
  sf: 'semi',
  third: 'third_place',
  final: 'final',
};

// Build source team id -> our team {id, name}
const ourTeams = db.prepare('SELECT id, name FROM teams').all();
const ourByName = new Map(ourTeams.map(t => [t.name, t]));

const sourceIdToOurTeam = new Map();
for (const t of sourceTeams) {
  const name = NAME_ALIASES[t.name_en] || t.name_en;
  const our = ourByName.get(name);
  if (!our) throw new Error(`No matching team for "${t.name_en}" (source id ${t.id})`);
  sourceIdToOurTeam.set(String(t.id), our);
}

/** "Winner Group A" -> "Winner A", "Runner-up Group B" -> "Runner-up B",
 *  "3rd Group A/B/C" -> "Best 3rd (A/B/C)" */
function shortenR32Label(label) {
  let m = label.match(/^Winner Group (\w)$/);
  if (m) return `Winner ${m[1]}`;
  m = label.match(/^Runner-up Group (\w)$/);
  if (m) return `Runner-up ${m[1]}`;
  m = label.match(/^3rd Group (.+)$/);
  if (m) return `Best 3rd (${m[1]})`;
  return label;
}

function toUtcIso(localDate, offsetHours) {
  // localDate: "MM/DD/YYYY HH:mm" in the stadium's local time
  const [datePart, timePart] = localDate.split(' ');
  const [month, day, year] = datePart.split('/').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  // local = UTC + offset  =>  UTC = local - offset
  const utcMs = Date.UTC(year, month - 1, day, hour - offsetHours, minute);
  return new Date(utcMs).toISOString().replace(/\.000Z$/, 'Z');
}

const insert = db.prepare(`
  INSERT INTO fixtures
    (id, home_team_id, away_team_id, home_team_name, away_team_name,
     home_score, away_score, status, stage, group_name, match_date, venue, city,
     match_id_external, last_synced)
  VALUES
    (@id, @home_team_id, @away_team_id, @home_team_name, @away_team_name,
     NULL, NULL, 'upcoming', @stage, @group_name, @match_date, @venue, @city,
     @ext, datetime('now'))
`);

const removed = db.prepare('DELETE FROM fixtures').run();
console.log(`Removed ${removed.changes} existing fixtures`);

const insertMany = db.transaction(rows => {
  for (const row of rows) insert.run(row);
});

const rows = matches.map(m => {
  const [venue, city, offset] = STADIUMS[m.stadium_id];
  const stage = STAGE_MAP[m.type];

  let home_team_id = null, away_team_id = null, home_team_name, away_team_name;

  if (m.home_team_id !== '0') {
    const t = sourceIdToOurTeam.get(m.home_team_id);
    home_team_id = t.id;
    home_team_name = t.name;
  } else if (stage === 'round_of_32') {
    home_team_name = shortenR32Label(m.home_team_label);
  } else {
    home_team_name = 'TBD';
  }

  if (m.away_team_id !== '0') {
    const t = sourceIdToOurTeam.get(m.away_team_id);
    away_team_id = t.id;
    away_team_name = t.name;
  } else if (stage === 'round_of_32') {
    away_team_name = shortenR32Label(m.away_team_label);
  } else {
    away_team_name = 'TBD';
  }

  return {
    id: 9100000 + Number(m.id),
    home_team_id,
    away_team_id,
    home_team_name,
    away_team_name,
    stage,
    group_name: stage === 'group' ? m.group : null,
    match_date: toUtcIso(m.local_date, offset),
    venue,
    city,
    ext: `wc26-${m.id}`,
  };
});

insertMany(rows);
console.log(`Inserted ${rows.length} fixtures from wc26 dataset`);
