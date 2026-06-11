# Product

## Register

product

## Users

Football fans worldwide planning their World Cup 2026 viewing. They arrive on
phones and desktops, often in the evening, across every timezone on earth —
the tournament is in North America but the audience is global. Their job:
"when does my team play, in MY time, and where?" Secondary job: share a
team's schedule with friends (story export).

## Product Purpose

A fixtures explorer for the first 48-team, 104-match World Cup (June 11 –
July 19, 2026, USA/Mexico/Canada). All matches in the visitor's timezone with
stadium local time alongside, filterable by country/group/stage/date, a wall
chart with group tables and knockout bracket, and a 9:16 story-image export
per team. Success: a fan finds their team's next kickoff in under five
seconds and trusts the time.

## Brand Personality

Broadcast-grade matchday. Premium, electric, composed — the feeling of a
stadium at night: dark surfaces, floodlit gold, flags as texture. Confident
like a title sequence, never gimmicky.

## Anti-references

- Generic SaaS dashboard chrome (sidebars, KPI hero-metric cards)
- Sports-news clutter (ESPN/livescore ad-grid density)
- Bootstrap sportsbook look (neon green CTAs, table-everything)
- AI-slop glass: blur on everything, uniform fade-ins, pulsing badges

## Design Principles

1. **Kickoff first** — the time is the product; it must be readable in one
   glance, in the user's own zone, with no ambiguity.
2. **Gold is earned** — the gold accent marks what matters (the Final,
   selected team, active state). If everything glows, nothing does.
3. **Motion whispers** — animation confirms and orients; it never performs.
   Frequent interactions (filters, toggles) stay near-instant.
4. **Every timezone is home** — auto-detect, never assume; stadium time is
   context, user time is truth.
5. **Flags as material** — national colors carry identity; the UI itself
   stays neutral dark glass so the flags do the talking.

## Accessibility & Inclusion

- WCAG AA contrast in both themes (4.5:1 body text)
- `prefers-reduced-motion` honored for CSS *and* JS-driven animation
- Keyboard reachable controls, visible focus, aria-labels on icon buttons
- Times also exposed as text (no icon-only meaning)
