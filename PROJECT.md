# FIFA World Cup 2026 — Fixtures & Wall Chart

**Live site:** https://worldcup2026-nu-five.vercel.app

A premium, glass-morphism fixtures explorer for the 2026 FIFA World Cup — the first
48-team, 104-match World Cup, hosted across the USA, Canada, and Mexico
(June 11 – July 19, 2026). Browse every match in your own timezone, filter by
country, group, stage, or date, follow the knockout bracket on the wall chart,
and export your team's schedule as a 9:16 story image ready for Instagram.

---

## Table of Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [Data Model & Pipeline](#data-model--pipeline)
4. [Design System](#design-system)
5. [The Whole Story (Build Log)](#the-whole-story-build-log)
6. [Bugs Worth Remembering](#bugs-worth-remembering)
7. [Running Locally](#running-locally)
8. [Updating Data & Redeploying](#updating-data--redeploying)
9. [Security Notes](#security-notes)

---

## Features

### Fixtures page
- **All 104 matches** of the 2026 tournament — 72 group games plus the full
  knockout ladder (Round of 32 → Round of 16 → Quarter-Finals → Semi-Finals →
  Third Place → Final), each with venue, city, and kickoff.
- **Global match numbers** (`#1`–`#104`) assigned chronologically and stable
  under any filter combination.
- **Dual time display** — small 24-hour kickoff in the card corner, large
  12-hour time with AM/PM in the center, both in *your* selected timezone
  (9 presets from Dhaka to Los Angeles, persisted in `localStorage`).
- **Live countdowns** ticking every second on every upcoming match.
- **Filters that combine**: country dropdown (all 48 teams, alphabetical),
  free-text team search, group pills (A–L), stage dropdown, date picker —
  with a one-click Clear and a `"X of 104 matches"` running count.
- **Team-themed backgrounds** — selecting a country washes the page in a
  4-point radial gradient built from that nation's flag colors (48 hand-mapped
  palettes), animated and theme-aware.
- **Story export** — a Download button renders the selected team's schedule
  into a fixed **1080 × 1920 (9:16)** dark story card — big flag header,
  per-match blocks with flags, "VS", gold kickoff times, venues — and saves it
  as a PNG with the Urbanist font embedded.
- **Load More pagination** (24 cards per page) keeps initial paint fast with
  104 animated cards.

### Wall chart
- All **12 group tables** (A–L) with flags and P/W/D/L/Pts columns — uniform
  row styling (all teams start equal), subtle hover only.
- **Knockout bracket** spanning R32 → Final with placeholder slot labels
  ("1A", "Winner A", "Best 3rd (C/E/F)") until real pairings resolve, flag
  thumbnails, winner shimmer, and a champion slot. Horizontally scrollable
  with snap points on mobile.

### Match detail
- Hero scoreboard with blurred flag backdrop, stage badge, match number,
  venue/date/time meta row, and the full countdown. The Final gets a gold
  border, glow, and a trophy-icon badge.

### Experience
- **Dark / light mode** — full CSS-custom-property theme system, sun/moon
  toggle, `localStorage` persistence, `prefers-color-scheme` detection, and a
  theme-matched trophy logo (bright gold on dark, deep bronze on light).
- **Responsive** — single-column cards and an animated hamburger menu (48px
  touch targets) on mobile; 2-column grid on tablet; 3-column grid plus a
  root-font-size scale-up (14 → 18px) on large desktops; a subtle trophy
  watermark at 1024px+.
- **Motion** — staggered card entrances (capped so page 5 doesn't wait 4
  seconds), spring hovers, animated gold underline navigation, page
  transitions, `prefers-reduced-motion` respected.
- TBD knockout slots render dashed "?" placeholders instead of broken flag
  images — no 404s, no grey boxes.

---

## Architecture

Two-tier in development, **fully static in production**.

```
worldcup2026/
├── client/                     # Vite + React 18 + TypeScript SPA
│   ├── public/
│   │   ├── assets/logo/        # fifa_trophy_dark.png / fifa_trophy_light.png
│   │   └── data/               # ★ pre-baked JSON the deployed site reads
│   ├── src/
│   │   ├── pages/              # FixturesPage, WallChartPage, MatchDetailPage
│   │   ├── components/
│   │   │   ├── fixtures/       # FixtureCard, FixtureList, CountdownTimer,
│   │   │   │                   #   StoryDownload (1080×1920 export canvas),
│   │   │   │                   #   TimezoneSelector
│   │   │   ├── wallchart/      # GroupCard, KnockoutBracket
│   │   │   └── layout/         # Navbar, Footer
│   │   ├── hooks/              # useFixtures, useStandings, useTheme, useTimezone
│   │   ├── lib/                # staticApi.ts (fetch + filter), teamColors.ts
│   │   ├── utils/              # flagUtils, timeUtils, constants
│   │   └── styles/globals.css  # design tokens + glass components
│   └── vercel-built dist/
├── server/                     # Express + better-sqlite3 (local dev / data tool)
│   ├── routes/                 # fixtures, teams, standings, match, stats,
│   │                           #   wallchart, admin (X-Admin-Secret protected)
│   ├── services/               # zafronixService (sync), scheduler
│   ├── database/               # migrations + server/database/worldcup.db
│   └── scripts/                # seed-full-schedule, verify-schedule,
│                               #   process-logo, export-static-api
├── shared/types.ts             # Fixture, Team, Standing, KnockoutData…
└── vercel.json                 # SPA rewrites, build config, cache headers
```

### Client stack

| Concern | Choice |
|---|---|
| Build | Vite 5, TypeScript 5.3, `tsc && vite build` (zero-error gate) |
| UI | React 18, Tailwind CSS 3.4 + CSS custom properties |
| Data | TanStack React Query 5 (cache, dedupe, `select`-based filtering) |
| Motion | Framer Motion 11 |
| Time | dayjs (+ utc/timezone/duration plugins) |
| Icons | Lucide React |
| Export | html-to-image (`toPng`) |
| Routing | React Router 6 (v7 future flags enabled) |

Production bundle: ~450 kB JS (146 kB gzip), ~30 kB CSS (7 kB gzip).

### The static data layer (why the deployed site has no backend)

Vercel's platform can't run a long-lived Express process with a local SQLite
file. Instead of porting to serverless functions (native `better-sqlite3`
bindings + read-only bundled DBs = fragile), the data was **pre-baked**:

1. `server/scripts/export-static-api.js` dumps SQLite →
   `client/public/data/{fixtures,teams,standings,wallchart}.json`,
   reproducing the exact response shapes of the old API routes (including the
   `ROW_NUMBER()` match numbering).
2. `client/src/lib/staticApi.ts` fetches those files and re-implements the SQL
   `WHERE` semantics in TypeScript (`group`, `team_id`, `date`, `stage`).
3. `useFixtures` loads the full list **once** and filters through React
   Query's `select` — so every filter change is instant, with zero network
   round-trips after first load.
4. Match detail is derived from the same list (events/live are empty in
   static mode — the Express server remains the home for those when a real
   feed exists).

`vercel.json` finishes the job: SPA rewrite (`/(.*) → /index.html`) for deep
links, 5-minute stale-while-revalidate on `/data/*`, immutable caching on
hashed assets.

### External services

- **flagcdn.com** — every flag in the app (`/{w20|w40|w80|w160}/{iso}.png`),
  mapped from team names by a hand-built ISO table covering all 48 qualifiers
  plus alternates (`Korea Republic`, `Türkiye`, `Côte d'Ivoire`…). England and
  Scotland use `gb-eng` / `gb-sct`.
- **Google Fonts** — Urbanist 300–900, loaded from `index.html` with
  `crossorigin="anonymous"` so html-to-image can embed it into exports.
- **Zafronix WC API** + **WorldCupAPI** — upstream data sources for the local
  sync pipeline (teams/standings and fixtures respectively); the production
  site never calls them directly.

---

## Data Model & Pipeline

SQLite schema (server-side): `teams` (48 rows, with groups), `fixtures`
(104 rows), `standings`, `match_events`, `live_scores`, plus sync config.

The fixture pipeline, in order:

1. **API sync** pulled what upstream had: only **30 of 72** group fixtures
   (matchday 1 + part of matchday 2) — the 2026 schedule wasn't fully
   published.
2. **`seed-full-schedule.js`** generated the rest deterministically:
   - For each group, computed the missing pairings (each team plays 3).
   - **Matchday 3 kickoffs are simultaneous**, so the script finds a perfect
     matching — two *disjoint* pairs covering all 4 teams — for the final
     matchday (see [Bugs](#bugs-worth-remembering) for why this matters).
   - Knockout rounds scheduled on real 2026 dates with the 16 official venues
     (Final: MetLife Stadium, July 19; semis at AT&T and Mercedes-Benz;
     third place at Hard Rock).
   - Generated rows carry `match_id_external = 'gen-N'` so a future real-data
     sync can replace them with one `DELETE … LIKE 'gen-%'`.
3. **`verify-schedule.js`** gates the result: every team has exactly 3 group
   matches, no duplicate pairings, no team booked twice at the same kickoff,
   date range spans June 11 → July 19.
4. **Match numbers** are never stored — both the Express routes and the static
   export compute `ROW_NUMBER() OVER (ORDER BY match_date, id)` so numbering
   stays globally consistent no matter how the data is filtered or refreshed.
5. **`export-static-api.js`** bakes everything to JSON for deployment.

---

## Design System

Defined entirely in `globals.css` as CSS custom properties, with a complete
`[data-theme="light"]` override block — components never hardcode colors.

| Token | Dark | Light |
|---|---|---|
| `--bg-primary` | `#0a0a0f` | `#f0f0f5` |
| `--bg-glass` (cards) | `rgba(18,18,28,0.65)` | `rgba(255,255,255,0.72)` |
| `--accent-gold` | `#d4af37` | `#b8941f` |
| `--text-primary` | `#ffffff` | `#1a1a2e` |
| `--border-glass` | `rgba(255,255,255,0.08)` | `rgba(0,0,0,0.06)` |

- **Glass morphism**: `backdrop-filter: blur(20px) saturate(180%)` with an
  `@supports` fallback to a solid elevated surface.
- **Typography**: Urbanist everywhere — black (900) for display numbers and
  headings, tabular numerals for scores, countdowns, and times.
- **Signature card treatment**: each fixture card layers both team flags as
  blurred, masked half-backgrounds (left fades right, right fades left) split
  by a 1px gradient center line. Opacity/blur retuned per theme and per
  breakpoint (0.10 desktop dark, 0.12 mobile, 0.08 light) plus a top scrim on
  mobile for text contrast.
- **Badges**: gold pills for groups, cyan for knockout stages, and a gold
  gradient + trophy icon + glow reserved for the Final.
- **Logo**: the original trophy PNG had a white background and a wordmark.
  A sharp script cut the background (soft luminance threshold), cropped the
  wordmark, and emitted two assets — original gold for dark mode, a
  pixel-multiplied bronze for light mode. The navbar swaps them by theme.

---

## The Whole Story (Build Log)

The app was built in five sittings, each driven by a "super prompt" spec,
with a commit gate (build must pass with zero TypeScript errors) at the end
of each.

### V1 — Premium overhaul (`79abd41`, `7ecdfc0`)
Started from a basic fixtures app. Established the glass-morphism design
system, Urbanist typography, the animated mesh background, flagcdn flag
pipeline, React Query data layer over the Express + SQLite API, the wall
chart with bracket, countdown timers, timezone selection, and page
transitions. Cleaned the repo: WAL files and 60 MB of EPS logo sources out of
git, README and `.env.example` rewritten.

### V2 — Personalization & theming (`4d5eedf`)
- Country dropdown (48 teams) wired to server-side filtering.
- `teamColors.ts`: hand-mapped flag palettes for all 48 nations feeding
  `buildTeamGradient()` — the page tints itself in your team's colors.
- Full **dark/light mode**: `useTheme` hook (localStorage + system
  preference), light token set, every hardcoded Tailwind dark color migrated
  to CSS variables.
- First **download feature** (html-to-image capture of the fixture list).
- Navbar gained the real trophy image and a mobile hamburger menu.
- Fixture cards got the separated left/right flag backgrounds.

### V3a — Bug-fix sweep (`b17b8dc`)
The spec opened with a hard data problem: the page stopped at June 20 because
the DB only had 30 fixtures. Built the seeder + verifier described above to
reach the full 104. Fixed the logo (dual theme-specific assets replacing a
`mix-blend-mode` hack that washed out in both themes), retuned light-mode
glass, replaced the last hardcoded colors across CountdownTimer, GroupCard,
KnockoutBracket, MatchDetail, WallChart, and TimezoneSelector, added stage
badges and TBD placeholders, silenced React Router future-flag warnings, and
made the download respect the active theme.

### V3b — Design polish (`390bd7b`)
- Mobile cards: flag backgrounds enabled under 640px with tighter masks and a
  contrast scrim (previously hidden on mobile entirely).
- Wall chart rows made uniform — the gold "top 2" highlighting implied
  standings that don't exist before kickoff.
- Dual 24h/12h time display; global match numbers via window function.
- **Story export rebuilt** as a dedicated 1080×1920 component.
- Desktop presence: root font scale to 18px on ultra-wide, 3-column grid at
  1440px+, stronger hovers, gold-dot date dividers, trophy watermark.
- Navbar redesigned: icons dropped, animated gold underline, 72→60px scroll
  shrink, animated hamburger.
- Footer credit removed.

### V4 — Deployment (`475b404`, `7ac4c88`)
Replaced the runtime API with the static data layer, added `vercel.json`,
verified the app fully functional with Express stopped, and shipped to
Vercel production. Live at **worldcup2026-nu-five.vercel.app**.

---

## Bugs Worth Remembering

These are the ones that earned their fixes:

1. **Brazil playing two matches at the same time.** The first seeder version
   assigned "the last two missing pairs" of each group to simultaneous
   matchday-3 kickoffs. For groups where the API data was lopsided, those two
   pairs could share a team (Brazil–Scotland *and* Brazil–Haiti, same
   minute). Fix: search the missing pairs for a perfect matching — two
   disjoint pairs covering all four teams — and a verifier query that joins
   fixtures against themselves to prove no team is double-booked at any
   timestamp.

2. **The all-black story export.** The 1080×1920 capture node was hidden with
   inline `position: fixed; left: -9999px`. html-to-image clones the node
   *with its inline styles*, so the clone painted 9999px outside its own
   canvas — a perfect black PNG. Fix: hide an outer wrapper instead; keep the
   captured node statically positioned.

3. **Fonts that wouldn't embed.** The export then rendered in a fallback font
   and spammed `SecurityError: cannot access cssRules` — Google Fonts
   stylesheets are cross-origin and unreadable unless loaded with CORS. Fix:
   move the font from a CSS `@import` to an `index.html` `<link
   crossorigin="anonymous">`. Export size jumped 64 kB → 1.18 MB (Urbanist
   actually embedded), console clean.

4. **The vanishing trophy.** `mix-blend-mode: multiply` made the white-
   background logo PNG "work" on dark — by also multiplying the gold into
   mud, and it disappeared entirely on light backgrounds. Fix: process the
   asset once (alpha cutout + bronze variant) instead of compositing tricks
   at runtime.

5. **Stale `rootDir` and the 9000-series IDs.** Generated fixtures use IDs
   from 9000001 and `gen-` external keys so they coexist with — and can be
   cleanly evicted by — real API data later. The match-number window function
   means renumbering after such a swap is automatic.

---

## Running Locally

```bash
# 1. API + data tool (optional — the client runs fine on static JSON alone)
cd server
npm install
cp ../.env.example ../.env        # fill in keys (see Security Notes)
npx ts-node-dev --respawn --transpile-only index.ts   # http://localhost:3001

# 2. Client
cd client
npm install
npm run dev                        # http://localhost:5173
```

Useful scripts (run from `server/`):

| Script | Purpose |
|---|---|
| `node scripts/seed-full-schedule.js` | Fill the DB to the full 104 fixtures (idempotent) |
| `node scripts/verify-schedule.js` | Sanity-check the schedule invariants |
| `node scripts/export-static-api.js` | Bake `client/public/data/*.json` |
| `node scripts/process-logo.js` | Regenerate theme logo assets (needs `npm i --no-save sharp`) |

## Updating Data & Redeploying

```bash
cd server
# sync or edit SQLite however you like, then:
node scripts/verify-schedule.js
node scripts/export-static-api.js
cd ..
npx vercel deploy --prod --yes
```

When real fixture data lands upstream:
`DELETE FROM fixtures WHERE match_id_external LIKE 'gen-%'` → sync → verify →
export → deploy.

## Security Notes

- API keys live in `.env` **only** (gitignored); `.env.example` documents the
  required names (`ZAFRONIX_API_KEY`, `ZAFRONIX_BASE_URL`, `ADMIN_SECRET`)
  without values. Nothing secret ships to the client or the static site.
- `/api/admin/*` and `/api/sync/status` on the local server require the
  `X-Admin-Secret` header (checked by `adminAuth` middleware).
- Zafronix calls authenticate with an `X-API-Key` header and back off
  exponentially (2s/4s/8s) on HTTP 429.
- The deployed site is pure static files — no server, no secrets, no
  database; the attack surface is the CDN.
