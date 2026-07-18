# Architecture

This document covers how the app is put together: routing, component and
hook organization, and the rendering pipeline. For how *data* flows through
the app specifically, see [`data-flow.md`](data-flow.md).

## The big picture

The production app is a **static single-page application**. There is no
server involved at request time — `client/dist` is a folder of static
files (HTML, JS, CSS, and pre-baked JSON) served from Vercel's CDN. Every
piece of "backend" logic (score reconciliation, standings recomputation,
knockout bracket resolution) runs **in the browser**, using data that was
either bundled at build time or fetched from a public, unauthenticated
JSON feed at runtime.

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│                                                               │
│  React Router  ─┬─▶ FixturesPage                             │
│                  ├─▶ ResultsPage                              │
│                  ├─▶ WallChartPage  ─┬─▶ HourglassBracket     │
│                  │                    └─▶ KnockoutBracket     │
│                  └─▶ MatchDetailPage                           │
│                        │                                      │
│                        ▼                                      │
│              TanStack React Query (cache + polling)           │
│                        │                                      │
│                        ▼                                      │
│              client/src/lib/staticApi.ts (the data pipeline)  │
│                        │                                      │
│         ┌──────────────┼──────────────────┐                   │
│         ▼              ▼                  ▼                   │
│  /data/*.json    openfootball feed   localStorage cache        │
│  (bundled)       (fetch at runtime)  (score cache, theme,      │
│                                        timezone override)      │
└─────────────────────────────────────────────────────────────┘
```

## Routing

Four routes, all client-side (`react-router-dom`), defined in
`client/src/App.tsx`:

| Path | Page | Notes |
|---|---|---|
| `/` | — | Redirects to `/fixtures` |
| `/fixtures` | `FixturesPage` | All 104 matches, filterable |
| `/results` | `ResultsPage` | Finished matches only |
| `/wallchart` | `WallChartPage` | Group standings + knockout bracket (two tab views) |
| `/match/:id` | `MatchDetailPage` | One fixture's full detail |
| `/live` | — | Legacy redirect to `/fixtures` (kept for old bookmarks) |

Page transitions use Framer Motion's `AnimatePresence` with a subtle
fade + rise on enter and a faster plain fade on exit — enters get more
choreography than exits, deliberately (see
[`design-system.md`](design-system.md) for the reasoning).

## Component organization

Components are grouped by the page/feature they belong to, not by type:

```
components/
├── fixtures/     # Only used by FixturesPage (and MatchDetailPage, which reuses CountdownTimer)
├── results/      # Only used by ResultsPage
├── wallchart/    # Only used by WallChartPage
├── live/         # LiveScoreCenter — used by MatchDetailPage for in-play matches
└── layout/       # Navbar, Footer, ErrorBoundary — used everywhere
```

The one deliberate exception is the **knockout engine and bracket
geometry**, which live in `src/lib/` (not `components/`) precisely
*because* they're shared by multiple views — see
[`data-flow.md`](data-flow.md) for why that separation matters.

### The two bracket views

`WallChartPage` renders one of two components depending on a `bracketView`
tab state (`'flowchart' | 'bracket'`, default `'flowchart'`):

- **`HourglassBracket.tsx`** — an SVG-based radial/tree visualization. Its
  own layout math lives in `lib/bracketTreeLayout.ts` (pure functions,
  unit-tested, no React) — it computes a binary-tree position for every
  match and team-leaf, splits the 32 Round-of-32 matches into a left and
  right half by walking the official bracket adjacency graph itself
  (`sideOf()`), and positions the third-place play-off centered below the
  Final in the "waist" of the hourglass shape.
- **`KnockoutBracket.tsx`** — the traditional column-per-round layout.
  Much simpler: it just renders whatever `matches.length` array each round
  hands it (a past bug had this hardcoded to render only half of each
  round via a stray `.slice()` call — the array itself was already
  correct, so the fix was purely deleting that truncation, not touching
  any data logic).

Both receive the identical `knockout` object from `useWallChart()` /
`fetchWallChart()` — they never independently fetch or derive data.

## Hooks

| Hook | Purpose |
|---|---|
| `useFixtures` / `useTeams` | Fixtures page data + filter state |
| `useResults` | Finished-matches feed, polls every 4 minutes, tracks newly-finished matches for the "NEW" chip |
| `useKnockoutFixtures` | Flattens all knockout-stage fixtures (including the third-place play-off) into round buckets and a `match_number → Fixture` lookup, used by `HourglassBracket` |
| `useWallChart` / `useStandings` | Wall Chart page data (both bracket views + group tables) |
| `useLiveMatches` / `useLiveMatch` | Time-based live-match detection (see below) |
| `useTimezone` | Reads the shared `TimezoneContext` |
| `useTheme` | Dark/light theme, persisted to `localStorage`, falls back to `prefers-color-scheme` |
| `useDocumentTitle` | Sets `document.title` per page |

## Live match detection

There's no WebSocket and no push mechanism — "live" status is derived
**from time alone**, in `lib/liveMatch.ts`:

```
kickoff → First Half (47 min) → Half Time (15 min) → Second Half (until ~111 min elapsed)
```

A fixture is considered finished once its `status` field says so *or*
111 minutes have elapsed since kickoff, whichever comes first — with a
guard that a fixture with an unresolved team (`home_team_id === null`,
i.e. a knockout slot that's still `"TBD"`) can never be treated as live
or finished, no matter how much time has passed. This guard is what
prevents a not-yet-determined Round-of-16 slot from being misread as an
abandoned or in-progress match.

## Error handling

`ErrorBoundary.tsx` wraps each route's content — a render crash in one
page shows a recoverable "Something went wrong" screen with a reload
button, rather than taking down the whole app. React Query's own
`isError`/`isLoading` states handle the network-failure case (falling
back to cached data — see [`data-flow.md`](data-flow.md)).

## Design system

The whole visual language — color tokens, type scale, spacing, motion
timing, the glass-morphism surfaces — lives in
`client/src/styles/globals.css` as CSS custom properties, documented in
full in [`design-system.md`](design-system.md). Dark/light theming is a
single `data-theme` attribute swap on `<html>`, not a duplicated
component tree.
