# Design

Visual system captured from `client/src/styles/globals.css` and components.

## Theme

Dark-first ("stadium at night"), full light variant via `[data-theme="light"]`
CSS-custom-property overrides. Theme toggles at runtime; `meta[theme-color]`
follows.

## Color

| Token | Dark | Light | Role |
|---|---|---|---|
| `--bg-primary` | `#0a0a0f` | `#f0f0f5` | page |
| `--bg-glass` | `rgba(18,18,28,0.65)` | `rgba(255,255,255,0.72)` | cards |
| `--accent-gold` | `#d4af37` | `#b8941f` | primary accent (earned moments) |
| `--accent-cyan` | `#00f0ff` | `#0094a8` | knockout-stage badges |
| `--accent-rose` | `#ff2e63` | `#c4003a` | destructive/postponed |
| `--text-primary` | `#ffffff` | `#1a1a2e` | headings/body |
| `--text-secondary` | `#a0a0b0` | `#4a4a6a` | secondary |
| `--text-muted` | `#6b6b7b` | `#8888aa` | metadata |
| `--border-glass` | `rgba(255,255,255,0.08)` | `rgba(0,0,0,0.08)` | hairlines |

Strategy: restrained — tinted near-black surfaces, one gold accent ≤10% of
surface, flags supply the saturation.

## Typography

- Family: **Urbanist** (300–900), Google Fonts, loaded with `crossorigin`
  for export embedding. Single family, weight-contrast pairing:
  900 display / 700 labels / 400–500 body.
- Numerals: `font-variant-numeric: tabular-nums` (`.tabular`) for all times,
  scores, countdowns. `ui-monospace` for countdown digits.
- Root scale: 14px mobile → 18px at 1920px (rem-based components scale).

## Components

- `.glass-card` — primary surface: `--bg-glass`, 16px radius,
  `backdrop-filter: blur(20px) saturate(180%)`, `@supports` fallback.
- `.glass-panel` — 24px radius, stronger blur (wall chart bracket).
- `.glass-input` — 12px radius inputs/selects, theme-aware `color-scheme`.
- `.group-badge` (gold pill) / `.stage-badge` (cyan pill) /
  `.stage-badge-final` (gold gradient + glow, Final only).
- `.fixture-card-bg` — split L/R team-flag backgrounds, masked toward the
  center line, opacity 0.10 dark / 0.08 light / 0.12 mobile + top scrim.
- `.match-number`, `.nav-link` (animated gold underline), `.champion-slot`.

## Radius logic

12px interactive (inputs, buttons) · 16px cards · 24px panels · 999 pills.

## Motion

- Library: Framer Motion 11 + CSS keyframes.
- Page transitions: fade + 16px rise, 280ms easeInOut, `AnimatePresence`.
- Cards: enter fade-up 300ms (stagger capped at index 10), hover lift
  -3px spring (stiffness 320), tap 0.985.
- Ambient: `meshMove` 20s background drift; gold shimmer on champion.
- `prefers-reduced-motion`: global CSS kill-switch (0.01ms).

## Layout

- Containers: `max-w-5xl → 6xl → 7xl` by breakpoint; px-4/6/8 gutters.
- Fixtures grid: 1 col → 2 (sm) → 3 (1440px+).
- Wall chart: 1→2→3→4 column group cards; bracket scrolls horizontally
  with snap points.
- Z-scale: nav 50 > content 10 > backgrounds -1.
