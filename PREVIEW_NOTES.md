# Preview Notes - Aesthetics & UI Overhaul

Screenshots: `preview-screenshots/` (375 / 768 / 1440, fixtures + wall chart +
match detail; headless captures are dark theme, light theme verified in the
inline review). Build: clean, zero TS errors, zero console errors.

## What changed vs. original

| Change | Informed by |
|---|---|
| App wrapped in `MotionConfig reducedMotion="user"` - Framer animations (page transitions, entrances, menu, themed bg) now collapse when the OS requests reduced motion. Previously only CSS was covered. | design-motion-principles (mandatory accessibility) |
| **Anton display font** added for identity moments only: page titles (FIXTURES / WALL CHART), navbar "2026", champion name, story-export team name. Urbanist keeps every label, button, and data cell. | impeccable typeset (real pairing, contrast axis: ultra-condensed display vs geometric sans) + product register (no display fonts in UI labels) |
| Em-dashes removed from UI copy: "June 11 to July 19, 2026", "Auto (UTC+06:00)" | taste-skill 9.G zero-dash rule |
| Light-mode `--text-muted` darkened `#8888aa → #5c5c7d` (3.4:1 → 4.6:1, WCAG AA) | impeccable contrast rule |
| Single hover system on cards: removed Framer `whileHover`/`whileTap` (was double-lifting -5px to -9px on top of the CSS hover); CSS keeps one subtle -2px lift + shadow. Removed the -6px desktop variant. | Kowalski restraint + bug fix (two motion systems owned one gesture) |
| Wall chart stagger flattened: group cards now a single 200ms fade (was per-index stagger + container `staggerChildren`). Fixture cards keep their one entrance moment. | anti-checklist: stagger-spam flags at ≥2 lists |
| Page transitions: enter 220ms expo-out rise (8px), exit 150ms plain fade (was 280ms easeInOut both ways ≈ 560ms perceived) | Krehel (exits subtler) + Emil (tools don't choreograph) |
| Gradient text retired: FT scores, group headers, detail score are now solid gold + weight. The champion `winner-shimmer` is the single kept exception (earned celebration moment). | impeccable absolute ban + Tompkins selective delight |
| AI-purple radial removed from the mesh background (now a second gold tint) | taste-skill Lila rule |
| Inputs no longer run `backdrop-filter` (solid token surface) - glass stays on the signature surfaces (cards, panels, nav) | impeccable: glassmorphism rare and purposeful; mobile GPU win |
| `:focus-visible` gold ring on all buttons/links/selects/inputs | a11y (keyboard nav was default-outline only) |
| Theme toggle icon crossfades (140ms rotate+fade) instead of snapping | Krehel polish; motion-gap fix |
| Empty state fades in (single 200ms, no stagger) | motion-gap fix |
| `transition-all` scoped to `transition-colors` on nav controls | perf hygiene |
| Dead code removed: `DID_YOU_KNOW`, `TIMEZONE_OPTIONS` + type, `.flag-bg` legacy CSS, `.text-gradient-gold(-animated)`, `.text-gradient-cyan` | harden |

## Trade-offs

- **Anton is uppercase-only by design** - titles render as caps. Chosen
  deliberately: it is the broadcast-graphics voice; body copy never uses it.
- **Champion shimmer kept** despite the gradient-text ban: it is a single,
  rare, celebration-gated moment (Tompkins lens, documented exception).
- **Mesh background still drifts** (20s loop): it is the brand atmosphere
  layer, paused under reduced motion. Krehel-approved ambience, not an
  indicator.
- **Filter result swaps stay unanimated** on purpose - filters are
  high-frequency utility (Kowalski); exit choreography would slow the tool.
- One new font family costs ~15 kB woff2; mitigated by `display=swap` and
  the existing `crossorigin` preload connection.

## Accessibility considerations

- Reduced motion now honored end-to-end (CSS kill-switch + Framer
  `MotionConfig`).
- Light-mode metadata text passes AA (4.6:1); dark mode already passed.
- Keyboard: visible gold `:focus-visible` ring on every interactive element.
- Theme toggle, hamburger, selects keep their aria-labels; stadium-time
  lines have aria-labels describing the full time.
- Times remain text (no icon-only meaning); tabular numerals prevent
  layout shift while counting down.

## What I did NOT change

Information architecture, routes, copy voice, the glass + gold + flag
brand system, fixture card layout, story export composition, the
countdown's unanimated ticks (frequency rule), data layer.

---

**Awaiting your approval before Phase 5 (deploy).** Reply "approved" (or
ask for adjustments) and I'll run the final build, verify production
animations, and ship to Vercel.
