# Automation: Winner Derivation, Bracket Propagation, and the Champion

This document is about the *logic*, not the data pipeline it runs inside
(see [`data-flow.md`](data-flow.md) for that). It also includes the real
bug histories, because the reasoning behind each piece of this system is
easier to follow with the concrete failure it was written to fix.

## 1. Deriving a winner

**File:** `client/src/lib/knockoutEngine.ts`, function `deriveOutcome()`.

```ts
function deriveOutcome(score: RawScore): MatchOutcome {
  // score = { ft, ht, et, p } — the shape the live feed provides
  if (score.p)  return { decidedBy: 'penalties',  winnerSide: /* higher pen score */ };
  if (score.et) return { decidedBy: 'extra_time', winnerSide: /* higher ET score */ };
  return           { decidedBy: 'regulation',     winnerSide: /* higher FT score, or null if a draw */ };
}
```

**Precedence is penalties → extra time → regulation**, always — a
1–1 draw with a `p: [3, 4]` field is a penalty win, full stop, regardless
of what the regulation score alone might suggest. This exists because of
a real early bug: the score sync originally only read the `ft` field, so
a knockout match that finished 1–1 and was decided on penalties rendered
as an unresolved draw for hours after the match actually ended.

**The "never guess" rule:** if `winnerSide` comes back `null` (a genuine
regulation draw, with no `et` or `p` data yet), nothing downstream is
allowed to treat that as decided. This single rule is what every other
piece of automation in this app is built on top of — the whole point of
"automatic" propagation is that it's not allowed to be automatic *wrong*.

## 2. The authoritative overlay

`reconcileKnockoutResults(fixtures, byNum, teamLookup)` takes every
knockout fixture and, if its official match number has a *played* result
in the live feed, **replaces** whatever team names and score the fixture
currently holds (which might be a standings-based prediction) with the
real teams and the real, fully-derived result. An unplayed match number
is left untouched — the standings prediction stays visible until there's
a real result to override it with.

This function is also where `winner_name` gets written onto a `Fixture`
— every later step (propagation, the Flowchart's progress-flag display,
the Champion) reads `winner_name`, never re-derives it.

## 3. Propagation: how a team "arrives" at its next round

**File:** `client/src/lib/knockoutEngine.ts`, function
`resolveKnockoutProgression()`. **File:**
`client/src/lib/knockoutAdjacency.ts` for the adjacency map itself.

The core idea: for every knockout fixture, look up which two earlier
matches feed it (`KNOCKOUT_FEEDS[matchNumber]`). If a feeder match is
`finished` and has a real `winner_name`, and this fixture's corresponding
slot is still the literal string `"TBD"`, fill it in with that winner's
name and ID.

```ts
for (const fixture of allKnockoutFixtures) {
  const [homeFeedNum, awayFeedNum] = KNOCKOUT_FEEDS[fixture.match_number] ?? [];
  const homeFeeder = byMatchNumber.get(homeFeedNum);
  if (homeFeeder?.status === 'finished' && fixture.home_team_name === 'TBD') {
    fixture.home_team_name = homeFeeder.winner_name;
    fixture.home_team_id   = /* the id belonging to that name on the feeder fixture */;
  }
  // ...same for away
}
```

This is a **single pass** — it doesn't need to walk round-by-round in
order, because every feeder's `winner_name` was already fully resolved
by step 2 (the authoritative overlay) before this function ever runs.
It's also **idempotent**: running it twice on the same data produces the
same result, which matters because it runs on every poll cycle, not just
once.

### Where the adjacency map came from

The real FIFA bracket structure — which Round-of-32 match feeds which
Round-of-16 slot, all the way up — is **not present** in this app's
static `fixtures.json`/`wallchart.json` exports; Round-of-16-and-later
matches ship with a bare `"TBD"` and no encoding of where that "TBD" is
supposed to come from. It *is* present in the original seed data
(`server/scripts/data/wc26.matches.json`), which has fields like
`home_team_label: "Winner Match 74"`. `KNOCKOUT_FEEDS` in
`knockoutAdjacency.ts` was built directly from reading that seed data —
every entry is traceable back to a real label in the source file, not
invented or assumed from bracket symmetry.

### The one inverted case: third place

Every entry in `KNOCKOUT_FEEDS` propagates a **winner** forward — except
one. The third-place play-off (`THIRD_PLACE_MATCH_NUMBER = 103`) is fed by
the two semi-final matches' **losers**. `resolveKnockoutProgression`
special-cases this single match number to use a `loserNameFor()` helper
instead of reading `winner_name` directly. Miss this case and the
third-place match either stays stuck on `"TBD"` forever (both semis
already decided, nobody ever "loses" into the slot) or — worse — shows
the wrong team, since a generic "propagate the winner" pass would put the
*wrong* team in the third-place match entirely.

### Bracket-side derivation, not per-team hardcoding

The Flowchart's "hourglass" shape needs to know which 16 Round-of-32
matches belong to the left half versus the right. This is **derived**,
not hardcoded: `sideOf(matchNumber)` in `bracketTreeLayout.ts` walks the
adjacency graph backward from the two semi-final match numbers
(`collectSubtree(101)` / `collectSubtree(102)`) to find every match that
transitively feeds into each semi. No team name or match number is ever
manually assigned to "left" or "right" — the split falls directly out of
the same adjacency data that drives propagation.

## 4. Round-of-16-and-later "arrival" preview

A subtlety worth calling out: once a team wins its Round-of-32 match, it
doesn't just sit invisibly waiting — its name is written into the
*next* round's fixture immediately (step 3 above), well before that next
match is actually played. The Flowchart's `HourglassBracket` reads that
already-propagated name directly to render a small "confirmed
participant" preview flag at the Round-of-16+ node — this required **no
new logic**, just reading a field the propagation engine was already
writing. This is a deliberate design choice: reusing the single source of
truth rather than adding a second, parallel "preview" computation that
could drift out of sync with it.

## 5. The Champion

There is no separate "champion" field anywhere that gets manually set.
The Champion shown on the Wall Chart is simply:

```ts
const champion = finalFixture?.winner_name ?? undefined;
```

— the fully-reconciled Final fixture's derived winner, nothing else. This
is deliberate: an earlier version of `fetchWallChart()` read `champion`
from the static JSON file (which is never dynamically computed and is
always empty), so the Champion badge could never update even once the
Final was actually played, regardless of the result. The fix wasn't to
add a "set champion" step — it was to stop reading a field that was never
wired to anything and instead derive it the same way everything else in
this pipeline is derived.
