# FIFA World Cup 2026 — Project Progress

**URL:** https://worldcup2026fixtures.vercel.app
**Stack:** Vite + React 18 + TypeScript + TanStack React Query + Tailwind + Framer Motion
**Deployment:** Static SPA on Vercel (no server at runtime)
**Last updated:** 2026-07-18
**Latest production deploy:** `dpl_EhjUTLW3MDLtMqqj3QwvHjZXfKuK`

---

## Architecture Overview

```
worldcup2026/
├── client/              # Vite + React SPA
│   ├── src/
│   │   ├── pages/           # FixturesPage, ResultsPage, WallChartPage, MatchDetailPage
│   │   ├── components/
│   │   │   ├── fixtures/    # FixtureCard, MatchCardSkeleton, FixtureList, MatchHistory, LiveBadge, CountdownTimer, StoryDownload, ResultRow
│   │   │   ├── results/     # ResultCard, KnockoutResultCard
│   │   │   ├── wallchart/   # GroupCard, GroupCardSkeleton, KnockoutBracket (Traditional), HourglassBracket (Flowchart)
│   │   │   ├── layout/      # Navbar, Footer, ErrorBoundary
│   │   │   └── live/        # LiveScoreCenter
│   │   ├── hooks/           # useFixtures, useResults, useStandings, useTimezone, useLiveMatches, useDocumentTitle, useTheme, useKnockoutFixtures
│   │   ├── lib/             # staticApi, scoreSync, standings, knockout, knockoutEngine, knockoutAdjacency, bracketTreeLayout, liveMatch, timezone, teamColors
│   │   ├── context/         # TimezoneContext
│   │   ├── utils/           # constants, flagUtils, timeUtils, motion
│   │   └── styles/          # globals.css
│   └── public/data/         # Pre-baked JSON (fixtures, standings, wallchart, teams)
├── server/              # Express + TypeScript (dev only — not used in prod)
├── shared/types.ts      # Shared interfaces (Fixture, Standing, KnockoutData, etc.)
└── vercel.json          # SPA rewrite, cache headers
```

### Data flow

```
/data/fixtures.json + /data/standings.json + /data/wallchart.json
          ↓
  applyFinalScores()            ← score overlay from openfootball feed (byKey name-pair join)
          ↓
  recomputeStandings()          ← rebuild group tables from finished fixtures
          ↓
  resolveFixtureLabels()        ← group placeholder → real teams + IDs ("Winner A" etc.)
          ↓
  applyFinalScores() again      ← re-apply scores now that names are real
          ↓
  reconcileKnockoutResults()    ← authoritative overlay: real teams/score/ET/pens, joined by
                                   official match_number (wc26-N ↔ openfootball num)
          ↓
  resolveKnockoutProgression()  ← propagate decided winners (and 3rd-place losers) into the
                                   next round's still-"TBD" slots via KNOCKOUT_FEEDS adjacency
          ↓
  React Query cache (staleTime 2–5 min, refetchInterval 4 min)
          ↓
  Fixtures / Results / Wall Chart (Traditional + Flowchart) / Match Detail
```

One pipeline, one source of truth — every page reads the same reconciled/propagated fixture list.

---

## Pages

| Page | Route | Description |
|---|---|---|
| Fixtures | `/fixtures` | All 104 matches, Live Now rail, Match History archive |
| Results | `/results` | Finished matches — Knockout grouped by round, Group Stage by date |
| Wall Chart | `/wallchart` | Knockout hero with **Flowchart / Traditional Bracket** tab switch, 12 Group Stage cards below |
| Match Detail | `/match/:id` | Individual fixture detail |

---

## Session Timeline — Issues, Debugging & Fixes

Chronological log of every issue found and fixed, with root cause, verification method, and the deploy that shipped it. Full write-ups for each are further down this document.

