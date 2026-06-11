# Audit Report - FIFA World Cup 2026 App

Compiled from three lenses: impeccable (audit + critique), design-motion-principles
(Kowalski / Krehel / Tompkins), and taste-skill (anti-slop framework).
Date: 2026-06-10. Surfaces: Fixtures, Wall Chart, Match Detail, Navbar, Story export.

---

## Critical Issues (must fix)

1. **Framer Motion ignores `prefers-reduced-motion`.**
   The CSS kill-switch (`globals.css` reduced-motion block) only stops CSS
   animations/transitions. Every Framer animation (page transitions, card
   entrances, hover springs, mobile menu, themed background fades) runs via
   JS inline styles and is unaffected. Vestibular-safety gap on 100% of JS
   motion. Fix: wrap the app in `<MotionConfig reducedMotion="user">`.
   *(Motion skill: accessibility is not optional. All three lenses agree.)*

2. **Em-dashes in visible UI copy.**
   - `FixturesPage` header: `June 11 — July 19, 2026`
   - `TimezoneSelector`: `Auto — UTC+06:00`
   *(taste-skill 9.G: zero-dash rule, the #1 AI tell.)*

3. **Light-mode muted text fails WCAG AA.**
   `--text-muted: #8888aa` on `#f0f0f5` ≈ 3.4:1 (needs 4.5:1). Used for
   venue lines, countdowns, date headers, header subline - real content,
   not decoration. *(impeccable: the single biggest "AI design" readability
   failure.)*

4. **Double hover-lift on every fixture card.**
   Framer `whileHover={{ y: -3 }}` on the wrapper AND CSS
   `.glass-card:hover { translateY(-2px) }` (-6px at ≥1024px) on the child
   both fire: a -5px to -9px compound lift with two competing shadow
   transitions on ~100 cards. *(Anti-checklist: hover-scale-on-everything;
   also a correctness bug - two motion systems own the same gesture.)*

## Important Issues (should fix)

5. **Stagger on two lists in the same product** - fixture cards AND wall
   chart group cards both index-stagger; WallChartPage adds a
   `staggerChildren` container on top. *(Anti-checklist: stagger-spam
   flags at ≥2.)* Keep the fixtures moment, flatten group cards.

6. **Page transition too slow for a tool.** `mode="wait"` + 280ms easeInOut
   each way ≈ 560ms perceived. Product register: 150-250ms. Exit should be
   subtler/faster than enter *(Krehel)*.

7. **Gradient text used as default gold** (`.text-gradient-gold` on FT
   scores, group headers, detail score). *(impeccable absolute ban:
   gradient text - decorative, never meaningful.)* Replace with solid
   `--accent-gold` + weight. Exception kept: `winner-shimmer` on the
   champion slot only - an earned, single celebration moment *(Tompkins,
   selective)*.

8. **AI-purple in the mesh background.** `rgba(138,43,226,0.08)` radial in
   `.mesh-bg` - the one purple in an otherwise gold/cyan system.
   *(taste-skill: the Lila tell.)*

9. **Decorative blur on inputs.** `.glass-input` carries
   `backdrop-filter: blur(10px)` on every select/input - glass with no
   purpose (inputs sit on opaque-enough surfaces); costs GPU on mobile.
   *(impeccable: glassmorphism rare and purposeful.)* Cards/nav keep glass
   (signature material); inputs go solid token surface.

10. **No visible `:focus-visible` styling** on buttons/pills/links (inputs
    have it). Keyboard users get default UA outline at best, clipped by
    rounded shapes. Add a gold focus ring token.

11. **`transition-all` on nav links** (Tailwind class in `Navbar`).
    Scope to color; `all` invites accidental layout transitions.

## Motion Gaps (missing animations)

12. **Theme toggle icon** swaps Sun/Moon instantly - a state change with no
    transition *(Krehel: even 150ms reads as polish)*.
13. **Empty state** ("No fixtures found") pops in - single soft fade
    earns it, no stagger.
14. ~~Countdown digits~~ - correctly NOT animated (ticks every second;
    frequency gate says never animate). No change.
15. **Filter result swaps** - new cards mount with entrance, removed
    vanish instantly. Acceptable per Kowalski (filters are high-frequency);
    explicitly leaving alone to avoid exit-choreography on a utility action.

## AI-Slop Tells detected

- Em-dashes in UI (item 2). **Fail → fix.**
- Gradient text (item 7). **Fail → fix.**
- AI-purple radial (item 8). **Fail → fix.**
- Uniform entrance on two list types + container stagger (item 5). **Fix.**
- Pulsing indicators: none (skeleton pulse is a loading surface, allowed).
- Scroll cues, locale strips, version labels, section-number eyebrows,
  decorative dots, fake screenshots, div-mockups: **none found.**
- `·` separator usage: ≤1 per line everywhere. **Pass.**
- Glassmorphism: heavy but it IS the brand material (preserve per
  redesign-protocol); trimmed where decorative (item 9).

## Typography & Hierarchy problems

16. **Single-family ceiling.** Urbanist carries everything. Fine for the
    product register, but page identity moments (h1, wordmark, champion,
    story headline) have no display voice; the h1 is just "bigger bold
    Urbanist". Fix: add **Anton** (ultra-condensed grotesque - broadcast
    matchday graphics DNA) for display-only slots: page titles, navbar
    "2026", champion name, story team name. Urbanist stays for ALL UI
    labels, buttons, body, data *(product register: no display fonts in
    labels/data)*. Pairing axis: ultra-condensed display vs geometric sans.
17. Letter-spacing on h1s currently `tracking-tight` - safe; Anton needs
    a slight positive track at large sizes (set `0.01em`).
18. Dead exports muddy the type system: `DID_YOU_KNOW`, `TIMEZONE_OPTIONS`
    (shared/types), `.text-gradient-gold-animated`, `.flag-bg` legacy CSS
    block - unused. Delete.

## Layout & Spacing issues

19. No nested cards, nav is 72px/single-line, containers consistent,
    radius logic already documented (12/16/24/pill). **Pass.**
20. Date-group headers + grid rhythm consistent. **Pass.**
21. Minor: `.fixture-card-center-line` overlaps the top scrim on mobile -
    visual noise at 375px; start the line below the badge row. (Cosmetic,
    low priority - deferred.)

## Color & Visual problems

22. Contrast (item 3) is the only AA failure found; dark-mode muted
    (#6b6b7b on #0a0a0f ≈ 4.8:1) passes.
23. Purple radial (item 8).
24. Accent discipline otherwise good: gold = selection/finals, cyan =
    knockout badges, rose = postponed. One accent per meaning, locked
    across pages. **Pass.**
