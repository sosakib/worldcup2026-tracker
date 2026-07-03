/**
 * Official FIFA World Cup 2026 knockout bracket adjacency, keyed by
 * `match_number`. Source: `server/scripts/data/wc26.matches.json`'s
 * `home_team_label`/`away_team_label` fields (e.g. "Winner Match 74") — the
 * authoritative seed data used to generate this app's own fixtures/wallchart
 * JSON. That progression info is not carried into the static export (R16+
 * ship with literal "TBD" team names), so it's restored here rather than
 * guessed, and used to propagate real winners forward automatically.
 *
 * Each entry: match_number → [homeFeedsFromMatchNumber, awayFeedsFromMatchNumber].
 */
export const KNOCKOUT_FEEDS: Record<number, [number, number]> = {
  89: [74, 77],
  90: [73, 75],
  91: [76, 78],
  92: [79, 80],
  93: [83, 84],
  94: [81, 82],
  95: [86, 88],
  96: [85, 87],
  97: [89, 90],
  98: [93, 94],
  99: [91, 92],
  100: [95, 96],
  101: [97, 98],
  102: [99, 100],
  103: [101, 102], // third-place: fed by the LOSERS of the semi-finals
  104: [101, 102], // final: fed by the WINNERS of the semi-finals
};

/** The one match number whose feed is loser-based rather than winner-based. */
export const THIRD_PLACE_MATCH_NUMBER = 103;

/**
 * Inverse of `KNOCKOUT_FEEDS`: match_number → the match_number its winner
 * advances into. Excludes the third-place match's edge (103 is loser-fed,
 * not part of the winner-advancement chain a team's flag travels along).
 */
export const KNOCKOUT_PARENT: Record<number, number> = (() => {
  const parent: Record<number, number> = {};
  for (const [parentStr, children] of Object.entries(KNOCKOUT_FEEDS)) {
    const p = Number(parentStr);
    if (p === THIRD_PLACE_MATCH_NUMBER) continue;
    for (const child of children) parent[child] = p;
  }
  return parent;
})();
