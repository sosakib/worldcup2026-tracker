# Data Flow

This is the most important document in the repo if you're going to modify
anything touching the knockout bracket. Nearly every serious bug this
project has hit (see [`../PROGRESS.md`](../PROGRESS.md) for the real,
dated history) came from **two views reading data through slightly
different paths** and quietly disagreeing with each other. The fix was
always the same: collapse back to one pipeline.

## The one pipeline

Every page — Fixtures, Results, Match Detail, and *both* Wall Chart
bracket views — ultimately reads from the same function:
`fetchAllFixtures()` in `client/src/lib/staticApi.ts`. It runs these steps,
in this exact order, and the order matters:

```
1. axios.get('/data/fixtures.json')        Raw fixture skeletons, bundled at build time.
                                             Knockout stage team names are literal
                                             placeholder strings at this point — group
                                             matches have real teams, but a Round-of-16
                                             fixture's home_team_name is just "TBD".

2. fetchScoreData()                         Fetches openfootball's live JSON feed and
                                             parses it into two lookup maps:
                                             - byKey: "team1|team2" → result (name-pair join)
                                             - byNum: official match number → result
                                                (the authoritative join, see below)

3. applyFinalScores(fixtures, byKey)        Overlays scores onto GROUP matches by matching
                                             team-name pairs. Group matches already have
                                             real team names, so this works immediately.

4. recomputeStandings(standings, fixtures)  Rebuilds group tables (points, goal difference,
                                             tiebreakers) from the fixtures that are now
                                             scored. The static standings.json ships with
                                             all-zero counters — this step is what makes
                                             the group tables real.

5. resolveFixtureLabels(fixtures, standings) Resolves knockout-stage GROUP placeholders —
                                             "Winner A", "Runner-up C", "Best 3rd (C/E/F)" —
                                             into real team names + IDs, using the
                                             standings just computed. This is a PREDICTION:
                                             it shows the current group leader before the
                                             group stage is even finished, and updates
                                             progressively as more group matches complete.

6. applyFinalScores(fixtures, byKey) again  Re-run now that knockout fixtures carry real
                                             team names — the first pass could never have
                                             matched "Runner-up A" to anything.

7. reconcileKnockoutResults(fixtures,       THE AUTHORITATIVE OVERLAY. For any knockout
   byNum, teamLookup)                        fixture whose match number has a PLAYED result
                                             in the openfootball feed, this REPLACES the
                                             standings-based prediction with the real teams
                                             and the real result — including extra-time and
                                             penalty-shootout scores, which step 3 doesn't
                                             know how to read.

8. resolveKnockoutProgression(fixtures)     Propagates decided winners (and, for the
                                             third-place match specifically, the two
                                             semi-final LOSERS) forward into the next
                                             round's still-"TBD" slots, using the official
                                             bracket adjacency. This is what makes
                                             "Canada wins Round of 32" → "Canada now shows
                                             up as Round of 16's confirmed participant"
                                             happen automatically, well before that
                                             Round-of-16 match is actually played.
```

**Steps 7 and 8 are the two most important, and the two that were missing
for the longest time in this project's history.** Step 7 is why a
knockout match's real score (including penalties) shows up correctly.
Step 8 is why winners actually advance instead of every downstream round
staying stuck on `"TBD"` forever.

## Why the join is by match number, not team name

Group-stage matches can be matched to the live feed by team-name pair,
because the teams are known in advance. **Knockout matches can't** — until
a knockout match is played, the app is only *predicting* who's in it
(from group standings), and that prediction is sometimes wrong until the
group stage fully resolves. If you tried to join "Germany vs Sweden"
(the standings prediction) against a feed that actually played "Germany
vs Paraguay", the join would simply fail to match anything.

The fix: this app's local fixture data carries a stable identifier,
`match_id_external` (formatted `wc26-N`), that maps 1:1 to the official
feed's own `num` field — a mapping that's true regardless of which teams
end up in the match. `reconcileKnockoutResults()` joins on this number,
not on team names, which is what makes it authoritative rather than
predictive.

## Winner and loser derivation

`lib/knockoutEngine.ts`'s `deriveOutcome()` is the single place winner
logic lives — every downstream function calls it, nothing re-implements
it. Precedence: **penalty shootout → extra time → regulation**. A
regulation draw with no penalty data yet returns `winnerSide: null` —
never a guess.

## The bracket adjacency — restored, not invented

The official FIFA knockout bracket structure (which Round-of-32 match
feeds which Round-of-16 slot, and so on up to the Final, plus the
third-place play-off's loser-based feed) is **not present** in this app's
static JSON exports — `fixtures.json` ships Round-of-16-and-later matches
with a literal `"TBD"` team name and no encoding of where that "TBD" is
supposed to come from.

It *is* present in the original seed data this app's JSON was generated
from (`server/scripts/data/wc26.matches.json`), which carries fields like
`home_team_label: "Winner Match 74"`. `lib/knockoutAdjacency.ts`'s
`KNOCKOUT_FEEDS` map was built by reading that seed data directly — it is
not guessed, not hand-derived from assumed symmetry, and not hardcoded
team names. The third-place match is the one entry in that map whose feed
is loser-based rather than winner-based
(`THIRD_PLACE_MATCH_NUMBER`), handled as an explicit special case
everywhere it matters.

## Two consumers, one source

`fetchAllFixtures()` feeds Fixtures, Results, Match Detail, and (via
`useKnockoutFixtures`) the Flowchart directly. `fetchWallChart()` — used
by the Traditional Bracket and the group-standings cards — is a thin
wrapper: it fetches the static `wallchart.json` structure (which groups
matches by round instead of as one flat list), runs the *exact same*
`reconcileKnockoutResults` + `resolveKnockoutProgression` pair over a
flattened view of it, and then re-splits the result back into rounds. The
third-place fixture specifically is attached from `fetchAllFixtures()`'s
output (`fixtures.data.find(f => f.stage === 'third_place')`) rather than
re-derived, because `wallchart.json`'s knockout object never had a
`third_place` key at all — this was the exact root cause of the
"third place appears in Fixtures but not in either bracket" bug.

The champion shown on the Wall Chart is derived the same way in both
paths: it's simply the fully-reconciled Final fixture's `winner_name`,
never a separately-maintained field.

## Caching and polling

React Query owns the cache. Fixtures/Wall Chart data has a 5-minute
`staleTime` with `refetchOnWindowFocus`; Results and the knockout-specific
hooks additionally poll every 4 minutes (`refetchInterval`) — frequent
enough to feel live for a tournament's pace, infrequent enough not to
hammer the public score feed. If the feed is unreachable, the last
successful response (cached in `localStorage` under `wc2026_scores` with
a 3-minute TTL) is served, and a sync-status indicator on the Results page
shows `fresh` / `cached` / `stale` accordingly.
