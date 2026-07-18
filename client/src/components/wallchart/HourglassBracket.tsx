import { useRef, useState, useCallback, useEffect, useReducer, useMemo, JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Trophy, ZoomIn, ZoomOut, Maximize2, RefreshCw } from 'lucide-react';
import { Fixture } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { useKnockoutFixtures } from '../../hooks/useKnockoutFixtures';
import { useLiveMatches } from '../../hooks/useLiveMatches';
import { isInPlay } from '../../lib/liveMatch';
import { KNOCKOUT_FEEDS, KNOCKOUT_PARENT, THIRD_PLACE_MATCH_NUMBER } from '../../lib/knockoutAdjacency';
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, ROUND_LABELS, ROUND_MATCH_NUMBERS,
  buildBracketTree, treeConnectorPath, r32MatchNumbersForSide, sideOf,
  RoundKey,
} from '../../lib/bracketTreeLayout';

/**
 * Hourglass knockout bracket: two mirrored 16-team trees converge on a single
 * Final/Champion point at the center (see `bracketTreeLayout.ts`). Every
 * internal node's PRIMARY content is the winning team's flag — never a bare
 * score — and a team's flag slides forward to its next node the moment that
 * match resolves, rather than popping into place.
 */

// ── Zoom / pan (unchanged mechanics from the prior radial version) ─────────

interface ZoomState { x: number; y: number; scale: number; }
type ZoomAction =
  | { type: 'wheel'; delta: number }
  | { type: 'pan'; dx: number; dy: number }
  | { type: 'reset' }
  | { type: 'zoom_in' }
  | { type: 'zoom_out' };

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;

function zoomReducer(state: ZoomState, action: ZoomAction): ZoomState {
  switch (action.type) {
    case 'wheel': {
      const factor = action.delta < 0 ? 1.12 : 0.88;
      return { ...state, scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, state.scale * factor)) };
    }
    case 'pan': return { ...state, x: state.x + action.dx, y: state.y + action.dy };
    case 'zoom_in': return { ...state, scale: Math.min(MAX_SCALE, state.scale * 1.2) };
    case 'zoom_out': return { ...state, scale: Math.max(MIN_SCALE, state.scale / 1.2) };
    case 'reset': return { x: 0, y: 0, scale: 1 };
    default: return state;
  }
}

function getMatchStatus(f: Fixture, live: Map<number, any>): 'live' | 'finished' | 'upcoming' {
  if (isInPlay(live.get(f.id))) return 'live';
  if (f.status === 'finished' && f.home_score != null) return 'finished';
  return 'upcoming';
}

/** All internal (non-leaf) match numbers the hourglass renders, R32 through
 *  Final — INCLUDING the third-place play-off (103), which sits centered
 *  below the Final and is fed by the two semi-final losers. Its earlier
 *  exclusion here was the exact reason the play-off appeared in Fixtures
 *  but never in the Flowchart. */
const INTERNAL_MATCH_NUMBERS = Array.from({ length: 32 }, (_, i) => 73 + i);

/** Node radius grows toward the center — the stakes (and the flag) get bigger. */
function nodeRadius(matchNumber: number): number {
  if (matchNumber === 104) return 34;               // Final / Champion
  if (matchNumber === 101 || matchNumber === 102) return 26; // Semi
  if (matchNumber >= 97) return 22;                  // Quarter
  if (matchNumber >= 89) return 19;                  // Round of 16
  return 17;                                         // Round of 32
}

/** Short 3-letter abbreviation for tight SVG labels. */
function abbr(name?: string): string {
  if (!name || name === 'TBD') return 'TBD';
  const iso = getIsoCode(name);
  if (iso) return iso.toUpperCase().slice(0, 3);
  return name.slice(0, 3).toUpperCase();
}

// ── Flag circle (crop-safe: full 2r×2r box, fixed from the prior radial bug) ─

