# Timezone System

**Files:** `client/src/lib/timezone.ts`, `client/src/context/TimezoneContext.tsx`,
`client/src/utils/timeUtils.ts`, `client/src/components/fixtures/TimezoneSelector.tsx`.

## Why offsets, not IANA zone names

This app has no timezone database (no `Intl.DateTimeFormat` zone list, no
`moment-timezone`, no server-side zone lookup). The picker is a flat list
of **40 raw UTC offsets** (`TIMEZONE_OFFSETS` in `lib/timezone.ts`, from
`UTC-12:00` to `UTC+14:00`, including every real-world half-hour and
45-minute offset: Newfoundland's `-03:30`, Chatham Islands' `+12:45`,
Nepal's `+05:45`, and so on).

The trade-off this makes deliberately: it can't say "Asia/Kolkata" or
apply that zone's DST rules automatically, but it also never needs a
timezone database dependency, never goes stale as political DST rules
change, and every offset is unambiguous — a user picks "UTC+05:30" and
gets exactly that, forever, no city-name guessing required. All match
time math is: `dayjs.utc(date).utcOffset(offsetMinutes)`.

## Auto mode and manual override

`TimezoneContext` holds one `TimezoneEntry` (`{ label, offset }`), used by
every page through `useTimezone()` (a thin re-export of the context — see
the doc comment in `hooks/useTimezone.ts` explaining it exists only so
older imports didn't need to change when the state moved into a shared
context).

- **Auto** (`isAuto: true`, the default): `detectLocalTimezone()` reads
  `-new Date().getTimezoneOffset()` (JS reports the offset with an
  inverted sign) and snaps to the nearest entry in `TIMEZONE_OFFSETS`,
  rounding to the nearest 30 minutes if the device's exact offset isn't
  in the list. While auto is active, a `setInterval` re-checks the
  device's offset every 5 minutes — this exists specifically so a user
  who's traveling (crossing a zone boundary mid-tournament) sees times
  update without needing to touch the selector.
- **Manual**: choosing an explicit offset from `TimezoneSelector` calls
  `setTimezone()`, which persists the choice to `localStorage`
  (`wc2026_timezone`) and sets a `wc2026_timezone_manual` flag that
  disables the auto-detection interval. `resetToAuto()` clears the flag
  and re-detects immediately.

Both keys persist across sessions — a returning visitor sees their last
choice (or their current device offset, if they never overrode it)
immediately on load, read synchronously in `initialEntry()` before first
render (no flash of UTC).

## Stadium local time

Every 2026 World Cup venue city has a fixed offset for the tournament
window in `CITY_OFFSETS` — June–July 2026, meaning US and Canadian host
cities are on daylight time (EDT/CDT/PDT) and Mexican host cities are
not (Mexico abolished DST nationwide in 2022, so all Mexican venues stay
at a flat UTC-6). This is a **static, tournament-scoped table**, not a
general-purpose timezone database — it only needs to be correct for the
16 specific host cities during the specific weeks the tournament runs,
and it is.

`FixtureCard` and `MatchDetailPage` both call `getStadiumOffset(fixture.city)`
and show a small "stadium local time" line **only when it differs from
the viewer's selected offset** (`stadiumOffset !== offsetMin`) — if
you're already viewing in the stadium's own zone, the second time line
would be redundant, so it's suppressed.

## What's genuinely not implemented

There is no DST *transition* handling beyond the fixed June–July window
above — if a user were to pick an offset that itself observes DST
differently across the tournament's ~5-week span, this app would not
detect that (it wasn't a real concern, since the tournament window is
short and the picker is offset-based, not zone-based, by design). This
is a limitation of the offset model, not an oversight to be fixed inside
this system — moving to true IANA zones would be a design change, not a
bug fix, and isn't planned (see the Roadmap in the root
[`README.md`](../README.md)).
