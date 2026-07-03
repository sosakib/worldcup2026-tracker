import { Fixture, GoalScorer, KnockoutDecision, Team } from '@shared/types';
import { KNOCKOUT_FEEDS, THIRD_PLACE_MATCH_NUMBER } from './knockoutAdjacency';

/**
 * Pure knockout-results engine (no network — unit-testable in isolation).
 *
 * Two responsibilities:
 *  1. Parse the openfootball score object — including the `et` (extra time)
 *     and `p` (penalty shootout) keys that the old parser silently dropped —
 *     and derive the actual winner.
 *  2. Reconcile knockout fixtures against the official feed by match number
 *     (local `match_id_external` = "wc26-<num>" maps 1:1 to openfootball
 *     `num`). For a played knockout match this overrides the standings-based
 *     team *prediction* with the real teams + real result, making the feed the
 *     single source of truth. Nothing is ever hard-coded.
 */

export type Pair = [number, number];

/** openfootball score object — knockout matches add `et` and/or `p`. */
export interface RawScore {
  ft?: Pair;
  ht?: Pair;
  et?: Pair;
  p?: Pair;
}

interface RawGoal {
  name: string;
  minute?: string;
  penalty?: boolean;
  owngoal?: boolean;
}

export interface OpenFootballMatch {
  team1: string;
  team2: string;
  date?: string;
  round?: string;
  num?: number;
  score?: RawScore;
  goals1?: RawGoal | RawGoal[];
  goals2?: RawGoal | RawGoal[];
}

/** Fully-derived outcome for one finished match. */
export interface MatchOutcome {
  /** Headline score shown big: the after-extra-time score if it went to ET,
   *  otherwise the full-time score. (For a shootout this equals the level ET/FT
   *  score; the decider lives in `pen`.) */
  home: number;
  away: number;
  ft: Pair;
  ht: Pair | null;
  et: Pair | null;
  pen: Pair | null;
  decidedBy: KnockoutDecision;
  /** 'home' | 'away' | null (null only for a true draw with no shootout). */
  winnerSide: 'home' | 'away' | null;
}

export interface FinalScore extends MatchOutcome {
  dayMs: number;
  homeScorers: GoalScorer[];
  awayScorers: GoalScorer[];
}

/** A knockout entry keyed by official match number. */
export interface KnockoutEntry extends FinalScore {
  num: number;
  round: string;
  team1: string;
  team2: string;
}

export interface ResolvedTeam {
  name: string;
  id?: number;
}

const NAME_ALIASES: Record<string, string> = {
  'united states': 'usa',
  'democratic republic of the congo': 'dr congo',
  'congo dr': 'dr congo',
  'turkiye': 'turkey',
  'türkiye': 'turkey',
  'south korea': 'korea republic',
  'korea republic': 'korea republic',
  'bosnia & herzegovina': 'bosnia and herzegovina',
  'curaçao': 'curacao',
  'curacao': 'curacao',
};

export function normTeam(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
  return NAME_ALIASES[base] ?? base;
}

export function pairKey(home: string, away: string): string {
  return `${normTeam(home)}|${normTeam(away)}`;
}

/**
 * Derive the actual winner + presentation from a raw score object.
 * Precedence: penalty shootout → extra time → regulation. This is the heart of
 * the fix — a 1–1 (pens 3–2) now correctly resolves to the penalty winner
 * instead of a scoreless-looking draw.
 */
export function deriveOutcome(score: RawScore): MatchOutcome {
  const ft: Pair = score.ft ?? [0, 0];
  const et: Pair | null = score.et ?? null;
  const pen: Pair | null = score.p ?? null;
  const base: Pair = et ?? ft; // headline (after-ET when applicable)

  let decidedBy: KnockoutDecision;
  let winnerSide: 'home' | 'away' | null;

  if (pen) {
    decidedBy = 'penalties';
    winnerSide = pen[0] > pen[1] ? 'home' : pen[1] > pen[0] ? 'away' : null;
  } else if (et) {
    decidedBy = 'extra_time';
    winnerSide = et[0] > et[1] ? 'home' : et[1] > et[0] ? 'away' : null;
  } else {
    decidedBy = 'regulation';
    winnerSide = ft[0] > ft[1] ? 'home' : ft[1] > ft[0] ? 'away' : null;
  }

  return {
    home: base[0],
    away: base[1],
    ft,
    ht: score.ht ?? null,
    et,
    pen,
    decidedBy,
    winnerSide,
  };
}

