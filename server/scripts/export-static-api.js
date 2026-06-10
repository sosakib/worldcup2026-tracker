/**
 * Export the SQLite data as static JSON for serverless hosting (Vercel).
 *
 * The Express API can't run on Vercel's static/serverless platform with a
 * local SQLite file, so the client reads these pre-baked JSON files instead
 * and applies filters client-side. Re-run after any DB change, then redeploy.
 *
 * Run: node scripts/export-static-api.js
 * Output: client/public/data/{fixtures,teams,standings,wallchart}.json
 */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(path.join(__dirname, '..', 'server', 'database', 'worldcup.db'));
const OUT = path.join(__dirname, '..', '..', 'client', 'public', 'data');
fs.mkdirSync(OUT, { recursive: true });

const write = (name, obj) => {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(obj));
  console.log(`Wrote data/${name}`);
};

// Fixtures — global chronological match numbers, same as the API route
const fixtures = db.prepare(`
  SELECT *, ROW_NUMBER() OVER (ORDER BY match_date ASC, id ASC) AS match_number
  FROM fixtures ORDER BY match_date ASC
`).all();
write('fixtures.json', { data: fixtures, count: fixtures.length });

// Teams
const teams = db.prepare('SELECT * FROM teams ORDER BY name ASC').all();
write('teams.json', { data: teams });

// Standings — grouped by group_name
const standingsRows = db.prepare(`
  SELECT * FROM standings ORDER BY group_name ASC, position ASC, points DESC
`).all();
const standings = {};
for (const row of standingsRows) (standings[row.group_name] ??= []).push(row);
write('standings.json', { data: standings });

// Wall chart — same shape as /api/wallchart
const GROUPS = ['A','B','C','D','E','F','G','H','I','J','K','L'];
const groups = GROUPS.map(g => ({
  group_name: g,
  standings: standings[g] || [],
  fixtures: fixtures.filter(f => f.group_name === g && f.stage === 'group'),
}));
const byStage = stage => fixtures.filter(f => f.stage === stage);
const finalMatch = byStage('final')[0] || null;
const champion = finalMatch?.status === 'finished'
  ? (finalMatch.home_score > finalMatch.away_score ? finalMatch.home_team_name
    : finalMatch.away_score > finalMatch.home_score ? finalMatch.away_team_name : null)
  : null;
write('wallchart.json', {
  data: {
    groups,
    knockout: {
      round_of_32: byStage('round_of_32'),
      round_of_16: byStage('round_of_16'),
      quarter_finals: byStage('quarter'),
      semi_finals: byStage('semi'),
      final: finalMatch,
      champion,
    },
  },
});

console.log(`Done: ${fixtures.length} fixtures, ${teams.length} teams`);
