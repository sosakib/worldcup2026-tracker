# Screenshots

All images in `docs/screenshots/` were captured from a locally-running
build of the current codebase (not staged/mocked data — the tournament
state visible in these shots is whatever `client/public/data/*.json` plus
the live score feed produced at capture time: a near-complete 2026
tournament, through the Final and Third Place Play-off). The README's
gallery links to these same files.

| File | Page / view | What it shows |
|---|---|---|
| `fixtures-desktop.png` | Fixtures, desktop, dark theme | The full fixture list with group/team/stage/date filters |
| `fixtures-mobile.png` | Fixtures, mobile viewport, dark theme | Responsive single-column card layout |
| `results-desktop.png` | Results, desktop, dark theme | Finished matches, most recent first, with the sync-status indicator |
| `results-light-desktop.png` | Results, desktop, **light theme** | Theme toggle in the light state |
| `wallchart-flowchart-desktop.png` | Wall Chart → Flowchart tab, desktop | The SVG hourglass bracket: both Round-of-32 halves converging through the semi-finals into the Final, with the bronze Third Place Play-off in the waist |
| `wallchart-traditional-desktop.png` | Wall Chart → Traditional Bracket tab, desktop | The column-per-round layout, same underlying data as the Flowchart |
| `wallchart-tablet.png` | Wall Chart, tablet viewport | Responsive layout at a mid-size breakpoint |
| `match-detail-desktop.png` | Match Detail (`/match/:id`), desktop | A single fixture's full detail view |

## How these were captured

There's no automated screenshot pipeline in this repository (no
Playwright/Puppeteer script, no CI step) — these were captured manually
against a local dev server as part of preparing this repository for
public release, using the browser's own dark/light theme detection and
window sizing rather than any in-app mock or fixture override. If the
UI changes meaningfully, these should be recaptured the same way: run
`npm run dev` from `client/`, navigate to each route/viewport/theme
combination above, and export.