export function toGoalScorers(raw: OpenFootballMatch['goals1']): GoalScorer[] {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr.map(g => {
    let label = g.name;
    if (g.penalty) label += ' (pen)';
    if (g.owngoal) label += ' (og)';
    return { name: label, minute: g.minute?.replace("'", '') ?? null };
  });
}

/** A match number is only meaningful once the slot holds a real team. */
function isPlaceholderTeam(name: string): boolean {
  // openfootball uses progression codes for undecided slots: "W74", "RU2",
  // "1A", "2B", "3rd ...". Real nations never match these shapes.
  return /^(w\d+|ru\d+|[123][a-l]|3rd)\b/i.test(name.trim());
}

/**
 * Parse the openfootball match list into:
 *  - byKey: name-pair → FinalScore (group stage + a fallback for knockout)
 *  - byNum: official match number → KnockoutEntry (authoritative knockout join)
 */
export function parseOpenFootball(matches: OpenFootballMatch[]): {
  byKey: Map<string, FinalScore>;
  byNum: Map<number, KnockoutEntry>;
} {
  const byKey = new Map<string, FinalScore>();
  const byNum = new Map<number, KnockoutEntry>();

  for (const m of matches) {
    if (!m.score?.ft) continue; // unplayed (no full-time score yet)
    const outcome = deriveOutcome(m.score);
    const dayMs = m.date ? Date.parse(m.date) : NaN;
    const homeScorers = toGoalScorers(m.goals1);
    const awayScorers = toGoalScorers(m.goals2);

    const final: FinalScore = {
      ...outcome,
      dayMs: Number.isFinite(dayMs) ? dayMs : NaN,
      homeScorers,
      awayScorers,
    };

    byKey.set(pairKey(m.team1, m.team2), final);

    if (typeof m.num === 'number' && !isPlaceholderTeam(m.team1) && !isPlaceholderTeam(m.team2)) {
      byNum.set(m.num, {
        ...final,
        num: m.num,
        round: m.round ?? '',
        team1: m.team1,
        team2: m.team2,
      });
    }
  }

  return { byKey, byNum };
}

/** name (normalised) → canonical roster identity (display name + id). */
export function buildTeamLookup(teams: Team[]): Map<string, ResolvedTeam> {
  const map = new Map<string, ResolvedTeam>();
  for (const t of teams ?? []) {
    if (!t?.name) continue;
    map.set(normTeam(t.name), { name: t.name, id: t.id });
  }
  return map;
}

const NUM_RE = /wc26-(\d+)/i;

/**
 * The authoritative FIFA match number for a fixture. `match_id_external`
 * ("wc26-N") is generated straight from the official schedule and is always
 * correct; the exported `match_number` field is a build-script artifact that,
 * for several R32/R16 slots, does NOT match it (e.g. a fixture whose
 * `match_id_external` is "wc26-76" was exported with `match_number: 74`).
 * Falls back to `match_number` only when no external id is present.
 */
export function getOfficialMatchNumber(
  fixture: Pick<Fixture, 'match_id_external' | 'match_number'>,
): number | undefined {
  const m = fixture.match_id_external?.match(NUM_RE);
  return m ? Number(m[1]) : fixture.match_number;
}

/**
 * Normalize every fixture's `match_number` to the authoritative FIFA number.
 * Must run first, before anything reads `match_number` (bracket adjacency,
 * "#N" badges, bracket/flowchart node lookups) — every one of those trusts
 * this field, so this is the single point where it's made trustworthy.
 */
export function normalizeMatchNumbers(fixtures: Fixture[]): Fixture[] {
  return fixtures.map(f => {
    const official = getOfficialMatchNumber(f);
    return official != null && official !== f.match_number
      ? { ...f, match_number: official }
      : f;
  });
}

/** Winner name from a fixture's resolved teams + a winner side. */
function winnerNameFor(
  side: 'home' | 'away' | null,
  home: string,
  away: string,
): string | null {
  if (side === 'home') return home;
  if (side === 'away') return away;
  return null;
}

/**
 * Authoritative knockout overlay. For every knockout fixture whose
 * `match_id_external` (wc26-N) has a *played* match in the official feed,
 * replace the predicted teams + score with the real result. Fixtures whose
 * official match is still a placeholder (teams undecided) keep their
 * standings-based prediction, so upcoming rounds still preview likely teams.
 */