function FlagCircle({
  team, cx, cy, r, dimmed = false, glow = false, instanceKey,
}: {
  team: string; cx: number; cy: number; r: number;
  dimmed?: boolean; glow?: boolean;
  /** Disambiguates this instance's clipPath id — the same team's flag can
   *  render simultaneously as a static leaf, a progress-flag, and an R16+
   *  preview. SVG ids must be document-unique; sharing one across instances
   *  made every non-first instance clip against the WRONG circle's geometry
   *  (a different node's absolute cx/cy), rendering as an empty circle even
   *  though the <image> element itself was perfectly correct. */
  instanceKey: string;
}) {
  const iso = getIsoCode(team);
  const clipId = `hf-${instanceKey}-${team.replace(/\s+/g, '-').toLowerCase()}`;
  if (!iso) return null;

  return (
    <g style={{ opacity: dimmed ? 0.25 : 1, transition: 'opacity 0.25s ease' }}>
      <defs>
        <clipPath id={clipId}><circle cx={cx} cy={cy} r={r} /></clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={r}
        fill="var(--bg-elevated)"
        stroke={glow ? 'var(--accent-gold)' : 'var(--border-glass-hover)'}
        strokeWidth={glow ? 2 : 1}
        style={glow ? { filter: 'drop-shadow(0 0 6px rgba(212,175,55,0.7))' } : undefined}
      />
      {/* Full 2r×2r square box + slice crops-to-cover regardless of the
          flag's native aspect ratio (Switzerland 1:1 vs most others ~3:2). */}
      <image
        href={getFlagUrl(team, 'w80')}
        x={cx - r} y={cy - r}
        width={r * 2} height={r * 2}
        clipPath={`url(#${clipId})`}
        preserveAspectRatio="xMidYMid slice"
      />
    </g>
  );
}

/** Neutral empty ring for an undecided/unoccupied node — never a bare dash. */
function PlaceholderRing({ cx, cy, r, stroke = 'var(--border-glass-hover)' }: {
  cx: number; cy: number; r: number; stroke?: string;
}) {
  return (
    <circle cx={cx} cy={cy} r={r}
      fill="var(--bg-glass-strong)"
      stroke={stroke}
      strokeWidth={1}
      strokeDasharray="3 3"
    />
  );
}

