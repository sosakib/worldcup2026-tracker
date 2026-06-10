/** Sanity checks for the seeded schedule. Run: node scripts/verify-schedule.js */
const path = require('path');
const Database = require('better-sqlite3');
const db = new Database(path.join(__dirname, '..', 'server', 'database', 'worldcup.db'));

const bad = db.prepare(`
  SELECT t.name, COUNT(f.id) c FROM teams t
  LEFT JOIN fixtures f ON f.stage='group' AND (f.home_team_id=t.id OR f.away_team_id=t.id)
  GROUP BY t.id HAVING c != 3
`).all();
console.log(bad.length === 0 ? 'OK: all 48 teams have exactly 3 group matches' : 'BAD: ' + JSON.stringify(bad));

const dupes = db.prepare(`
  SELECT home_team_id, away_team_id, COUNT(*) c FROM fixtures
  WHERE stage='group'
  GROUP BY MIN(home_team_id, away_team_id), MAX(home_team_id, away_team_id)
  HAVING c > 1
`).all();
console.log(dupes.length === 0 ? 'OK: no duplicate pairings' : 'BAD dupes: ' + JSON.stringify(dupes));

const clashes = db.prepare(`
  SELECT a.match_date, a.home_team_name h1, a.away_team_name a1, b.home_team_name h2, b.away_team_name a2
  FROM fixtures a JOIN fixtures b ON a.id < b.id AND a.match_date = b.match_date
  WHERE a.stage='group' AND b.stage='group' AND (
    a.home_team_id IN (b.home_team_id, b.away_team_id) OR
    a.away_team_id IN (b.home_team_id, b.away_team_id))
`).all();
console.log(clashes.length === 0 ? 'OK: no team plays two matches at the same time' : 'BAD clashes: ' + JSON.stringify(clashes));

const range = db.prepare('SELECT MIN(match_date) min, MAX(match_date) max FROM fixtures').get();
console.log('Date range:', range.min, '->', range.max);
