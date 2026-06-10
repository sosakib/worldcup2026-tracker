/**
 * Seed the full 104-match FIFA World Cup 2026 schedule.
 *
 * The WorldCupAPI sync only provides a partial fixture list (matchday 1 + part
 * of matchday 2). This script fills the gaps so the UI shows the complete
 * tournament — remaining group matches plus all knockout rounds with
 * placeholder team names until real pairings are known.
 *
 * Generated rows use match_id_external = 'gen-<n>' so a future real-data sync
 * can replace them: DELETE FROM fixtures WHERE match_id_external LIKE 'gen-%'.
 *
 * Idempotent: deletes previously generated rows before inserting.
 *
 * Run: node scripts/seed-full-schedule.js
 */
const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, '..', 'server', 'database', 'worldcup.db'));

// 2026 host venues (16 official stadiums)
const VENUES = [
  ['Estadio Azteca', 'Mexico City'],
  ['Estadio Akron', 'Zapopan'],
  ['Estadio BBVA', 'Monterrey'],
  ['BMO Field', 'Toronto'],
  ['BC Place', 'Vancouver'],
  ['SoFi Stadium', 'Inglewood'],
  ["Levi's Stadium", 'Santa Clara'],
  ['Lumen Field', 'Seattle'],
  ['AT&T Stadium', 'Arlington'],
  ['NRG Stadium', 'Houston'],
  ['Arrowhead Stadium', 'Kansas City'],
  ['Mercedes-Benz Stadium', 'Atlanta'],
  ['Hard Rock Stadium', 'Miami Gardens'],
  ['MetLife Stadium', 'East Rutherford'],
  ['Lincoln Financial Field', 'Philadelphia'],
  ['Gillette Stadium', 'Foxborough'],
];

let venueIdx = 0;
const nextVenue = () => VENUES[venueIdx++ % VENUES.length];

let genId = 1;
const insert = db.prepare(`
  INSERT INTO fixtures
    (id, home_team_id, away_team_id, home_team_name, away_team_name,
     status, stage, group_name, match_date, venue, city, match_id_external, last_synced)
  VALUES
    (@id, @home_team_id, @away_team_id, @home_team_name, @away_team_name,
     'upcoming', @stage, @group_name, @match_date, @venue, @city, @ext, datetime('now'))
`);

function addFixture(f) {
  const [venue, city] = nextVenue();
  insert.run({
    id: 9000000 + genId,
    home_team_id: f.home_team_id ?? null,
    away_team_id: f.away_team_id ?? null,
    home_team_name: f.home,
    away_team_name: f.away,
    stage: f.stage,
    group_name: f.group ?? null,
    match_date: f.date,
    venue,
    city,
    ext: `gen-${genId++}`,
  });
}

// ── Clean previous generated rows ──────────────────────────────────────────
const removed = db.prepare(`DELETE FROM fixtures WHERE match_id_external LIKE 'gen-%'`).run();
console.log(`Removed ${removed.changes} previously generated fixtures`);

// ── 1. Missing group-stage matches ─────────────────────────────────────────
const teams = db.prepare('SELECT id, name, group_name FROM teams ORDER BY group_name, id').all();
const byGroup = {};
for (const t of teams) (byGroup[t.group_name] ??= []).push(t);

const existing = db.prepare(`SELECT home_team_id, away_team_id, group_name FROM fixtures WHERE stage='group'`).all();
const played = new Set(existing.map(f => [f.home_team_id, f.away_team_id].sort((a, b) => a - b).join('-')));

// Matchday 3 day per group (real 2026: simultaneous kickoffs, June 24-27)
const MD3_DAY = { A: 24, B: 24, C: 24, D: 25, E: 25, F: 25, G: 26, H: 26, I: 26, J: 27, K: 27, L: 27 };
const MD3_HOUR = { A: 17, B: 20, C: 23, D: 17, E: 20, F: 23, G: 17, H: 20, I: 23, J: 17, K: 20, L: 23 };
// Matchday 2 leftover slots (June 20-23)
const MD2_SLOTS = [
  '2026-06-20T16:00:00Z', '2026-06-20T19:00:00Z', '2026-06-20T22:00:00Z', '2026-06-21T01:00:00Z',
  '2026-06-21T16:00:00Z', '2026-06-21T19:00:00Z', '2026-06-21T22:00:00Z', '2026-06-22T01:00:00Z',
  '2026-06-22T16:00:00Z', '2026-06-22T19:00:00Z', '2026-06-22T22:00:00Z', '2026-06-23T01:00:00Z',
  '2026-06-23T16:00:00Z', '2026-06-23T19:00:00Z', '2026-06-23T22:00:00Z', '2026-06-24T01:00:00Z',
  '2026-06-20T13:00:00Z', '2026-06-21T13:00:00Z',
];
let md2Idx = 0;

/**
 * Matchday 3 kickoffs are simultaneous, so the two MD3 matches must be
 * DISJOINT pairs covering all 4 teams — otherwise one team would play
 * twice at the same time. Find a perfect matching among missing pairs.
 */
function pickMD3(missing) {
  for (let i = 0; i < missing.length; i++) {
    for (let j = i + 1; j < missing.length; j++) {
      const ids = new Set([
        missing[i][0].id, missing[i][1].id,
        missing[j][0].id, missing[j][1].id,
      ]);
      if (ids.size === 4) return new Set([i, j]);
    }
  }
  return new Set();
}

