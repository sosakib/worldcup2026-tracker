# Design Strategy - Aesthetics & UI Overhaul

## Project Type

**Product UI with brand energy.** A consumer fixtures tool (filters, data,
timezones = product register), wearing matchday-broadcast identity (dark
glass, gold, flags). Mode: **Redesign - Preserve** (taste-skill 11.A):
the glass + gold + Urbanist system is established and good; this pass
removes slop, fixes accessibility, and sharpens identity. No IA changes,
no route changes, no copy rewrites beyond tell-removal.

## Motion Lens Weighting (design-motion-principles)

- **Primary: Jakub Krehel (polish).** Shipped consumer product; motion
  should read as production refinement - subtle hover transitions, faster
  exits than enters, state changes that never snap.
- **Secondary: Emil Kowalski (restraint).** Filters, theme toggle,
  timezone select, pagination are high-frequency: near-instant, no
  choreography. Page transition capped at ~200ms. Countdown never animates.
- **Selective: Jhey Tompkins (delight).** Reserved for earned moments
  only: champion shimmer, the Final's gold glow, the story export.
  Nothing else loops or performs.

## Taste-Skill Dials

- **DESIGN_VARIANCE: 4** - disciplined grid, centered card internals;
  identity comes from material (glass, flags) not layout chaos.
- **MOTION_INTENSITY: 4** - entrances + hovers + 200ms transitions;
  no scroll-driven choreography, no magnetic physics. Claimed = shown.
- **VISUAL_DENSITY: 5** - data-forward cards, comfortable but not airy.

## Execution Plan (mapped to audit items)

| # | Change | Audit item | Skill |
|---|---|---|---|
| A | `MotionConfig reducedMotion="user"` app-wide | 1 | motion (mandatory) |
| B | Remove UI em-dashes (header range → "to", selector → parens) | 2 | taste 9.G |
| C | Light `--text-muted` → `#5c5c7d` (≥4.5:1) | 3 | impeccable |
| D | One hover system: strip Framer whileHover/whileTap from cards; CSS -2px lift only; delete -6px desktop rule | 4 | Emil/Jakub |
| E | Flatten group-card stagger + container staggerChildren → single 200ms fade | 5 | anti-checklist |
| F | Page transition: enter 220ms ease-out y8, exit 150ms fade | 6 | Krehel/Emil |
| G | Gradient text → solid gold (cards, group headers, detail); keep champion shimmer only; delete dead animated class | 7, 18 | impeccable ban |
| H | Mesh purple radial → deep gold tint | 8 | taste Lila rule |
| I | `.glass-input`: drop backdrop-filter, solid token surface | 9 | impeccable |
| J | `:focus-visible` gold ring on buttons/pills/links | 10 | a11y |
| K | Nav links: transition color only | 11 | perf |
| L | Theme toggle icon crossfade (140ms) | 12 | Krehel |
| M | Empty state: single fade-in | 13 | Krehel |
| N | Anton display font: h1s, navbar "2026", champion, story headline; Urbanist keeps all UI/labels/data | 16, 17 | impeccable typeset |
| O | Delete dead exports/CSS (`DID_YOU_KNOW`, `TIMEZONE_OPTIONS`, `.flag-bg`, animated gradient) | 18 | harden |

Hard rules honored: no Inter, no purple-blue gradients, no nested cards,
no pure #000 (page is #0a0a0f / #1a1a2e ink), no bounce/elastic, no new
pulsing/blur entrances, reduced-motion everywhere, **no deploy before
preview approval**.