export default function HourglassBracket() {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { champion, teamFixtureIds, byMatchNumber, isLoading } = useKnockoutFixtures();

  // byMatchNumber spans ALL knockout fixtures including the third-place
  // play-off, which lives outside the championship-path `rounds` grouping —
  // live tracking and hover lookups must cover it too.
  const allKnockout = [...byMatchNumber.values()];
  const liveMap = useLiveMatches(allKnockout);

  // Static geometry — the tree shape never changes, only its data.
  const { leftR32, rightR32, tree } = useMemo(() => {
    const left = r32MatchNumbersForSide('left');
    const right = r32MatchNumbersForSide('right');
    return { leftR32: left, rightR32: right, tree: buildBracketTree(left, right) };
  }, []);

  // Hover & interaction state
  const [hoveredTeam, setHoveredTeam] = useState<string | null>(null);
  const [hoveredFixtureId, setHoveredFixtureId] = useState<number | null>(null);

  // Zoom/pan
  const [zoom, dispatchZoom] = useReducer(zoomReducer, { x: 0, y: 0, scale: 1 });
  const isDragging = useRef(false);
  // Mirrors isDragging as state purely for the cursor style below — reading
  // a ref's .current during render doesn't trigger a re-render on change, so
  // the grab/grabbing cursor never actually updated while dragging without this.
  const [isDraggingState, setIsDraggingState] = useState(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => { e.preventDefault(); dispatchZoom({ type: 'wheel', delta: e.deltaY }); };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if ((e.target as SVGElement).closest('[role="button"]')) return;
    isDragging.current = true;
    setIsDraggingState(true);
    lastPointer.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as SVGElement).setPointerCapture(e.pointerId);
  }, []);
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const dx = (e.clientX - lastPointer.current.x) / zoom.scale;
    const dy = (e.clientY - lastPointer.current.y) / zoom.scale;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    dispatchZoom({ type: 'pan', dx, dy });
  }, [zoom.scale]);
  const onPointerUp = useCallback(() => {
    isDragging.current = false;
    setIsDraggingState(false);
  }, []);

  // Cursor-reactive parallax tilt on the whole chart — subtle, a few degrees
  // max, skipped entirely under reduced motion.
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const onContainerMouseMove = useCallback((e: React.MouseEvent) => {
    if (reducedMotion) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -3, y: px * 3 }); // rotateX, rotateY — kept small & premium
  }, [reducedMotion]);
  const onContainerMouseLeave = useCallback(() => setTilt({ x: 0, y: 0 }), []);

  // Highlight sets (hover a team → its whole journey; hover a match → itself)
  const highlightedFixtureIds = useMemo(() => {
    if (hoveredTeam) return teamFixtureIds.get(hoveredTeam) ?? new Set<number>();
    if (hoveredFixtureId) return new Set([hoveredFixtureId]);
    return null;
  }, [hoveredTeam, hoveredFixtureId, teamFixtureIds]);

  const isFixtureDimmed = useCallback((id: number) =>
    !!highlightedFixtureIds && !highlightedFixtureIds.has(id), [highlightedFixtureIds]);
  const isTeamHighlighted = useCallback((name: string) => {
    if (!highlightedFixtureIds) return false;
    const ids = teamFixtureIds.get(name);
    if (!ids) return false;
    for (const id of ids) if (highlightedFixtureIds.has(id)) return true;
    return false;
  }, [highlightedFixtureIds, teamFixtureIds]);
  const isTeamDimmed = useCallback((name: string) =>
    !!highlightedFixtureIds && !isTeamHighlighted(name), [highlightedFixtureIds, isTeamHighlighted]);

  const handleFixtureClick = useCallback((fixture: Fixture) => navigate(`/match/${fixture.id}`), [navigate]);

  // ── Per-team "furthest won" node — this IS the progression animation:
  //    each team's flag is a single, stably-keyed element whose target
  //    position updates as they keep winning, so Framer tweens it forward
  //    node-by-node instead of popping it into place. ──────────────────────
  const furthestWonNode = useMemo(() => {
    const result = new Map<string, number>(); // team name -> match_number
    for (const matchNumber of [...leftR32, ...rightR32]) {
      const r32Fixture = byMatchNumber.get(matchNumber);
      if (!r32Fixture?.winner_name) continue;
      const team = r32Fixture.winner_name;
      let current = matchNumber;
      // Walk forward while this team keeps winning each subsequent match.
      while (true) {
        const parent = KNOCKOUT_PARENT[current];
        if (parent == null) break; // reached the Final — no further parent
        const parentFixture = byMatchNumber.get(parent);
        if (!parentFixture || parentFixture.winner_name !== team) break;
        current = parent;
      }
      result.set(team, current);
    }
    return result;
  }, [byMatchNumber, leftR32, rightR32]);

  // ── Connectors ──────────────────────────────────────────────────────────
  const connectors: JSX.Element[] = [];
  for (const matchNumber of INTERNAL_MATCH_NUMBERS) {
    const fixture = byMatchNumber.get(matchNumber);
    const to = tree.nodePos(matchNumber);
    const dimSelf = fixture ? isFixtureDimmed(fixture.id) : false;

    if (matchNumber <= 88) {
      // R32: connects from the two team leaves.
      const homeFrom = tree.leafPos(matchNumber, 'home');
      const awayFrom = tree.leafPos(matchNumber, 'away');
      const decided = !!fixture?.winner_name;
      const color = decided ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.08)';
      connectors.push(
        <path key={`c-${matchNumber}-h`} d={treeConnectorPath(homeFrom, to)}
          fill="none" stroke={color} strokeWidth={1.5}
          opacity={dimSelf ? 0.12 : 1} style={{ transition: 'opacity 0.25s ease' }} />,
        <path key={`c-${matchNumber}-a`} d={treeConnectorPath(awayFrom, to)}
          fill="none" stroke={color} strokeWidth={1.5}
          opacity={dimSelf ? 0.12 : 1} style={{ transition: 'opacity 0.25s ease' }} />,
      );
    } else {
      const [feedA, feedB] = KNOCKOUT_FEEDS[matchNumber];
      const fixtureA = byMatchNumber.get(feedA);
      const fixtureB = byMatchNumber.get(feedB);
      const fromA = tree.nodePos(feedA);
      const fromB = tree.nodePos(feedB);
      // Third place is loser-fed — bronze edges, never the champion-path gold
      const decidedColor = matchNumber === THIRD_PLACE_MATCH_NUMBER
        ? 'rgba(205,127,50,0.5)'
        : 'rgba(212,175,55,0.4)';
      const colorA = fixtureA?.winner_name ? decidedColor : 'rgba(255,255,255,0.08)';
      const colorB = fixtureB?.winner_name ? decidedColor : 'rgba(255,255,255,0.08)';
      connectors.push(
        <path key={`c-${matchNumber}-a`} d={treeConnectorPath(fromA, to)}
          fill="none" stroke={colorA} strokeWidth={1.5}
          opacity={dimSelf ? 0.12 : 1} style={{ transition: 'opacity 0.25s ease' }} />,
        <path key={`c-${matchNumber}-b`} d={treeConnectorPath(fromB, to)}
          fill="none" stroke={colorB} strokeWidth={1.5}
          opacity={dimSelf ? 0.12 : 1} style={{ transition: 'opacity 0.25s ease' }} />,
      );
    }
  }

  // ── R32 leaves — always-visible static team flags, dimmed once eliminated
  const leafEls: JSX.Element[] = [];
  const leafLabels: JSX.Element[] = [];
  for (const matchNumber of [...leftR32, ...rightR32]) {
    const fixture = byMatchNumber.get(matchNumber);
    if (!fixture) continue;
    (['home', 'away'] as const).forEach(slot => {
      const team = slot === 'home' ? fixture.home_team_name : fixture.away_team_name;
      if (!team || team === 'TBD') return;
      const pos = tree.leafPos(matchNumber, slot);
      const eliminated = !!fixture.winner_name && fixture.winner_name !== team;
      const dimmed = isTeamDimmed(team) || eliminated;
      const highlighted = isTeamHighlighted(team);

      leafEls.push(
        <g key={`leaf-${matchNumber}-${slot}`}
          className="press"
          role="button" tabIndex={0} aria-label={team}
          style={{ cursor: 'pointer' }}
          onMouseEnter={() => setHoveredTeam(team)}
          onMouseLeave={() => setHoveredTeam(null)}
          onClick={() => handleFixtureClick(fixture)}
        >
          {/* Invisible hit-area circle — the 17px visible flag alone is only
              ~34px across, under the 40×40 minimum tap target. */}
          <circle cx={pos.x} cy={pos.y} r={20} fill="transparent" />
          <FlagCircle team={team} cx={pos.x} cy={pos.y} r={17} dimmed={dimmed} glow={highlighted}
            instanceKey={`leaf-${matchNumber}-${slot}`} />
        </g>
      );
      const side = pos.x < 0 ? 'left' : 'right';
      const labelX = pos.x + (side === 'left' ? -26 : 26);
      leafLabels.push(
        <text key={`leaf-label-${matchNumber}-${slot}`}
          x={labelX} y={pos.y}
          textAnchor={side === 'left' ? 'end' : 'start'}
          dominantBaseline="middle"
          fontSize={9} fontWeight={600}
          fill="var(--text-secondary)"
          fontFamily="'Urbanist', sans-serif"
          style={{ opacity: dimmed ? 0.2 : 1, pointerEvents: 'none', transition: 'opacity 0.25s ease' }}
        >
          {abbr(team)}
        </text>
      );
    });
  }

  // ── Internal nodes — placeholder ring + hit area + score sub-label ──────
  //    R16+ nodes preview confirmed-but-not-yet-played participants: once a
  //    team's real name lands in home/away_team_name (written by
  //    resolveKnockoutProgression — the SAME engine that feeds the
  //    Traditional Bracket, Fixtures and Results), show their flag here even
  //    before this node's own match is played. R32 nodes skip this — their
  //    two participants already have full-size leaf flags at the outer ring,
  //    so a second mini-flag here would be redundant.
  const nodeEls: JSX.Element[] = [];
  for (const matchNumber of INTERNAL_MATCH_NUMBERS) {
    const fixture = byMatchNumber.get(matchNumber);
    const pos = tree.nodePos(matchNumber);
    const r = nodeRadius(matchNumber);
    const status = fixture ? getMatchStatus(fixture, liveMap) : 'upcoming';
    const dimmed = fixture ? isFixtureDimmed(fixture.id) : false;
    const decided = !!fixture?.winner_name;
    const isThirdPlace = matchNumber === THIRD_PLACE_MATCH_NUMBER;
    const miniR = Math.max(7, r * 0.4);
    const homePreview = !decided && matchNumber >= 89 && fixture && fixture.home_team_name !== 'TBD'
      ? fixture.home_team_name : null;
    const awayPreview = !decided && matchNumber >= 89 && fixture && fixture.away_team_name !== 'TBD'
      ? fixture.away_team_name : null;

    nodeEls.push(
      <g key={`node-${matchNumber}`}
        className={fixture ? 'press' : undefined}
        role={fixture ? 'button' : undefined} tabIndex={fixture ? 0 : undefined}
        aria-label={fixture ? `${fixture.home_team_name} vs ${fixture.away_team_name}` : undefined}
        style={{ cursor: fixture ? 'pointer' : 'default', opacity: dimmed ? 0.2 : 1, transition: 'opacity 0.25s ease' }}
        onMouseEnter={() => fixture && setHoveredFixtureId(fixture.id)}
        onMouseLeave={() => setHoveredFixtureId(null)}
        onClick={() => fixture && handleFixtureClick(fixture)}
      >
        {/* Invisible hit-area — pads the R32 tier's 17px radius (34px across,
            under the 40×40 minimum) without affecting the visible ring size. */}
        {fixture && <circle cx={pos.x} cy={pos.y} r={Math.max(r, 20)} fill="transparent" />}
        {status === 'live' && (
          <circle cx={pos.x} cy={pos.y} r={r + 5} fill="none"
            stroke="var(--live-red)" strokeWidth={2} opacity={0.5} className="live-dot" />
        )}
        {!decided && (
          <PlaceholderRing cx={pos.x} cy={pos.y} r={r}
            stroke={isThirdPlace ? 'var(--border-bronze)' : undefined} />
        )}
        {/* Third place: bronze identity — label above, and once decided the
            winner's flag fills the node inside a bronze ring (the generic
            progress-flag layer only walks the champion path, never 103). */}
        {isThirdPlace && (
          <text x={pos.x} y={pos.y - r - 8}
            textAnchor="middle" fontSize={6.5} fontWeight={700}
            fill="var(--accent-bronze)" fontFamily="'Urbanist', sans-serif"
            letterSpacing="0.08em"
            style={{ pointerEvents: 'none', textTransform: 'uppercase' }}>
            Third Place
          </text>
        )}
        {isThirdPlace && decided && fixture!.winner_name && (
          <>
            <circle cx={pos.x} cy={pos.y} r={r - 1} fill="none"
              stroke="var(--accent-bronze)" strokeWidth={2}
              style={{ filter: 'drop-shadow(0 0 6px rgba(205,127,50,0.6))' }} />
            <FlagCircle team={fixture!.winner_name} cx={pos.x} cy={pos.y} r={r - 4}
              instanceKey={`third-winner-${matchNumber}`} />
          </>
        )}
        {homePreview && (
          <g onMouseEnter={() => setHoveredTeam(homePreview)} onMouseLeave={() => setHoveredTeam(null)}>
            <FlagCircle team={homePreview} cx={pos.x - miniR - 1} cy={pos.y} r={miniR}
              dimmed={isTeamDimmed(homePreview)} glow={isTeamHighlighted(homePreview)}
              instanceKey={`preview-home-${matchNumber}`} />
          </g>
        )}
        {awayPreview && (
          <g onMouseEnter={() => setHoveredTeam(awayPreview)} onMouseLeave={() => setHoveredTeam(null)}>
            <FlagCircle team={awayPreview} cx={pos.x + miniR + 1} cy={pos.y} r={miniR}
              dimmed={isTeamDimmed(awayPreview)} glow={isTeamHighlighted(awayPreview)}
              instanceKey={`preview-away-${matchNumber}`} />
          </g>
        )}
        {/* Score/penalty sub-label — secondary metadata, never the node's primary content */}
        {decided && (
          <text x={pos.x} y={pos.y + r + 11}
            textAnchor="middle" fontSize={7.5} fontWeight={700}
            fill="var(--accent-gold)" fontFamily="'Urbanist', sans-serif"
            style={{ pointerEvents: 'none', fontVariantNumeric: 'tabular-nums' }}>
            {fixture!.pen_score
              ? `P ${fixture!.pen_score[0]}–${fixture!.pen_score[1]}`
              : fixture!.et_score ? 'AET'
              : `${fixture!.home_score}–${fixture!.away_score}`}
          </text>
        )}
      </g>
    );
  }

  // ── Progression flags — one per team currently advancing ────────────────
  //    Visibility/opacity is a PLAIN value, never gated behind a JS-driven
  //    mount transition (an earlier version used framer's initial→animate,
  //    which measurably got stuck at its initial opacity:0 in this browser —
  //    a JS animation that never receives its completing frame leaves the
  //    element permanently invisible; a CSS transition can't get stuck this
  //    way, since the browser always resolves it to the current target).
  //    The forward SLIDE is a CSS `transform` transition — self-healing, and
  //    worst case (transition skipped) the flag still lands at the right
  //    spot instantly rather than staying invisible.
  //    This layer paints on top of the internal node's own hit-area (above),
  //    so it needs its own click handler forwarding to the same match detail.
  const progressFlagEls: JSX.Element[] = [];
  for (const [team, matchNumber] of furthestWonNode) {
    const pos = tree.nodePos(matchNumber);
    const dimmed = isTeamDimmed(team);
    const highlighted = isTeamHighlighted(team);
    const r = nodeRadius(matchNumber);
    const isChampion = matchNumber === 104;
    const fixture = byMatchNumber.get(matchNumber);

    progressFlagEls.push(
      <g
        key={`progress-${team}`}
        className="press"
        role="button"
        tabIndex={0}
        aria-label={`${team} — ${fixture ? `${fixture.home_team_name} vs ${fixture.away_team_name}` : 'advancing'}`}
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px)`,
          opacity: dimmed ? 0.25 : 1,
          cursor: 'pointer',
          // Inline `transition` overrides .press's own rule for the same
          // property, so scale's timing is folded in here too (matching
          // .press's 0.12s/cubic-bezier(0.2,0,0,1) — see globals.css).
          transition: reducedMotion ? undefined
            : 'transform 0.5s cubic-bezier(0.16,1,0.3,1), opacity 0.25s ease, scale 0.12s cubic-bezier(0.2,0,0,1)',
        }}
        onMouseEnter={() => { setHoveredTeam(team); if (fixture) setHoveredFixtureId(fixture.id); }}
        onMouseLeave={() => { setHoveredTeam(null); setHoveredFixtureId(null); }}
        onClick={() => fixture && handleFixtureClick(fixture)}
      >
        <FlagCircle team={team} cx={0} cy={0} r={r - 3} glow={highlighted || isChampion}
          instanceKey={`progress-${matchNumber}`} />
      </g>
    );
  }

  // ── Round-tier labels — without these, the column one step in from the
  //    team edge (Round of 32's own match nodes) reads as ambiguous; a user
  //    reported mistaking it for Round of 16. One label per tier per side,
  //    positioned above that tier's column at its true x, mirrored L/R.
  const roundLabelEls: JSX.Element[] = [];
  const labelY = -CANVAS_HEIGHT / 2 + 12;
  const addRoundLabel = (matchNumber: number, key: string, roundKey: RoundKey) => {
    const x = tree.nodePos(matchNumber).x;
    roundLabelEls.push(
      <text key={key} x={x} y={labelY}
        textAnchor="middle" fontSize={8} fontWeight={700}
        fill="var(--accent-gold)" fontFamily="'Urbanist', sans-serif"
        letterSpacing="0.08em" opacity={0.75}
        style={{ pointerEvents: 'none', textTransform: 'uppercase' }}>
        {ROUND_LABELS[roundKey]}
      </text>
    );
  };
  addRoundLabel(leftR32[0], 'lbl-r32-l', 'round_of_32');
  addRoundLabel(rightR32[0], 'lbl-r32-r', 'round_of_32');
  for (const roundKey of ['round_of_16', 'quarter', 'semi'] as const) {
    const nums = ROUND_MATCH_NUMBERS[roundKey];
    const leftNum = nums.find(n => sideOf(n) === 'left');
    const rightNum = nums.find(n => sideOf(n) === 'right');
    if (leftNum != null) addRoundLabel(leftNum, `lbl-${roundKey}-l`, roundKey);
    if (rightNum != null) addRoundLabel(rightNum, `lbl-${roundKey}-r`, roundKey);
  }

  // ── Champion celebration — idle float once decided (CSS keyframe; the
  //    existing blanket prefers-reduced-motion rule in globals.css already
  //    zeroes animation-duration, so no extra gating needed here). ─────────
  const championPos = tree.nodePos(104);

  const hoveredFixture = hoveredFixtureId
    ? allKnockout.find(f => f.id === hoveredFixtureId) ?? null
    : null;

  return (
    <div className="relative w-full flex flex-col gap-3">
      {/* Zoom controls */}
      <div className="flex items-center justify-end gap-2 px-1">
        <span className="text-[10px] font-medium mr-auto" style={{ color: 'var(--text-muted)' }}>
          Scroll to zoom · drag to pan · click a node for match details
        </span>
        <button onClick={() => dispatchZoom({ type: 'zoom_out' })}
          className="tap-pad w-8 h-8 rounded-lg flex items-center justify-center transition-colors
            hover:bg-white/10 active:scale-[0.96]"
          style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-glass)' }}
          aria-label="Zoom out"><ZoomOut size={13} /></button>
        <button onClick={() => dispatchZoom({ type: 'zoom_in' })}
          className="tap-pad w-8 h-8 rounded-lg flex items-center justify-center transition-colors
            hover:bg-white/10 active:scale-[0.96]"
          style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-glass)' }}
          aria-label="Zoom in"><ZoomIn size={13} /></button>
        <button onClick={() => dispatchZoom({ type: 'reset' })}
          className="tap-pad w-8 h-8 rounded-lg flex items-center justify-center transition-colors
            hover:bg-white/10 active:scale-[0.96]"
          style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-glass)' }}
          aria-label="Reset view"><Maximize2 size={13} /></button>
      </div>

      {/* Canvas — wide hourglass proportions, cursor-parallax tilt wrapper */}
      <div
        ref={containerRef}
        onMouseMove={onContainerMouseMove}
        onMouseLeave={onContainerMouseLeave}
        className="relative w-full"
        style={{
          aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
          maxHeight: '78vh',
          perspective: 1200,
        }}
      >
        <motion.svg
          ref={svgRef}
          viewBox={`${-CANVAS_WIDTH / 2} ${-CANVAS_HEIGHT / 2} ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
          width="100%" height="100%"
          style={{
            cursor: isDraggingState ? 'grabbing' : 'grab',
            display: 'block',
            transformStyle: 'preserve-3d',
          }}
          animate={{ rotateX: tilt.x, rotateY: tilt.y }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          aria-label="Knockout tournament bracket"
          role="img"
        >
          <g transform={`translate(${zoom.x}, ${zoom.y}) scale(${zoom.scale})`}>
            {/* Soft vertical glow at the waist, behind the Final */}
            <circle cx={championPos.x} cy={championPos.y} r={140}
              fill="url(#waist-glow)" opacity={0.5} />
            <defs>
              <radialGradient id="waist-glow">
                <stop offset="0%" stopColor="var(--accent-gold)" stopOpacity={0.14} />
                <stop offset="100%" stopColor="var(--accent-gold)" stopOpacity={0} />
              </radialGradient>
            </defs>

            {connectors}
            {roundLabelEls}
            {leafLabels}
            {leafEls}
            {nodeEls}
            {progressFlagEls}

            {/* Champion ring — appears once the Final resolves. Plain
                opacity (not a JS-driven initial→animate mount transition —
                see the progress-flag note above for why that pattern is
                risky) + the looping idle-float keyframe once visible. */}
            {champion && (
              <circle
                cx={championPos.x} cy={championPos.y} r={nodeRadius(104) + 10}
                fill="none" stroke="var(--border-gold)" strokeWidth={1.5}
                style={{ animation: reducedMotion ? undefined : 'wcChampionFloat 3.6s ease-in-out infinite' }}
              />
            )}
            {!champion && (
              <g style={{ pointerEvents: 'none' }}>
                <text x={championPos.x} y={championPos.y - 2} textAnchor="middle" dominantBaseline="middle"
                  fontSize={16} fill="var(--accent-gold)" opacity={0.7}>&#9733;</text>
                <text x={championPos.x} y={championPos.y + 12} textAnchor="middle"
                  fontSize={6} fill="var(--text-muted)" fontFamily="'Urbanist', sans-serif"
                  letterSpacing="0.08em">CHAMPION</text>
              </g>
            )}
          </g>
        </motion.svg>

        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl"
            style={{ background: 'rgba(10,10,15,0.7)' }}>
            <div className="flex flex-col items-center gap-3">
              <RefreshCw size={22} className="animate-spin" style={{ color: 'var(--accent-gold)' }} />
              <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>Loading bracket…</span>
            </div>
          </div>
        )}
      </div>

      {/* Match hover tooltip */}
      <AnimatePresence>
        {hoveredFixture && (
          <motion.div
            key={hoveredFixture.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={reducedMotion ? { duration: 0 } : { duration: 0.15 }}
            className="glass-card mx-auto px-5 py-3 flex items-center gap-4 max-w-md"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
              <span className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {hoveredFixture.home_team_name}
              </span>
              {getIsoCode(hoveredFixture.home_team_name) && (
                <img src={getFlagUrl(hoveredFixture.home_team_name, 'w40')} alt=""
                  className="w-7 h-5 rounded-sm object-cover img-outline shrink-0" />
              )}
            </div>
            <div className="text-center shrink-0 px-2">
              {hoveredFixture.home_score != null ? (
                <>
                  <div className="font-black text-xl tabular text-gold leading-tight">
                    {hoveredFixture.home_score}
                    <span className="mx-1.5 font-light" style={{ color: 'var(--text-muted)' }}>:</span>
                    {hoveredFixture.away_score}
                  </div>
                  {hoveredFixture.pen_score && (
                    <div className="text-[9px] font-bold text-gold opacity-80">
                      P {hoveredFixture.pen_score[0]}–{hoveredFixture.pen_score[1]}
                    </div>
                  )}
                  {!hoveredFixture.pen_score && hoveredFixture.et_score && (
                    <div className="text-[9px] font-medium" style={{ color: 'var(--text-muted)' }}>AET</div>
                  )}
                  <div className="text-[9px] font-bold tracking-widest uppercase mt-0.5"
                    style={{ color: 'var(--text-muted)' }}>FT</div>
                </>
              ) : (
                <div className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {isInPlay(liveMap.get(hoveredFixture.id))
                    ? <span style={{ color: 'var(--live-red)' }}>LIVE</span> : 'vs'}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {getIsoCode(hoveredFixture.away_team_name) && (
                <img src={getFlagUrl(hoveredFixture.away_team_name, 'w40')} alt=""
                  className="w-7 h-5 rounded-sm object-cover img-outline shrink-0" />
              )}
              <span className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {hoveredFixture.away_team_name}
              </span>
            </div>
            <button
              onClick={() => navigate(`/match/${hoveredFixture.id}`)}
              className="text-[10px] font-bold shrink-0 px-2.5 py-1 rounded-lg transition-colors hover:bg-white/10"
              style={{ color: 'var(--accent-gold)', border: '1px solid var(--border-gold)' }}>
              Details
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Champion banner */}
      <AnimatePresence>
        {champion && (
          <motion.div
            key="champion"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="champion-slot mx-auto flex items-center gap-4 px-6 py-3 rounded-2xl max-w-xs"
          >
            <Trophy size={20} style={{ color: 'var(--accent-gold)' }} />
            <div>
              <p className="text-[10px] font-semibold tracking-[0.2em] uppercase" style={{ color: 'var(--text-muted)' }}>
                Champion
              </p>
              <p className="font-display text-lg uppercase winner-shimmer">{champion}</p>
            </div>
            {getIsoCode(champion) && (
              <img src={getFlagUrl(champion, 'w40')} alt={champion}
                className="w-10 h-7 rounded-md object-cover img-outline" />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legend */}
      <div className="flex items-center justify-center gap-5 py-2 flex-wrap">
        {[
          { color: 'var(--live-red)', label: 'Live' },
          { color: 'var(--accent-gold)', label: 'Decided' },
          { color: 'var(--accent-bronze)', label: 'Third place' },
          { color: 'var(--text-muted)', label: 'Undetermined' },
        ].map(({ color, label }) => (
          <span key={label} className="flex items-center gap-1.5 text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
            {label}
          </span>
        ))}
        <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
          P = penalties · AET = after extra time
        </span>
      </div>
    </div>
  );
}
