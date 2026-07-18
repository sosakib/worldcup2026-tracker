# API

There is no REST API in production — no backend process handles a request
at runtime. "API," here, means two things: the **static JSON data
contract** the client reads at build time, and the **external live-score
feed** it reads at runtime. Both are documented below exactly as
implemented in `client/src/lib/staticApi.ts` and `client/src/lib/scoreSync.ts`.

## Static data files

Bundled under `client/public/data/`, fetched via `axios.get('/data/*.json')`
and cached by the CDN per `vercel.json` (`max-age=300,
stale-while-revalidate=3600` — see [`deployment.md`](deployment.md)).

| File | Shape | Notes |
|---|---|---|
| `fixtures.json` | `{ data: Fixture[], count: number }` | All 104 matches. Knockout-stage entries beyond the group stage ship with placeholder names (`"Winner A"`, `"Best 3rd (C/E/F)"`, or literal `"TBD"`) until resolved client-side. |
| `teams.json` | `{ data: Team[] }` | The 48 teams. |
| `standings.json` | `{ data: Record<string, Standing[]> }` | Group tables, keyed by group letter. Ships with all-zero counters — real standings are computed client-side from `fixtures.json`, never read as-is. |
| `wallchart.json` | `{ data: WallChartData }` | Same 104 matches restructured by round (`round_of_32` / `round_of_16` / `quarter_finals` / `semi_finals` / `final`) for the bracket views. Its `knockout` object has **no `third_place` key** — the play-off is attached at runtime from `fixtures.json` (see [`data-flow.md`](data-flow.md)). |

### `Fixture` (from `shared/types.ts`)

```ts
interface Fixture {
  id: number;
  home_team_id?: number;
  away_team_id?: number;
  home_team_name: string;
  away_team_name: string;
  home_score?: number | null;
  away_score?: number | null;
  status: 'upcoming' | 'live' | 'finished' | 'postponed';
  stage: 'group' | 'round_of_32' | 'round_of_16' | 'quarter' | 'semi' | 'third_place' | 'final';
  group_name?: string;
  match_date: string;           // ISO 8601 UTC
  venue?: string;
  city?: string;
  match_id_external?: string;   // "wc26-N" — joins to the live feed's `num`
  match_number?: number;        // authoritative FIFA match number, 1..104
  home_scorers?: GoalScorer[];  // overlaid client-side for finished matches
  away_scorers?: GoalScorer[];
  ht_score?: [number, number] | null;
  et_score?: [number, number] | null;   // present only if the match went to ET
  pen_score?: [number, number] | null;  // present only if decided on penalties
  decided_by?: 'regulation' | 'extra_time' | 'penalties';
  winner_name?: string | null;  // resolved winner for a decided knockout match
}
```

`home_scorers` / `winner_name` / `decided_by` / `et_score` / `pen_score`
are never present in the static file itself — they only exist after
`reconcileKnockoutResults()` overlays a played result onto a fixture (see
[`data-flow.md`](data-flow.md) and [`automation.md`](automation.md)).

## The client-facing functions

Every page calls one of these (`client/src/lib/staticApi.ts`) — none of
them are HTTP endpoints; they're the in-browser functions that assemble
the static files and the live feed into what each page actually renders.

| Function | Returns | Used by |
|---|---|---|
| `fetchAllFixtures()` | `{ data: Fixture[], count }` — fully reconciled and propagated | Fixtures, Results, Match Detail, `useKnockoutFixtures` (Flowchart) |
| `filterFixtures(fixtures, { group, team_id, date, stage })` | `Fixture[]` | Fixtures page filter bar (pure client-side array filter, no request) |
| `fetchTeams()` | `{ data: Team[] }` | Team filter dropdowns |
| `fetchStandings()` | `{ data: Record<string, Standing[]> }` | Standalone standings consumers |
| `fetchWallChart()` | `{ data: WallChartData }` | Wall Chart page (both bracket views + group cards) |
| `fetchMatch(id)` | `{ data: { fixture, events: [], live: null } }` | Match Detail page — `events`/`live` are always empty/null in static mode; there's no events feed |

## The external live-score feed

**File:** `client/src/lib/scoreSync.ts`.

```
Primary:  https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json
Fallback: https://worldcup26.ir/get/games
```

Both are public, unauthenticated, read-only JSON endpoints — no API key,
no request signing. `fetchScoreData()` tries the openfootball feed first
(8-second timeout); if it fails or returns no parsed matches, it tries
the fallback API; if both fail, it serves the last successful response
from `localStorage` (key `wc2026_scores`, 3-minute freshness window) and
marks sync status `stale` rather than throwing. `getSyncStatus()` exposes
`'fresh' | 'cached' | 'stale'`, shown as a small indicator on the Results
page.

The two sources are not equivalent: openfootball provides an official
match number (`num`) and full extra-time/penalty breakdowns, which is
what makes the authoritative `byNum` join possible. The fallback API
(`worldcup26.ir`) has neither — it's name-pair only (`byKey`) and has no
extra-time/penalty fields, so a fallback-sourced knockout result is
always treated as decided in regulation. This fallback exists purely for
resilience if the primary feed is temporarily unreachable, not as an
equal-quality alternate source.

## Why there's no server-mode API despite `server/` existing

`server/` is a real Express + SQLite application with actual REST routes
(fixtures, teams, standings, admin sync), but it is dev-only tooling used
to originally generate the static JSON files above — it does not run in
production and nothing in `client/` calls it at runtime. See
[`deployment.md`](deployment.md) for the full explanation.
