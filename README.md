<div align="center">

<img src="client/public/assets/logo/fifa_trophy_dark.png" alt="FIFA World Cup 2026" width="88" />

# FIFA World Cup 2026 Tracker

**Live fixtures, results, and an interactive knockout bracket for the first 48-team World Cup — built as a fast, static, single-page app.**

[![CI](https://github.com/sosakib/worldcup2026-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/sosakib/worldcup2026-tracker/actions/workflows/ci.yml)
[![Live Site](https://img.shields.io/badge/live-worldcup2026fixtures.vercel.app-d4af37?style=flat-square)](https://worldcup2026fixtures.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Deployed on Vercel](https://img.shields.io/badge/deployed%20on-Vercel-black?style=flat-square&logo=vercel)](https://vercel.com)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](CONTRIBUTING.md)

[Live Demo](https://worldcup2026fixtures.vercel.app) · [Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture) · [Getting Started](#getting-started)

</div>

<br />

<p align="center">
  <img src="docs/screenshots/wallchart-flowchart-desktop.png" alt="Interactive knockout flowchart" width="100%" />
</p>

---

## Why this exists

The 2026 World Cup is the first with 48 teams and 104 matches, played across three countries and — for fans — every timezone on Earth. Most fixture trackers show you a table of times in a zone that isn't yours and stop caring about the knockout stage the moment the group stage ends. This project starts from a different brief:

> *A fan should find their team's next kickoff, in their own time, in under five seconds — and trust it.*

That means: every kickoff shown in **your** timezone by default (with the stadium's local time alongside, not instead), a knockout bracket that actually tracks who's playing whom as the tournament unfolds — including the frequently-neglected third-place play-off — and a design that treats "gold" as something a match earns (the Final, a selected team, a live pulse), not a color applied everywhere.

## Features

**Fixtures**
- All 104 matches — group stage plus the full knockout ladder — with venue, city, and kickoff countdown
- Filter by country, team name, group (A–L), stage, or date; filters combine
- A **Live Now** rail lifts in-play matches to the top with an animated indicator
- **Story export** — download a team's remaining schedule as a shareable 1080×1920 image
- Collapsed **Match History** archive once matches finish, so the page doesn't just grow forever

**Results**
- Knockout results grouped by round, group-stage results grouped by date
- Regulation, extra-time, and **penalty-shootout** results all displayed with the correct headline score and a clear "AET" / penalty strip — never just a confusing draw
- A tournament progress bar and a live/cached/offline sync indicator

**Wall Chart — two ways to see the bracket**
- **Interactive Flowchart** — a symmetric "hourglass" bracket: two 16-team trees converge on a center Champion node. Every decided match shows the *winner's flag*, not just a score; hovering a team highlights its entire tournament path; scroll to zoom, drag to pan.
- **Traditional Bracket** — the classic column layout, for anyone who wants the familiar view.
- Both read from the **same** underlying data, so they never disagree — see [Architecture](#architecture).
- The **third-place play-off** is tracked automatically in both views, fed by the two semi-final losers, and given its own bronze visual identity so it's never confused with the Final.

**Automatic tournament logic** (see [`docs/automation.md`](docs/automation.md))
- Winners are derived correctly for **regulation, extra-time, and penalty-shootout** results — never just "whoever scored more in 90 minutes"
- Winners (and third-place losers) **automatically advance** through every round using the official FIFA bracket adjacency — no hardcoded team names anywhere
- The Champion is generated automatically the instant the Final resolves

**Everywhere**
- Dark theme by default, full light theme, respects `prefers-reduced-motion`
- Auto-detected timezone with a manual override (every UTC offset, including the half- and quarter-hour ones)
- Responsive from a 375px phone to an ultra-wide desktop

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/fixtures-desktop.png" alt="Fixtures page" /><p align="center"><sub>Fixtures — filters, countdowns, the Final and Third Place cards</sub></p></td>
<td width="50%"><img src="docs/screenshots/results-desktop.png" alt="Results page" /><p align="center"><sub>Results — penalty shootouts and extra time shown clearly</sub></p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/wallchart-traditional-desktop.png" alt="Traditional bracket" /><p align="center"><sub>Traditional Bracket, with the bronze Third Place section</sub></p></td>
<td width="50%"><img src="docs/screenshots/match-detail-desktop.png" alt="Match detail page" /><p align="center"><sub>Match Detail — the Final, with a live countdown</sub></p></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/results-light-desktop.png" alt="Light theme" /><p align="center"><sub>Full light theme, not just an inverted dark one</sub></p></td>
<td width="50%"><img src="docs/screenshots/wallchart-tablet.png" alt="Tablet responsive view" /><p align="center"><sub>The Flowchart bracket scales down to tablet width</sub></p></td>
</tr>
</table>

<p align="center"><img src="docs/screenshots/fixtures-mobile.png" alt="Mobile view" width="320" /></p>

More: [`docs/screenshots.md`](docs/screenshots.md) has the full set with context for each.

## Architecture

This is a **static single-page app** — there is no server in production. All tournament data is pre-baked into JSON at build time and enriched client-side with live scores from a public feed. Full detail in [`docs/architecture.md`](docs/architecture.md) and [`docs/data-flow.md`](docs/data-flow.md); the short version:

```
Static JSON (fixtures, standings, wallchart)
        │
        ▼
Overlay live scores (openfootball feed, name + official match-number join)
        │
        ▼
Recompute group standings from finished matches
        │
        ▼
Resolve knockout placeholders → real teams (group winners/runners-up/best-thirds)
        │
        ▼
Reconcile real knockout results (regulation / ET / penalties)
        │
        ▼
Propagate winners — and third-place losers — into the next round
        │
        ▼
        ├─▶ Fixtures          ├─▶ Wall Chart (Flowchart)
        ├─▶ Results           ├─▶ Wall Chart (Traditional Bracket)
        └─▶ Match Detail      └─▶ Champion
```

**One pipeline feeds every view.** This isn't incidental — an earlier version had a real bug where the third-place match showed up in Fixtures but not in either bracket view, because one view's data path had quietly diverged from the others. The fix was always to point every view at the same reconciled fixture list, never to patch each view separately. See [`PROGRESS.md`](PROGRESS.md) for the real debugging history if you want the details.

### Project structure

```
worldcup2026/
├── client/                  # The actual deployed app — a Vite + React SPA
│   ├── src/
│   │   ├── pages/               # FixturesPage, ResultsPage, WallChartPage, MatchDetailPage
│   │   ├── components/
│   │   │   ├── fixtures/            # FixtureCard, MatchHistory, StoryDownload, CountdownTimer…
│   │   │   ├── results/             # ResultCard, KnockoutResultCard
│   │   │   ├── wallchart/           # HourglassBracket (Flowchart), KnockoutBracket (Traditional), GroupCard
│   │   │   └── layout/              # Navbar, Footer, ErrorBoundary
│   │   ├── hooks/                # useFixtures, useResults, useKnockoutFixtures, useTimezone, useLiveMatches…
│   │   ├── lib/                  # staticApi, scoreSync, knockoutEngine, knockoutAdjacency, bracketTreeLayout…
│   │   └── styles/                # globals.css — the whole design-token system
│   └── public/data/          # Pre-baked JSON, generated by server/scripts/
├── server/                 # Express + SQLite — dev-only, generates the static data. NOT deployed.
├── shared/types.ts         # Types shared between client and the data-generation scripts
└── docs/                   # Architecture, data flow, deployment, timezone, automation, API reference
```

### Why these technologies

| Technology | Why |
|---|---|
| **Vite** | The app has no server-rendering needs — it's pure client-side data fetching against static JSON — so Vite's dev server and esbuild-based build give a much faster iteration loop than a full meta-framework buys nothing here. |
| **React 18 + TypeScript** | The knockout bracket alone (adjacency graphs, tree geometry, winner propagation) is exactly the kind of logic that's easy to get subtly wrong without a type system — several real bugs this project hit (see `PROGRESS.md`) were caught, or would have been caught earlier, by stricter typing. |
| **TanStack React Query** | Handles the polling (fixtures/results refresh every few minutes), caching, and stale-while-revalidate behavior needed for "live-ish" data on a site with no backend to push updates from. |
| **React Router** | Client-side routing for a 4-page SPA — `/fixtures`, `/results`, `/wallchart`, `/match/:id`. |
| **Framer Motion** | Used deliberately, not everywhere — page transitions, the Flowchart's team-progression slide, and staggered card entrances. `MotionConfig reducedMotion="user"` wraps the whole app so every animation collapses when the OS asks for reduced motion. |
| **Tailwind CSS + CSS custom properties** | Utility classes for layout, a token-based custom-property system (`--accent-gold`, `--bg-glass`, etc.) for the actual design system, so dark/light theming is a single attribute swap rather than a duplicated class tree. |
| **dayjs** | Timezone-offset math (this app supports every real-world UTC offset, including the 30- and 45-minute ones) without pulling in a full IANA timezone database — the app works entirely offline once loaded. |
| **html-to-image** | Powers the story-image export (a team's schedule as a downloadable 1080×1920 PNG) entirely client-side, no server round-trip. |
| **Vitest** | Unit tests for the knockout engine and bracket-tree geometry — the two places where a silent logic bug would be hardest to notice by eye and most damaging if wrong. |
| **Vercel** | Static hosting for a static SPA — zero server cost, global CDN, and the SPA rewrite + cache headers this app needs are a few lines of `vercel.json`. |

## Automatic tournament progression

This is the part of the app most worth reading about — see [`docs/automation.md`](docs/automation.md) for the full explanation, including the exact bug histories that shaped it. In short:

- **Winner derivation** correctly prioritizes penalty shootout → extra time → regulation, so a match that finished 1–1 and was decided on penalties is never mistaken for an undecided draw.
- **Propagation** uses the *real* official FIFA bracket adjacency (recovered from the original tournament-schedule data, not guessed or hand-typed) to automatically fill in the next round's slots the moment a feeding match is decided — and to fill the third-place play-off from the two semi-final *losers*, which is the one case where the "winner advances" rule inverts.
- **The Champion** is derived, never hand-set — it's simply whoever the fully-reconciled Final fixture says won.

## Performance

This app has no server round-trip for page content — the whole tournament dataset is a handful of static JSON files served from Vercel's CDN with long cache lifetimes (`max-age=300, stale-while-revalidate` for data, immutable caching for hashed assets). A few concrete choices:

- **Client-side data pipeline runs once and is memoized** (React Query's cache) rather than recomputed per component.
- **Chunked rendering** on the Fixtures page (24 cards at a time via "Load More") keeps first paint fast even with 104 fixtures in the dataset.
- **Lazy-loaded flag images** (`loading="lazy"`) — the Flowchart alone can have 30+ flag images on screen.
- **`tabular-nums`** on every score, countdown, and standings column so digit-width changes never cause layout shift.
- **A single design-token CSS file** rather than per-component style duplication, keeping the CSS bundle small and theme switching a single attribute change.

## Getting started

```bash
git clone https://github.com/sosakib/worldcup2026-tracker.git
cd worldcup2026-tracker/client
npm install
npm run dev
```

Open `http://localhost:5173`. That's it — the app reads static JSON from `client/public/data/`, so no database, API keys, or backend setup is needed to run it locally.

### Available scripts (from `client/`)

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with hot module reload |
| `npm run build` | Type-check (`tsc`) then produce a production build in `client/dist` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the Vitest suite (knockout engine + bracket geometry) |
| `npm run lint` | ESLint |
| `npm run type-check` | `tsc --noEmit` |

### Deployment

The production app is a static SPA on Vercel:

```bash
vercel --prod
```

Build command: `cd client && npm install && npm run build`. Output directory: `client/dist`. `vercel.json` handles the SPA rewrite (every route → `index.html`) and cache headers. Full details in [`docs/deployment.md`](docs/deployment.md).

## Documentation

| Doc | Covers |
|---|---|
| [`docs/architecture.md`](docs/architecture.md) | Routing, component/hook organization, rendering pipeline |
| [`docs/data-flow.md`](docs/data-flow.md) | Exactly how fixtures, results, and the bracket get their data — and stay in sync |
| [`docs/automation.md`](docs/automation.md) | Winner derivation, bracket propagation, penalty/ET handling, champion generation |
| [`docs/timezone-system.md`](docs/timezone-system.md) | How every UTC offset is supported without an IANA timezone database |
| [`docs/deployment.md`](docs/deployment.md) | Vercel setup, environment variables, going to production |
| [`docs/api.md`](docs/api.md) | The static JSON schema and the live-score feed this app reads |
| [`docs/design-system.md`](docs/design-system.md) | Color tokens, typography, motion, the full visual language |
| [`docs/product-vision.md`](docs/product-vision.md) | Who this is for and the design principles behind it |
| [`docs/screenshots.md`](docs/screenshots.md) | The full screenshot set with context |
| [`PROGRESS.md`](PROGRESS.md) | The real, dated engineering log — every bug found, its root cause, and the fix |

## Contributing

Contributions are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md) for the development setup, commit conventions, and what to check before opening a PR. Please also read the [Code of Conduct](CODE_OF_CONDUCT.md). Found a security issue? See [`SECURITY.md`](SECURITY.md) rather than opening a public issue.

## Roadmap

Honest, not aspirational — things genuinely not implemented yet:

- [ ] Match events / lineups (not available in the current static data pipeline)
- [ ] FIFA rankings and confederation filters (the team dataset doesn't currently carry this data — not shown rather than faked)
- [ ] WebSocket-based live updates (currently a 4-minute poll, which is adequate for this tournament's pace but not truly real-time)
- [ ] Code-splitting the bundle (currently a single ~530 KB JS chunk; not yet a real problem at this app's size, but worth doing before it grows further)

## Credits

- Live scores: [openfootball/worldcup.json](https://github.com/openfootball/worldcup.json)
- Flags: [flagcdn.com](https://flagcdn.com)
- Icons: [Lucide](https://lucide.dev)
- Fonts: [Urbanist](https://fonts.google.com/specimen/Urbanist) & [Anton](https://fonts.google.com/specimen/Anton) (Google Fonts)

## License

[MIT](LICENSE) © 2026 Shah Omar Sakib

---

<div align="center">
<sub>Built as a fan project — not affiliated with FIFA. All match data via public, unofficial sources.</sub>
</div>
