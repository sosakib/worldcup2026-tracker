# Contributing

Thanks for your interest in improving the FIFA World Cup 2026 Tracker.

## Getting set up

```bash
git clone https://github.com/sosakib/worldcup2026-tracker.git
cd worldcup2026-tracker/client
npm install
npm run dev
```

The app opens at `http://localhost:5173`. It's a static SPA — all fixture,
standings, and bracket data is read from `client/public/data/*.json`, so
`npm run dev` alone is enough to work on almost anything (UI, bracket logic,
timezone handling). See [`docs/architecture.md`](docs/architecture.md) if
you need the bigger picture of how data flows through the app, and
[`docs/data-flow.md`](docs/data-flow.md) for the knockout-progression
pipeline specifically.

The `server/` directory is an Express + SQLite API used only during initial
data generation — it is **not** part of the deployed production app (which
is a static SPA on Vercel) and isn't needed for day-to-day frontend work.

## Before opening a PR

From `client/`:

```bash
npm run lint        # ESLint
npm run type-check   # tsc --noEmit
npm test              # Vitest — the knockout engine and bracket geometry are unit-tested
npm run build          # confirms the production build itself succeeds
```

All four should pass cleanly. If you're touching the knockout engine
(`src/lib/knockoutEngine.ts`, `src/lib/knockoutAdjacency.ts`,
`src/lib/bracketTreeLayout.ts`), please add or update a test — that logic
has caught real production bugs before and the test suite is what keeps it
that way.

## Commit style

This repo uses [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add third-place play-off to both bracket views
fix: correct timezone offset for half-hour zones
docs: add data-flow documentation
refactor: extract bracket tree layout into its own module
style: apply theme-aware image outlines to flag chips
perf: memoize standings recomputation
build: add ESLint configuration
test: cover penalty-shootout winner derivation
```

## Pull requests

- Keep PRs focused — one fix or feature per PR is easier to review than a
  bundle of unrelated changes.
- Describe *why* the change is needed, not just what it does — the "why"
  is what a reviewer (or future you) actually needs.
- Screenshots or a short clip are genuinely helpful for anything visual;
  this app has a real design system (see
  [`docs/design-system.md`](docs/design-system.md)) and it's easier to
  check consistency by eye than by reading a diff.
- If a change touches the knockout bracket, verify both the Traditional
  Bracket and the Flowchart tab — they share one data pipeline and should
  always agree.

## Reporting bugs

Open a GitHub issue with:

- What you expected to happen vs. what actually happened
- Steps to reproduce (a specific matchup or bracket state, if relevant —
  this app's trickiest bugs have historically been in penalty-shootout and
  bracket-propagation edge cases)
- Browser/OS, and whether it reproduces on the [production
  deployment](https://worldcup2026fixtures.vercel.app) or only locally

## Reporting security issues

Please **do not** open a public issue for a security vulnerability — see
[`SECURITY.md`](SECURITY.md) instead.