| Date | # | Issue | Root Cause | Fix | Verified | Deploy |
|---|---|---|---|---|---|---|
| 2026-06-29 | 1 | UX/UI polish pass (4 iterations) — text wrap, image outlines, hit areas, `transition:all`, header stagger, skeleton states, empty-state icons, footer, champion-slot glow leak | Pre-existing gaps against the "details that make interfaces feel better" checklist; glow leak was a wide `box-shadow` clipped by the bracket's `overflow-x:auto` scroll container | New `.img-outline`/`.press`/`.tap-pad`/`.skeleton-block`/`.footer-link` primitives; `utils/motion.ts` stagger variants; contained `inset` shadow on `.champion-slot` | `preview_inspect` computed-style + DOM checks, `tsc` clean | — (pre-dates first prod deploy this session) |
| 2026-07-01 | 2 | Knockout results (regulation/ET/pens) showed `—` forever on finished matches | `scoreSync` only read `score.ft`; openfootball also sends `ht`/`et`/`p` for knockout matches. Also: knockout opponents were *guessed* from group standings, so the name-keyed score join could never match the real fixture | New `knockoutEngine.ts`: `deriveOutcome()` (precedence pens→ET→regulation), `parseOpenFootball()` builds both name-keyed and match-number-keyed maps, `reconcileKnockoutResults()` joins by official `match_number` (authoritative, overrides predictions) | 22 new Vitest tests; live DOM confirms Morocco/Paraguay penalty wins render correctly | dpl_BU11Gpcz8nifr9xS4hmw9m92diav (first deploy this session, bundles item 1 too) |
| 2026-07-01 | 3 | Wall Chart's single circular ring bracket was hard to parse, no interactivity | User asked for a flagship interactive flowchart | New `lib/radialLayout.ts` + `RadialBracket.tsx` — full-circle SVG bracket, hover-highlight-journey, zoom/pan, live pulse, click→match detail | DOM inspection: 32 flags, 62 connectors, tab switching verified | dpl_7rcNb8NPZ9mLwTB8mQEHudeUeK7k |
| 2026-07-01 | 4 | R16+ brackets stuck on `"TBD"` forever even after R32 decided; radial flag circles showed background-color crescents (crop bug); Champion badge never updated | `wc26.matches.json` (the real seed data) has full adjacency (`"Winner Match 74"` labels) but it's dropped during static export — no logic existed to propagate knockout→knockout; `fetchWallChart()`'s reconcile loop skipped the `final` field (not an array); `FlagCircle`'s image box (`2r×1.4r`) was smaller than its circle mask (`2r×2r`) | New `lib/knockoutAdjacency.ts` (`KNOCKOUT_FEEDS`, sourced from the real seed data) + `resolveKnockoutProgression()`; `fetchWallChart()` rewritten to flatten+reconcile all rounds including `final`, derive `champion` dynamically; flag image box fixed to full `2r×2r` square | 5 new Vitest tests (27 total); live DOM confirms R16 shows Brazil/Norway/Canada/Paraguay/Morocco/France/Mexico correctly, identical in both bracket views | dpl_2am5jogXEtjS8qJrtEGd2MKUCCiH |
| 2026-07-01 | 5 | Redesign request: circular ring didn't read as "two sides battling toward a champion" | User supplied a reference layout | New `lib/bracketTreeLayout.ts` (binary-tree geometry, replaces polar `radialLayout.ts`) + `HourglassBracket.tsx` (replaces `RadialBracket.tsx`); left/right split derived from the adjacency graph itself (`sideOf()`), not invented seeding | 8 new Vitest tests (35 total); live DOM confirms 7 progress-flag nodes match the 7 real R32 winners; fixed a click-through gap found during verification (progress-flag layer had no `onClick`) | dpl_217iEVRULR1eHauVJ93dGAxbZkdB |
| 2026-07-01 | 6 | Traditional Bracket showed only 8/16 R32 matches (16/32 teams), 4/8 R16, 2/4 QF, 1/2 SF — exactly half of every round | `KnockoutBracket.tsx` hardcoded `.slice(0, 8)` / `.slice(0, 4)` / `.slice(0, 2)` / `.slice(0, 1)` on already-correct data arrays. Pre-existing bug, never introduced by this session's earlier work | Removed all four `.slice()` calls; `RoundColumn` renders exactly `matches.length`; removed dead `slotLabels`/`generateR32Slots()` fallback system | Verified data layer first (`wallchart.json` counts were already 16/8/4/2); live DOM confirms 32 unique teams, 0 duplicates | dpl_J7FbwkeBuu6Ktea3P1swRMkujsyX (first attempt hit transient `ECONNRESET`, retried OK) |
| 2026-07-01 | 7 | Flowchart's decided-match nodes stayed visually hollow — winning flag never appeared | `HourglassBracket.tsx`'s progress-flag layer used Framer Motion `initial={{opacity:0}}`→`animate={{opacity:1}}` on an always-mounted element; live computed-style check showed `opacity:0`, permanently stuck — a JS-driven one-shot transition has no self-healing fallback if it never receives a completing frame | Replaced with plain (non-framer) opacity/position values — always correct on first paint; the forward slide became a CSS `transform` transition instead (self-healing). Also added: R16+ nodes now preview a confirmed-but-not-yet-played participant (reusing `resolveKnockoutProgression`'s already-written team name — no new logic) | Live DOM: opacity confirmed `1`; 7 R16 preview flags confirmed matching the Traditional Bracket exactly | dpl_9ZMMx3ivXuzNtjJbaukppu9ZTV8Q |
| 2026-07-02 | 8 | Nodes for teams that *should* have flags (Morocco, France, Mexico, etc.) still rendered hollow after fix #7 shipped | **Real remaining cause**: `FlagCircle`'s `clipPath id` was derived only from team name (`hf-morocco`). A team's flag renders in up to 3 places at once (leaf, progress-flag, R16+ preview) — each created a `<clipPath>` with the *same* id. SVG ids must be document-unique; every non-first instance clipped against the wrong circle's geometry entirely, rendering empty. Confirmed live: 8 teams × 3 duplicate ids, wildly mismatched clip-circle coordinates | Added a required `instanceKey` prop to `FlagCircle`, folded into the clip id; updated all 4 call sites with distinct keys | Live DOM: 48 clipPaths, 48 unique ids, zero duplicates (was 8 collisions × 3); confirmed bundle hash matched deploy (ruled out stale cache) before investigating further | dpl_6ZfM5oi7iZjFCHyDqEWhCUs68GAb |
| 2026-07-02 | 9 | General UX/UI audit of everything built this session (`/make-interfaces-feel-better`) | Hourglass + Traditional Bracket rewrites postdated the earlier 4-iteration polish pass, never audited | Round-tier labels added inside the SVG (fixed real user confusion: R32 match-node column had been mistaken for R16); flag-ring stroke made theme-aware; 40×40 min hit-areas added (leaf flags were ~34px); press feedback added to interactive nodes; SVG score labels got `tabular-nums`; Traditional Bracket cards made clickable (were the one card type in the whole app that wasn't) | Live DOM: labels render, theme-aware stroke confirmed, 63 hit-circles ≥40px, 71 press instances, card click-tested → navigates correctly | dpl_GkWtgqohkLUEohAM54AH8Ahjx9yX |
| 2026-07-18 | 10 | Third-place play-off (France vs England, #103) appeared in Fixtures but was missing from BOTH bracket views | Three presentation-layer omissions, zero data bugs: (a) `fetchWallChart()`'s reconcile flattened only the 5 championship-path keys — `wallchart.json`'s knockout object has no `third_place` field at all; (b) `HourglassBracket`'s `INTERNAL_MATCH_NUMBERS` explicitly `.filter(n => n !== 103)`; (c) `useKnockoutFixtures`' stage set excluded `'third_place'`. The loser-propagation engine itself already existed and worked (`resolveKnockoutProgression` fills 103 from semi losers — that's exactly why Fixtures showed it) | `KnockoutData.third_place?` added to the shared type; `fetchWallChart` attaches the fully-propagated third-place fixture from `fetchAllFixtures` (same source of truth); Flowchart renders 103 centered below the Final in the hourglass waist (new tree position, bronze loser-fed edges from both semis, "THIRD PLACE" label, France/England preview flags, winner-flag-in-bronze-ring once decided); Traditional Bracket gets a bronze Third Place section (Medal icon, dashed bronze divider, bronze winner treatment — deliberately never the Final's gold); new `--accent-bronze` design tokens both themes (light-mode value contrast-checked); bronze legend chip | 41/41 tests (1 new geometry test: 103 at x=0, below Final, inside canvas); live DOM both views confirm "France vs England" node/card, bronze edges ×2, preview flags fr/gb-eng; no console errors | dpl_EhjUTLW3MDLtMqqj3QwvHjZXfKuK (current) |

---

## Features Completed

### Core Data Layer
- [x] Static JSON data for all 104 matches (groups + knockout skeleton)
- [x] Client-side standings recomputation from finished fixtures — static JSON counters discarded
- [x] Dual-source score sync: primary openfootball GitHub JSON, fallback `worldcup26.ir` API
- [x] `localStorage` score cache with 3-minute TTL — survives page reloads and API outages
- [x] Score sync status tracking: `fresh` / `cached` / `stale`

### Knockout Engine (`client/src/lib/knockoutEngine.ts`, `knockoutAdjacency.ts`, `bracketTreeLayout.ts`)
- [x] `deriveOutcome()` — resolves regulation/extra-time/penalty winners, never guesses from an undecided draw
- [x] `reconcileKnockoutResults()` — authoritative real-result overlay joined by official `match_number`, overriding standings-based predictions
- [x] `resolveKnockoutProgression()` — propagates decided winners (and 3rd-place losers) forward into the next round's slots via the real FIFA bracket adjacency (`KNOCKOUT_FEEDS`, sourced from `server/scripts/data/wc26.matches.json`)
- [x] `KNOCKOUT_PARENT` — inverse adjacency, walks a team's win-chain forward for the Flowchart's progression display
- [x] `sideOf()` / `r32MatchNumbersForSide()` — derives the Hourglass's left/right halves from the adjacency graph itself, not invented seeding
- [x] Single pipeline feeds Fixtures, Results, Match Detail, Traditional Bracket, and Flowchart — one source of truth

### Knockout Placeholder Resolution (`client/src/lib/knockout.ts`)
- [x] Resolves `"Winner A"`, `"Runner-up B"`, `"Best 3rd (A/B/C/D/F)"` → actual team names from group standings
- [x] Populates `home_team_id` / `away_team_id` — required for `hasMatchEnded()` to treat a resolved knockout fixture as real, not a permanent placeholder
- [x] Progressive resolution — shows current standings leader once any group match played
- [x] Best 3rd-place team ranking + pool-matching algorithm (greedy slot assignment)

### Fixtures Page
- [x] All 104 fixtures with flags, scores, countdown timers, venues, local times
- [x] Filter bar: country dropdown, team search, group pills (A–L), stage dropdown, date picker
- [x] Live Now rail — in-play matches lifted to the top with animated LiveBadge
- [x] Pagination (24 per page, Load More)
- [x] Match History — collapsed archive of all finished fixtures
- [x] Team-color gradient background when team selected
- [x] Story Download — exports team schedule as 1080×1920 9:16 PNG
- [x] Shape-matched loading skeletons (`MatchCardSkeleton`) instead of generic boxes

### Results Page
- [x] Knockout Stage section — top of page, grouped by round (R32 → Final)
- [x] Group Stage section — below, grouped by calendar date (most recent first)
- [x] Tournament progress bar (gold gradient, animated)
- [x] Sync status badge: green "LIVE" / gold "Cached" / red "Offline"
- [x] React Query polling: `staleTime: 2 min`, `refetchInterval: 4 min`, `refetchOnWindowFocus: true`
- [x] "NEW" chip on newly finished matches caught by polling

### Wall Chart Page — Flowchart / Traditional Bracket
- [x] **Flowchart (`HourglassBracket.tsx`)** — two mirrored 16-team binary trees converging on a center Final/Champion node. Every decided node shows the **winning team's flag** (never a bare score); undecided R16+ nodes preview confirmed-but-unplayed participants; scores/pens/AET are small secondary sub-labels. Hover a team → highlights its whole bracket journey. Scroll-to-zoom, drag-to-pan, reset. Round-tier labels per column. 4-minute poll keeps it live-synced.
- [x] **Traditional Bracket (`KnockoutBracket.tsx`)** — classic column layout, 16/8/4/2/1 matches per round (was truncated to half — see Timeline #6), every card clickable to match detail.
- [x] Tab switcher between the two views, both reading the identical reconciled/propagated data
- [x] Group Stage below — 12 group cards, live-recomputed standings, shape-matched skeletons

### Result Cards
**Group Stage (`ResultCard`):** flags, score, goal scorers, winner gold, full-card clickable (Fitts's Law), keyboard accessible, focus-visible ring.
**Knockout Stage (`KnockoutResultCard`):** stacked rows, winner gold / loser dimmed, penalty-shootout strip, AET strip, `Qual.` badge, "X advances →".

### Score Sync (`client/src/lib/scoreSync.ts`)
- [x] Primary: `openfootball/worldcup.json` (free, CORS-open, no API key)
- [x] Fallback: `worldcup26.ir/get/games` (dead, HTTP 500 — graceful degradation via localStorage cache)
- [x] Handles `ht`/`et`/`p` score fields, `penalty`/`owngoal` goal flags, minute strings like `"90+4"`
- [x] Name aliases (Bosnia & Herzegovina, Curaçao, Türkiye, etc.); same-day check prevents cross-tournament pollution

### Live Match System (`client/src/lib/liveMatch.ts`)
- [x] Time-based live detection (kickoff → FH → HT → SH), no WebSocket needed
- [x] `?simNow=` URL param for testing any point in time
- [x] Knockout TBD guard prevents phantom live/ended states before teams are resolved

### Standings, Timezone, Design System
- [x] Client-side standings rebuild with full tiebreaker chain
- [x] Auto-detected + manual UTC-offset timezone picker, stadium local time on cards
- [x] Dark/light theme via `[data-theme]`; glass morphism (`glass-card`/`glass-panel`/`glass-input`)
- [x] Reusable detail primitives: `.img-outline`, `.press`, `.tap-pad`, `.skeleton-block`, `.footer-link`
- [x] `prefers-reduced-motion` respected everywhere (CSS blanket rule + `MotionConfig reducedMotion="user"` for Framer)

---

## Known Limitations

| Item | Status | Notes |
|---|---|---|
| Live score polling | Working | 4-min poll via openfootball, no WebSocket — acceptable for WC26 cadence |
| `worldcup26.ir` fallback | Dead (HTTP 500) | Graceful degradation — localStorage cache serves stale data |
| Match events / lineups / possession / attendance / referee | Not implemented | Not present in the static data pipeline — deliberately not fabricated |
| FIFA rankings / confederation filter | Not implemented | `null` in the team database — deliberately not fabricated |
| Server (Express) | Dev only | Not used in Vercel production — static SPA |
| `TeamFilter.tsx` / `BracketConnector.tsx` | Dead code | Superseded/never wired in; flagged for removal, not yet deleted |

---

## API / Data Sources

| Source | Purpose | Status |
|---|---|---|
| `openfootball/worldcup.json` (GitHub raw) | Primary scores + goal scorers | Active |
| `worldcup26.ir/get/games` | Fallback scores | Dead (HTTP 500) |
| `server/scripts/data/wc26.matches.json` | Original seed data — authoritative source for the knockout bracket adjacency (`KNOCKOUT_FEEDS`) | Read once to derive `knockoutAdjacency.ts`; not fetched at runtime |
| `/data/fixtures.json` (static) | All 104 fixture skeletons | Bundled at build time |
| `/data/standings.json` (static) | Base team roster per group | Bundled — counters discarded, recomputed client-side |
| `/data/wallchart.json` (static) | Group + knockout structure | Bundled — knockouts resolved + propagated client-side |
| `/data/teams.json` (static) | Team names + IDs | Bundled |

---

## Testing

`client/src/lib/*.test.ts`, run via `npx vitest run`.

| Suite | Tests | Covers |
|---|---|---|
| `knockoutEngine.test.ts` | 27 | `deriveOutcome` (regulation/ET/pens, home & away, draws), `parseOpenFootball` (byKey/byNum extraction), `normTeam` aliasing, `buildTeamLookup`, `reconcileKnockoutResults`, `resolveKnockoutProgression` (incl. the exact Germany→Paraguay penalty scenario, 3rd-place loser propagation, idempotency, never-guess-from-a-draw), `toGoalScorers` |
| `bracketTreeLayout.test.ts` | 8 | Left/right split is disjoint and derived (not hardcoded), round tapering is monotonic toward center, Final sits at x=0, connector path geometry |
| **Total** | **35** | All passing as of the latest deploy |

Every fix in this document was also verified live via `tsc --noEmit`, `vite build`, and in-browser DOM/computed-style inspection (screenshots are unreliable in the dev-preview tool used this session — see note below).

> **Environment note:** the preview browser tab used during development is backgrounded at the OS level, which throttles `requestAnimationFrame` to near-zero. This stalls any Framer Motion `initial→animate` transition mid-flight and makes `getBoundingClientRect()` unreliable, but does **not** reflect real user conditions — it was actually the root cause diagnostic tool for Timeline #7 (the stuck-opacity bug), verified via computed-style inspection rather than screenshots throughout this session.

---

## Deployment

| Key | Value |
|---|---|
| Platform | Vercel |
| Build command | `cd client && npm install && npm run build` |
| Output | `client/dist` |
| SPA rewrite | All routes → `/index.html` |
| Static data cache | `Cache-Control: public, max-age=300, stale-while-revalidate=3600` |
| Assets cache | Immutable (`max-age=31536000`) |
| Production URL | https://worldcup2026fixtures.vercel.app |
| Latest deploy ID | `dpl_GkWtgqohkLUEohAM54AH8Ahjx9yX` (2026-07-02) |

### Deploy history (this session)

| Deploy ID | Date | Ships |
|---|---|---|
| `dpl_BU11Gpcz8nifr9xS4hmw9m92diav` | 2026-07-01 | UX/UI polish (4 iterations) + Knockout Results Engine |
| `dpl_7rcNb8NPZ9mLwTB8mQEHudeUeK7k` | 2026-07-01 | Radial Knockout Flowchart (first interactive version) |
| `dpl_2am5jogXEtjS8qJrtEGd2MKUCCiH` | 2026-07-01 | Knockout propagation fix + flag-crop fix |
| `dpl_217iEVRULR1eHauVJ93dGAxbZkdB` | 2026-07-01 | Hourglass bracket redesign |
| `dpl_J7FbwkeBuu6Ktea3P1swRMkujsyX` | 2026-07-01 | Traditional Bracket round-truncation fix |
| `dpl_9ZMMx3ivXuzNtjJbaukppu9ZTV8Q` | 2026-07-01 | Flowchart winner-flag opacity fix + R16 preview |
| `dpl_6ZfM5oi7iZjFCHyDqEWhCUs68GAb` | 2026-07-02 | Flowchart duplicate clipPath id fix (real root cause of hollow flags) |
| `dpl_GkWtgqohkLUEohAM54AH8Ahjx9yX` | 2026-07-02 | make-interfaces-feel-better audit pass |
| `dpl_EhjUTLW3MDLtMqqj3QwvHjZXfKuK` | 2026-07-18 | Third-place play-off in both bracket views + bronze design system (current) |

Every deploy was verified via the Vercel API (`get_deployment` on the `worldcup2026fixtures.vercel.app` alias) before being reported as live — confirming `readyState: READY` and `aliasError: null`, not just a successful CLI exit code.

---

## React Query Configuration

| Hook | `staleTime` | `refetchInterval` | `refetchOnWindowFocus` |
|---|---|---|---|
| `useResults` | 2 min | 4 min | true |
| `useFixtures` | 5 min | — | true |
| `useWallChart` | 5 min | 4 min | true |
| `useKnockoutFixtures` | 5 min | 4 min | true |
| `useStandings` | 30 min | — | — |

---

## Detailed Write-Ups

Full root-cause narratives and verification detail for each Timeline entry, in chronological order.

### 1 — UX/UI Polish Pass (2026-06-29)

Self-paced pass applying Jakub Krehel's interface-detail principles + a UXUI-OMEGA review on top of the existing design system.

**Iteration 1 — Global detail foundation:** `text-wrap: balance`/`pretty`; new `.img-outline` (theme-aware 1px outline, pure-channel alpha) applied to all flag sites; new `.press` (scale 0.96 on `:active`) and `.tap-pad` (centered 40×40 hit area) utilities; group pills and theme toggle brought up to 40px hit targets; every `transition: all` replaced with explicit property lists; press feedback standardized to `scale-[0.96]`.

**Iteration 2 — Motion & reveal:** new `utils/motion.ts` (`staggerHeader`/`riseItem`); page headers now cascade title→subtitle; 12 Wall Chart group cards stagger by index; MatchDetail score colon size-mismatch (optical alignment) fixed. Audited and found already-compliant: subtle route exits, `initial={false}` usage, `MotionConfig reducedMotion="user"`, concentric border radius.

**Iteration 3 — States & feedback:** new `.skeleton-block` primitive; `MatchCardSkeleton`/`GroupCardSkeleton` replace generic loading boxes with shape-matched placeholders; empty-state emoji → lucide icon; Footer enriched (was one line); `CountdownTimer` marked `aria-hidden` (per-second tick was screen-reader spam).

**Iteration 4 — Component passes + glow fix:** champion-slot's wide `box-shadow` was being hard-clipped by the bracket's `overflow-x:auto` scroll container, leaking a cut gold edge toward the panel border — replaced with a contained `inset` shadow + tight negative-spread lift; verified the new glow's reach (12px) sits well inside the scroll-clip boundary. Several back-links/icons made consistent (lucide arrows + hover-translate). Flagged `TeamFilter.tsx`/`BracketConnector.tsx` as dead code.

### 2 — Knockout Results Engine (2026-07-01)

Finished knockout matches (Netherlands–Morocco, etc.) showed `—` with no winner even hours after full time.

**Two root causes:** (a) `scoreSync` only typed/read `score.ft` — openfootball also provides `ht`/`et`/`p` for knockout matches, so a 1–1 (pens 3–2) collapsed to an undecided draw; (b) knockout opponents were *guessed* from group standings ("Germany v Sweden"), but the real bracket was "Germany v Paraguay" — the name-keyed score join could never match a matchup that never happened.

**Fix:** discovered the stable join key — local `match_id_external` (`wc26-N`) maps 1:1 to openfootball's `num` field. New `knockoutEngine.ts`: `deriveOutcome()` (precedence penalties → extra time → regulation), `parseOpenFootball()` (builds both name-keyed and number-keyed maps), `reconcileKnockoutResults()` (authoritative overlay by match number, never hardcoded). Wired into both `fetchAllFixtures()` and `fetchWallChart()`.

**Verification:** 22 Vitest tests; live DOM confirms Morocco (pens 3-2) and Paraguay (pens 4-3) wins render with correct winner-gold/loser-dim treatment; `tsc`/`vite build` clean.

### 3 — Radial Knockout Flowchart (2026-07-01)

Replaced the Wall Chart's static bracket with an interactive concentric radial SVG — Round of 32 flags on the outer ring converging inward through R16→QF→SF→Final at center. No new dependencies. New `lib/radialLayout.ts` (polar geometry) + `RadialBracket.tsx`. Features: hover-highlight-journey, zoom/pan, live pulse ring, penalty/AET sub-labels, champion banner, 4-min poll. Deliberately omitted FIFA rankings/confederation filter/lineups (not in the data pipeline — not fabricated).

### 4 — Knockout Propagation Fix (2026-07-01)

R16+ slots stayed `"TBD"` forever even once R32 matches were decided; radial flag circles showed background-color crescents; Champion badge never updated.

**Root cause:** `server/scripts/data/wc26.matches.json` (the actual seed data) has full bracket adjacency (e.g. match 89: `"Winner Match 74"` / `"Winner Match 77"`), but this is dropped during static export — R16+ ship as literal `"TBD"`. No logic existed for knockout-to-knockout propagation (only group-placeholder resolution existed). Separately, `fetchWallChart()`'s reconcile loop only processed array-shaped rounds, silently skipping the `final` field (a single object) — so the Final's real result and the Champion badge never computed.

**Fix:** new `lib/knockoutAdjacency.ts` (`KNOCKOUT_FEEDS`, sourced directly from the real seed data — not guessed) + `resolveKnockoutProgression()` (single-pass, idempotent, never guesses from a draw). `fetchWallChart()` rewritten to flatten and reconcile all rounds including `final`, then derive `champion` from the Final's real `winner_name`. Flag-crop bug fixed: `FlagCircle`'s image box was `2r×1.4r`, smaller than its `2r×2r` circle mask, leaving visible background crescents — widened to a full square.

**Verification:** 5 new tests (27 total); live DOM confirms R16 correctly shows Brazil/Norway/Canada/Paraguay/Morocco/France/Mexico, identical in both bracket views; all 32 flag images confirmed square.

### 5 — Hourglass Bracket Redesign (2026-07-01)

Per a user-supplied reference layout, replaced the full circular ring with a symmetric hourglass — two mirrored 16-team binary trees converging on a center Final/Champion point.

**Left/right split derivation:** the adjacency graph already encodes two disjoint subtrees converging into the two semi-finals (matches 101/102). `sideOf()` walks that graph (`collectSubtree(101)`/`collectSubtree(102)`) to derive the split — nothing hardcoded per-team.

**New files:** `lib/bracketTreeLayout.ts` (binary-tree layout, replaces polar `radialLayout.ts`, deleted) + `HourglassBracket.tsx` (replaces `RadialBracket.tsx`, deleted).

**Flags-not-scores principle:** every internal node shows a neutral placeholder ring until decided, then the winner's flag — score/pens/AET become a small sub-label. Implemented as one persistent element per team (`furthestWonNode` map, walking `KNOCKOUT_PARENT` forward), keyed by team name so it survives re-renders and can be tweened forward.

**Verification:** 8 new tests (35 total); live DOM confirms 7 progress-flag nodes match the 7 real R32 winners exactly. Fixed a click-through gap found during this verification — the progress-flag layer painted on top of the node's hit-area but had no `onClick`.

### 6 — Traditional Bracket Round-Truncation Fix (2026-07-01)

Production-critical: the Traditional Bracket showed exactly half of every round — 8/16 R32, 4/8 R16, 2/4 QF, 1/2 SF.

**Root cause:** `KnockoutBracket.tsx` hardcoded `.slice(0, 8)`/`.slice(0, 4)`/`.slice(0, 2)`/`.slice(0, 1)` on already-fully-correct data arrays. Verified the data layer first (`wallchart.json`'s round lengths were already 16/8/4/2) to rule out a generation-side bug before touching render code. Pre-existing bug — never introduced by any of this session's prior work on this file (only ever read, never edited, until this fix). The accompanying `slotLabels`/`generateR32Slots()` fallback system was also dead code (a fixture's name is always at minimum the truthy string `"TBD"`, so the fallback path was structurally unreachable) using placeholder codes that didn't match the real adjacency — removed rather than "fixed."

**Fix:** removed all four `.slice()` calls; `RoundColumn` now renders exactly `matches.length`; added a small match-count badge per column header; removed the dead fallback system.

**Verification:** live DOM confirms 32 unique teams / zero duplicates in R32 (including every team from the previously-hidden second half); column headers read the correct counts; grepped the whole client for other `.slice(0,` calls — all other hits are legitimate (real FIFA best-8-third-place cutoff, string truncation, story-image display cap, date substring). First deploy attempt hit a transient `ECONNRESET`; retry succeeded.

### 7 — Flowchart Winner-Flag Visibility Fix + R16 Preview (2026-07-01)

Decided match nodes in the Flowchart stayed visually hollow.

**Root cause:** the progress-flag layer used Framer Motion `initial={{opacity:0}}` → `animate={{opacity:1}}` on an always-mounted element. Live computed-style check on Canada's flag (winner of match 73) showed `opacity: 0` — stuck at its initial value, never reaching `animate`. A JS-driven one-shot mount transition has no self-healing fallback if it never receives a completing frame; a CSS transition does, since the browser always resolves to the current target regardless.

**Fix:** replaced with plain (non-Framer) elements — opacity and position are now plain current values, correct on first paint with zero animation dependency. The forward slide became a CSS `transform` transition instead of Framer's `animate` (self-healing; worst case it teleports instead of gliding, never stays invisible). Same fragile pattern fixed on the Champion ring.

**Also added — R16+ participant preview:** realized this needed no new logic — `resolveKnockoutProgression()` (built in fix #4) already writes the real team name into an R16+ fixture's `home_team_name`/`away_team_name` the instant its feeder match finishes. `HourglassBracket` now just reads that field directly for undecided R16+ nodes, reusing the exact same single source of truth as the Traditional Bracket, Fixtures, and Results.

**Verification:** live DOM confirms Canada's opacity is now `1`; 7 R16 preview flags confirmed matching the Traditional Bracket's R16 column exactly.

### 8 — Flowchart Duplicate clipPath ID Fix (2026-07-02)

Nodes for teams that should have had flags (Morocco, France, Mexico) still rendered hollow after fix #7 shipped. First confirmed the deployed bundle hash matched the fix (ruling out a stale-cache/propagation-delay explanation) before investigating further.

**Real root cause:** `FlagCircle`'s `clipPath id` was derived only from team name (`hf-morocco`). A team's flag renders in up to 3 places simultaneously — its static leaf, its progress-flag (own win node), and its R16+ preview — each creating a `<clipPath id="hf-morocco">` with the *same* id. SVG ids must be document-unique; `url(#hf-morocco)` always resolves to whichever `<clipPath>` is first in DOM order (the leaf's). Live inspection confirmed 8 teams × 3 duplicate ids each, with wildly mismatched clip-circle geometry (`cx=560,cy=-298,r=17` for the leaf vs `cx=0,cy=0,r=14` for the progress-flag) — every non-first instance was clipped against completely the wrong circle, rendering empty.

**Fix:** added a required `instanceKey` prop to `FlagCircle`, folded into the clip id (`hf-${instanceKey}-${team}`); updated all 4 call sites (leaf, progress-flag, R16+ preview home/away) with distinct keys.

**Verification:** live DOM confirms 48 clipPaths, 48 unique ids, zero duplicates (was 8 collisions × 3); Morocco's 3 clip instances now each have geometry matching their own actual render position.

### 9 — make-interfaces-feel-better Audit Pass (2026-07-02)

Fresh audit of the Hourglass and Traditional Bracket rewrites, which postdated the earlier 4-iteration polish pass and had never been checked against it.

**Found and fixed:**
- No round-tier labels existed inside the Flowchart's SVG — directly caused a real reported confusion (a user mistook the R32 match-node column for Round of 16). Added mirrored labels per tier.
- `FlagCircle`'s node-ring stroke was hardcoded to a fixed white-alpha value — invisible/wrong-tinted in light theme. Swapped to the existing theme-aware `var(--border-glass-hover)`.
- Leaf flags (34px visible) and several interactive nodes had no padded hit-area, under the 40×40 minimum. Added invisible transparent hit-circles sized to at least 40px diameter.
- Interactive nodes had no press feedback. Added the existing `.press` utility — had to fold `scale` into the inline `transition` list too, since an inline `style.transition` completely overrides a CSS class's `transition` rule for the same property.
- SVG score sub-labels were missing `tabular-nums`.
- Traditional Bracket cards were the one card type in the entire app that wasn't clickable — every other card (Fixture/Result/Knockout) navigates to match detail on click. Made them clickable via the existing `.result-card` class, with keyboard support and `aria-label`.

**Verification:** live DOM confirms round labels render, theme-aware stroke applied, 63 hit-circles ≥40px, 71 `.press` instances, and a real click-test on a Traditional Bracket card navigates to `/match/9100073` correctly. 35/35 tests pass; `tsc`/`vite build` clean.

---

## Git History (pre-session commits)

```
bc324b7  Add Results tab with goal scorers and 5-minute auto-refresh
99ee46a  Recompute wall chart standings from played fixtures; harden live/finished states
f99ded1  Backfill final scores from worldcup26.ir community API
1b9efde  fix: archive matches by elapsed time, not just data status
6e12bfa  feat: collapsed Match History archive with smart fixture sorting
24a6e56  live: drop simulated scores/events/stats, keep time-based LIVE status
8139f67  data: replace generated fixtures with real wc26 dataset (full 104 matches)
21af27e  feat: LIVE match system - badges, Live Now rail, scoreboard, timeline, stats
73751f7  fix: match detail hero mobile overflow + 44px tap target on card link
d202f08  fix: mobile fixture card overflow - long team names clipped at card edge
adea11e  style: design overhaul (audit-driven) - a11y motion, Anton display, slop cleanup
de56d9d  feat: UTC-offset timezone picker + stadium local time on fixtures
29c05e1  feat: automatic timezone detection with manual override
00de2f4  feat: trophy favicon set, PWA manifest, dynamic theme-color
```

These predate this session's work and were made directly by the project owner outside this conversation.
