# Changelog

All notable changes to this project are documented here. Format loosely
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). For a
detailed, chronological engineering log (root causes, verification steps,
deploy IDs), see [`PROGRESS.md`](PROGRESS.md).

## [1.0.0] — 2026-07-18

### Added
- **Interactive Flowchart** — a symmetric "hourglass" knockout bracket
  (two mirrored 16-team trees converging on a center Champion node), with
  hover-to-highlight a team's full tournament journey, scroll-to-zoom,
  drag-to-pan, and a live pulse indicator on in-play matches.
- **Traditional Bracket** view as an alternate tab alongside the Flowchart,
  reading from the identical reconciled data.
- **Third-place play-off** support in both bracket views, fed automatically
  by the two semi-final losers, styled with a distinct bronze accent so it
  never reads as a second championship match.
- **Knockout progression engine** — winners (and the third-place losers)
  automatically advance through Round of 16 → Quarter-Finals →
  Semi-Finals → Final using the official FIFA bracket adjacency, with no
  hardcoded team names.
- **Penalty shootout and extra-time support** — the winner of a knockout
  match is derived by the correct precedence (penalties → extra time →
  regulation), with the shootout score and "AET" shown as clear secondary
  labels.
- Story image export — a team's remaining fixtures rendered as a
  1080×1920 shareable PNG.
- Auto-detected + manual timezone selector, with stadium-local time shown
  alongside the viewer's own time on every fixture.
- Light/dark theme toggle.
- ESLint configuration and a first full lint pass (previously unconfigured).

### Fixed
- Knockout results (extra time, penalties) previously showed no winner at
  all — the score sync only read the regulation-time score field.
- Traditional Bracket was silently rendering only half of every knockout
  round (a leftover `.slice()` truncation).
- Flowchart winner flags could render invisible due to two independent
  bugs: a Framer Motion mount transition that could get permanently stuck
  at its initial (invisible) state, and duplicate SVG `clipPath` IDs when
  the same team's flag rendered in more than one place at once.
- A dependency vulnerability in `form-data` (pulled in transitively via
  `axios`).

### Removed
- Two dead, never-imported components (`TeamFilter`, `BracketConnector`).

## [0.x] — Pre-1.0 (2026-06 — 2026-07)

Initial build: fixtures explorer, results page, wall chart with group
standings, live match detection, and the original single-ring radial
bracket visualization that the Flowchart later replaced. See `git log`
and `PROGRESS.md` for the full history.