export function reconcileKnockoutResults(
  fixtures: Fixture[],
  byNum: Map<number, KnockoutEntry>,
  teamLookup: Map<string, ResolvedTeam>,
): Fixture[] {
  if (byNum.size === 0) return fixtures;

  return fixtures.map(f => {
    if (f.stage === 'group') return f;
    const m = f.match_id_external?.match(NUM_RE);
    if (!m) return f;

    const entry = byNum.get(Number(m[1]));
    if (!entry) return f; // not played yet → keep prediction

    const home = teamLookup.get(normTeam(entry.team1)) ?? { name: entry.team1, id: undefined };
    const away = teamLookup.get(normTeam(entry.team2)) ?? { name: entry.team2, id: undefined };
    const winner = winnerNameFor(entry.winnerSide, home.name, away.name);

    return {
      ...f,
      home_team_name: home.name,
      away_team_name: away.name,
      home_team_id: home.id ?? null,
      away_team_id: away.id ?? null,
      home_score: entry.home,
      away_score: entry.away,
      ht_score: entry.ht,
      et_score: entry.et,
      pen_score: entry.pen,
      decided_by: entry.decidedBy,
      winner_name: winner,
      status: 'finished' as const,
      ...(entry.homeScorers.length ? { home_scorers: entry.homeScorers } : {}),
      ...(entry.awayScorers.length ? { away_scorers: entry.awayScorers } : {}),
    };
  });
}

/** The losing team's name for a decided match, or null if undecided/drawn. */
function loserNameFor(f: Fixture): string | null {
  if (f.status !== 'finished' || !f.winner_name) return null;
  if (f.winner_name === f.home_team_name) return f.away_team_name;
  if (f.winner_name === f.away_team_name) return f.home_team_name;
  return null;
}

/** The team id belonging to `name` on fixture `f` (home or away side). */
function teamIdForName(f: Fixture, name: string): number | undefined {
  if (name === f.home_team_name) return f.home_team_id;
  if (name === f.away_team_name) return f.away_team_id;
  return undefined;
}

/**
 * Propagate real, decided results across the knockout bracket using the
 * official match-number adjacency (`KNOCKOUT_FEEDS`): once a feeder match is
 * `finished` with a resolved `winner_name`, its winner (or, for the
 * third-place match, its loser) fills the next round's still-"TBD" team slot.
 *
 * This only ever reads an already-finished feeder's real result — a drawn or
 * unplayed feeder leaves the downstream slot as "TBD" rather than guessing.
 * Single-pass and idempotent: every feeder's `winner_name` is already fully
 * resolved by `reconcileKnockoutResults`/`applyFinalScores` before this runs,
 * so there's no round-order dependency to walk.
 *
 * Must run AFTER those two functions so `winner_name` reflects real results,
 * not standings-based predictions.
 */
export function resolveKnockoutProgression(fixtures: Fixture[]): Fixture[] {
  const byNumber = new Map<number, Fixture>();
  for (const f of fixtures) {
    if (f.match_number != null) byNumber.set(f.match_number, f);
  }

  return fixtures.map(f => {
    if (f.match_number == null) return f;
    const feed = KNOCKOUT_FEEDS[f.match_number];
    if (!feed) return f;

    const isThirdPlace = f.match_number === THIRD_PLACE_MATCH_NUMBER;
    const [homeFeedNum, awayFeedNum] = feed;
    const homeFeeder = byNumber.get(homeFeedNum);
    const awayFeeder = byNumber.get(awayFeedNum);

    const homeName = homeFeeder
      ? (isThirdPlace ? loserNameFor(homeFeeder) : (homeFeeder.status === 'finished' ? homeFeeder.winner_name ?? null : null))
      : null;
    const awayName = awayFeeder
      ? (isThirdPlace ? loserNameFor(awayFeeder) : (awayFeeder.status === 'finished' ? awayFeeder.winner_name ?? null : null))
      : null;

    // Only fill slots still holding the unresolved "TBD" placeholder — never
    // override a name reconcileKnockoutResults already set for this fixture.
    let changed = false;
    const resolved = { ...f };
    if (homeName && f.home_team_name === 'TBD') {
      resolved.home_team_name = homeName;
      resolved.home_team_id = teamIdForName(homeFeeder!, homeName) ?? null;
      changed = true;
    }
    if (awayName && f.away_team_name === 'TBD') {
      resolved.away_team_name = awayName;
      resolved.away_team_id = teamIdForName(awayFeeder!, awayName) ?? null;
      changed = true;
    }

    return changed ? resolved : f;
  });
}