let groupAdded = 0;
for (const g of Object.keys(byGroup).sort()) {
  const ts = byGroup[g];
  const missing = [];
  for (let i = 0; i < ts.length; i++) {
    for (let j = i + 1; j < ts.length; j++) {
      const key = [ts[i].id, ts[j].id].sort((a, b) => a - b).join('-');
      if (!played.has(key)) missing.push([ts[i], ts[j]]);
    }
  }

  const md3Indices = pickMD3(missing);
  missing.forEach(([home, away], idx) => {
    const date = md3Indices.has(idx)
      ? `2026-06-${MD3_DAY[g]}T${String(MD3_HOUR[g]).padStart(2, '0')}:00:00Z`
      : MD2_SLOTS[md2Idx++ % MD2_SLOTS.length];
    addFixture({
      home: home.name, away: away.name,
      home_team_id: home.id, away_team_id: away.id,
      stage: 'group', group: g, date,
    });
    groupAdded++;
  });
}
console.log(`Added ${groupAdded} group-stage fixtures`);

// ── 2. Knockout rounds (placeholder pairings) ──────────────────────────────
// Round of 32 — June 28 - July 3 (16 matches)
const R32 = [
  ['Winner A', 'Best 3rd (C/E/F)'], ['Runner-up B', 'Runner-up D'],
  ['Winner C', 'Best 3rd (A/H/I)'], ['Winner E', 'Runner-up I'],
  ['Winner B', 'Best 3rd (D/G/J)'], ['Runner-up A', 'Runner-up C'],
  ['Winner D', 'Best 3rd (B/K/L)'], ['Winner G', 'Runner-up F'],
  ['Winner F', 'Runner-up H'], ['Winner I', 'Best 3rd (E/G/H)'],
  ['Runner-up E', 'Runner-up G'], ['Winner H', 'Best 3rd (F/J/K)'],
  ['Winner J', 'Runner-up L'], ['Winner K', 'Best 3rd (I/L/A)'],
  ['Winner L', 'Runner-up K'], ['Runner-up J', 'Best 3rd (Group stage)'],
];
const R32_DATES = [
  '2026-06-28T16:00:00Z', '2026-06-28T20:00:00Z', '2026-06-29T00:00:00Z',
  '2026-06-29T16:00:00Z', '2026-06-29T20:00:00Z', '2026-06-30T00:00:00Z',
  '2026-06-30T16:00:00Z', '2026-06-30T20:00:00Z', '2026-07-01T00:00:00Z',
  '2026-07-01T16:00:00Z', '2026-07-01T20:00:00Z', '2026-07-02T00:00:00Z',
  '2026-07-02T16:00:00Z', '2026-07-02T20:00:00Z', '2026-07-03T00:00:00Z',
  '2026-07-03T16:00:00Z',
];
R32.forEach(([home, away], i) =>
  addFixture({ home, away, stage: 'round_of_32', date: R32_DATES[i] }));

// Round of 16 — July 4-7 (8 matches)
const R16_DATES = [
  '2026-07-04T16:00:00Z', '2026-07-04T20:00:00Z', '2026-07-05T16:00:00Z', '2026-07-05T20:00:00Z',
  '2026-07-06T16:00:00Z', '2026-07-06T20:00:00Z', '2026-07-07T16:00:00Z', '2026-07-07T20:00:00Z',
];
R16_DATES.forEach(date => addFixture({ home: 'TBD', away: 'TBD', stage: 'round_of_16', date }));

// Quarter-finals — July 9-11 (4 matches)
['2026-07-09T20:00:00Z', '2026-07-10T20:00:00Z', '2026-07-11T16:00:00Z', '2026-07-11T20:00:00Z']
  .forEach(date => addFixture({ home: 'TBD', away: 'TBD', stage: 'quarter', date }));

// Semi-finals — July 14-15 (2 matches, fixed venues)
venueIdx = VENUES.findIndex(v => v[0] === 'AT&T Stadium');
addFixture({ home: 'TBD', away: 'TBD', stage: 'semi', date: '2026-07-14T20:00:00Z' });
venueIdx = VENUES.findIndex(v => v[0] === 'Mercedes-Benz Stadium');
addFixture({ home: 'TBD', away: 'TBD', stage: 'semi', date: '2026-07-15T20:00:00Z' });

// Third place — July 18, Hard Rock Stadium
venueIdx = VENUES.findIndex(v => v[0] === 'Hard Rock Stadium');
addFixture({ home: 'TBD', away: 'TBD', stage: 'third_place', date: '2026-07-18T20:00:00Z' });

// Final — July 19, MetLife Stadium
venueIdx = VENUES.findIndex(v => v[0] === 'MetLife Stadium');
addFixture({ home: 'TBD', away: 'TBD', stage: 'final', date: '2026-07-19T19:00:00Z' });

const total = db.prepare('SELECT COUNT(*) c FROM fixtures').get().c;
const byStage = db.prepare('SELECT stage, COUNT(*) c FROM fixtures GROUP BY stage').all();
console.log(`Total fixtures: ${total}`);
byStage.forEach(s => console.log(`  ${s.stage}: ${s.c}`));
