import { KNOCKOUT_FEEDS, THIRD_PLACE_MATCH_NUMBER } from './knockoutAdjacency';

/**
 * Hourglass bracket geometry — two mirrored binary-tree brackets (16 teams
 * each) converging on a single Final/Champion point at the center, instead
 * of the earlier full-circle radial ring. Standard tournament-bracket tree
 * layout (each node's Y = average of its two children's Y), not polar math.
 */

export const ROUNDS = [
  'round_of_32',
  'round_of_16',
  'quarter',
  'semi',
  'final',
] as const;
export type RoundKey = (typeof ROUNDS)[number];
export const ROUND_INDEX: Record<RoundKey, number> = {
  round_of_32: 0,
  round_of_16: 1,
  quarter:     2,
  semi:        3,
  final:       4,
};

export const ROUND_LABELS: Record<RoundKey, string> = {
  round_of_32: 'Round of 32',
  round_of_16: 'Round of 16',
  quarter:     'Quarter-Finals',
  semi:        'Semi-Final',
  final:       'Final',
};

/** Official FIFA match numbers belonging to each internal (non-leaf) round. */
export const ROUND_MATCH_NUMBERS: Record<Exclude<RoundKey, 'round_of_32'>, number[]> = {
  round_of_16: [89, 90, 91, 92, 93, 94, 95, 96],
  quarter:     [97, 98, 99, 100],
  semi:        [101, 102],
  final:       [104],
};

/** The two match numbers whose subtrees define the left/right halves. */
const LEFT_SEMI = 101;
const RIGHT_SEMI = 102;
const FINAL_MATCH = 104;

// Canvas: a wide rectangle (not a square) — the hourglass shape is inherently
// landscape, 16 stacked leaves per side tapering to a center point.
export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 780;
const HALF_H = CANVAS_HEIGHT / 2;

// X offset (from center, mirrored by side) for each round's node column.
// Leaves sit furthest out; each round tapers inward; Final sits at x=0.
const ROUND_X: Record<RoundKey, number> = {
  round_of_32: 440, // match-node column (leaves sit further out, see LEAF_X)
  round_of_16: 320,
  quarter:     200,
  semi:        86,
  final:       0,
};
const LEAF_X = 560;

export interface TreePos { x: number; y: number; }
export type Side = 'left' | 'right';

/** Collect a match number and every match that (transitively) feeds it. */
function collectSubtree(matchNumber: number): Set<number> {
  const result = new Set<number>([matchNumber]);
  const feed = KNOCKOUT_FEEDS[matchNumber];
  if (feed) {
    for (const child of feed) {
      for (const m of collectSubtree(child)) result.add(m);
    }
  }
  return result;
}

const LEFT_MATCHES = collectSubtree(LEFT_SEMI);
const RIGHT_MATCHES = collectSubtree(RIGHT_SEMI);

/** Which half of the hourglass a knockout match belongs to (Final excluded — it's dead center). */
export function sideOf(matchNumber: number): Side {
  return RIGHT_MATCHES.has(matchNumber) && !LEFT_MATCHES.has(matchNumber) ? 'right' : 'left';
}

const ALL_R32_NUMBERS = Array.from({ length: 16 }, (_, i) => 73 + i); // official 73..88

/** The 8 round_of_32 match numbers on one side, ascending — derived from the adjacency graph, not an invented seeding. */
export function r32MatchNumbersForSide(side: Side): number[] {
  return ALL_R32_NUMBERS.filter(n => sideOf(n) === side).sort((a, b) => a - b);
}

/**
 * Precomputes every match/leaf position for the whole tree given the ordered
 * round_of_32 match numbers for one side (ascending match_number — a stable,
 * derived order, not an invented seeding). Returns lookup functions rather
 * than a flat object so callers don't need to know the internal cache shape.
 */
export function buildBracketTree(leftR32Numbers: number[], rightR32Numbers: number[]) {
  const leafPos = new Map<string, TreePos>();   // `${matchNumber}:${home|away}` -> pos
  const nodePos = new Map<number, TreePos>();    // matchNumber -> pos

  const layoutLeaves = (r32Numbers: number[], side: Side) => {
    const sign = side === 'left' ? -1 : 1;
    const leafSpacing = CANVAS_HEIGHT / (r32Numbers.length * 2 + 1);

    r32Numbers.forEach((matchNumber, i) => {
      const homeY = -HALF_H + leafSpacing * (2 * i + 1);
      const awayY = -HALF_H + leafSpacing * (2 * i + 2);
      leafPos.set(`${matchNumber}:home`, { x: sign * LEAF_X, y: homeY });
      leafPos.set(`${matchNumber}:away`, { x: sign * LEAF_X, y: awayY });
      nodePos.set(matchNumber, { x: sign * ROUND_X.round_of_32, y: (homeY + awayY) / 2 });
    });
  };

  layoutLeaves(leftR32Numbers, 'left');
  layoutLeaves(rightR32Numbers, 'right');

  // R16 -> QF -> SF, in that dependency order, so each round's Y-average
  // reads its feeders' already-computed positions from the previous pass.
  (['round_of_16', 'quarter', 'semi'] as const).forEach(round => {
    for (const matchNumber of ROUND_MATCH_NUMBERS[round]) {
      const feed = KNOCKOUT_FEEDS[matchNumber];
      const posA = nodePos.get(feed[0]);
      const posB = nodePos.get(feed[1]);
      if (!posA || !posB) continue;
      const side = sideOf(matchNumber);
      const sign = side === 'left' ? -1 : 1;
      nodePos.set(matchNumber, { x: sign * ROUND_X[round], y: (posA.y + posB.y) / 2 });
    }
  });

  // Final: average of the two semi-final nodes (computed, not hardcoded to
  // y=0, so it stays correct even if the two sides aren't perfectly symmetric).
  const leftSemiPos = nodePos.get(LEFT_SEMI);
  const rightSemiPos = nodePos.get(RIGHT_SEMI);
  if (leftSemiPos && rightSemiPos) {
    const finalY = (leftSemiPos.y + rightSemiPos.y) / 2;
    nodePos.set(FINAL_MATCH, { x: 0, y: finalY });
    // Third-place play-off: centered below the Final, in the hourglass's
    // empty waist. Fed by the two semi-final LOSERS — its connectors curve
    // down from the same semi nodes that feed the Final upward-in.
    nodePos.set(THIRD_PLACE_MATCH_NUMBER, { x: 0, y: finalY + 150 });
  }

  return {
    leafPos: (matchNumber: number, slot: 'home' | 'away'): TreePos =>
      leafPos.get(`${matchNumber}:${slot}`) ?? { x: 0, y: 0 },
    nodePos: (matchNumber: number): TreePos =>
      nodePos.get(matchNumber) ?? { x: 0, y: 0 },
  };
}

/** Smooth S-curve connector between two tree nodes (classic bracket look). */
export function treeConnectorPath(from: TreePos, to: TreePos): string {
  const midX = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
}
