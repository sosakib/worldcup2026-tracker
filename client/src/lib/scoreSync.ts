import axios from 'axios';
import { Fixture, GoalScorer } from '@shared/types';

/**
 * Final-score overlay from the community worldcup26.ir API.
 *
 * The static fixtures.json never gets scores written into it, so once a
 * match has been played its result is fetched from this free, CORS-open,
 * read-only endpoint and merged onto our fixtures at load time. Only games
 * the API marks finished are applied - this is a results backfill, not a
 * live feed. If the API is down or its shape changes, the catch in
 * fetchFinalScores leaves the app exactly as it was (–:– placeholders).
 *
 * The API's match numbering does NOT line up with ours (their schedule
 * orders group games differently), so games are matched by normalized
 * home/away team-name pair plus a same-day kickoff check.
 */

const SCORE_API_URL = 'https://worldcup26.ir/get/games';
const FETCH_TIMEOUT_MS = 7_000;

interface ApiGame {
  id: string;
  home_score: string;
  away_score: string;
  finished: string; // "TRUE" | "FALSE"
  local_date: string; // "06/11/2026 13:00" (stadium-local)
  home_team_name_en?: string;
  away_team_name_en?: string;
  /** Quasi-array string: {"I.B. Hwang 67'","H.G. Oh 80'"} — quote style varies */
  home_scorers?: string;
  away_scorers?: string;
}

export interface FinalScore {
  home: number;
  away: number;
  /** ms timestamp of the API game's calendar day, for kickoff sanity check */
  dayMs: number;
  homeScorers: GoalScorer[];
  awayScorers: GoalScorer[];
}

/** Both sources use English names but disagree on a few spellings */
const NAME_ALIASES: Record<string, string> = {
  'united states': 'usa',
  'democratic republic of the congo': 'dr congo',
  'congo dr': 'dr congo',
  'turkiye': 'turkey',
  'türkiye': 'turkey',
  'south korea': 'korea republic',
  'korea republic': 'korea republic',
};

function normTeam(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip diacritics: Curacao etc.
    .trim()
    .toLowerCase();
  return NAME_ALIASES[base] ?? base;
}

function pairKey(home: string, away: string): string {
  return `${normTeam(home)}|${normTeam(away)}`;
}

/** Parse the API's "MM/DD/YYYY HH:mm" into a UTC day timestamp */
function parseApiDay(localDate: string): number {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(localDate ?? '');
  if (!m) return NaN;
  return Date.UTC(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
}

/**
 * Parse the API's scorer pseudo-array. Observed shapes:
 *   {"I.B. Hwang 67'","H.G. Oh 80'"}   (straight quotes)
 *   {“J. Quiñones 9'”,...}    (curly quotes, same payload)
 *   "null" / "" when no goals.
 * Entries the minute-regex can't split are kept whole as the name, so a
 * future format change degrades to "name only" instead of dropping goals.
 */
function parseScorers(raw: string | undefined | null): GoalScorer[] {
  if (!raw || raw === 'null' || raw === '{}') return [];
  const out: GoalScorer[] = [];
  const entryRe = /["“”]([^"“”]+)["“”]/g;
  let m: RegExpExecArray | null;
  while ((m = entryRe.exec(raw))) {
    const entry = m[1].trim();
    if (!entry) continue;
    const split = /^(.*?)\s+(\d+(?:\+\d+)?)'?\s*$/.exec(entry);
    if (split) out.push({ name: split[1].trim(), minute: split[2] });
    else out.push({ name: entry, minute: null });
  }
  return out;
}

let scoresPromise: Promise<Map<string, FinalScore>> | null = null;
let scoresFetchedAt = 0;

/** Results refresh cadence: just under the Results page's 5-min poll, so
 *  every poll actually hits the network instead of the session-pinned map. */
const SCORES_TTL_MS = 4 * 60_000;

/**
 * Fetch finished games and key them by team pair. Resolves to an empty map
 * on any failure so callers can merge unconditionally. The request is shared
 * across fixtures, standings, and wall chart, and re-fetched once the TTL
 * lapses so newly finished matches appear without a full page reload.
 */
export function fetchFinalScores(): Promise<Map<string, FinalScore>> {
  const now = Date.now();
  if (!scoresPromise || now - scoresFetchedAt > SCORES_TTL_MS) {
    scoresFetchedAt = now;
    scoresPromise = requestFinalScores().then(scores => {
      // Don't pin a failed (empty) result for the whole TTL; the next
      // caller retries.
      if (scores.size === 0) scoresPromise = null;
      return scores;
    });
  }
  return scoresPromise;
}

async function requestFinalScores(): Promise<Map<string, FinalScore>> {
  const scores = new Map<string, FinalScore>();
  try {
    const { data } = await axios.get<{ games: ApiGame[] }>(SCORE_API_URL, {
      timeout: FETCH_TIMEOUT_MS,
    });
    const games = Array.isArray(data?.games) ? data.games : [];
    for (const g of games) {
      if (g.finished !== 'TRUE') continue;
      if (!g.home_team_name_en || !g.away_team_name_en) continue;
      const home = Number.parseInt(g.home_score, 10);
      const away = Number.parseInt(g.away_score, 10);
      if (!Number.isFinite(home) || !Number.isFinite(away)) continue;
      scores.set(pairKey(g.home_team_name_en, g.away_team_name_en), {
        home,
        away,
        dayMs: parseApiDay(g.local_date),
        homeScorers: parseScorers(g.home_scorers),
        awayScorers: parseScorers(g.away_scorers),
      });
    }
  } catch {
    // Best-effort enrichment only - static data remains the source of truth
  }
  return scores;
}

const DAY_MS = 86_400_000;

/**
 * Overlay final scores onto fixtures. Returns new fixture objects where a
 * result applied; untouched fixtures are passed through by reference.
 */
export function applyFinalScores(
  fixtures: Fixture[],
  scores: Map<string, FinalScore>
): Fixture[] {
  if (scores.size === 0) return fixtures;
  return fixtures.map(f => {
    if (!f.home_team_name || !f.away_team_name || !f.match_date) return f;
    const result = scores.get(pairKey(f.home_team_name, f.away_team_name));
    if (!result) return f;
    // Same-pair collisions across stages are guarded by the kickoff day:
    // accept only when the API day is within a day of our scheduled date.
    if (Number.isFinite(result.dayMs)) {
      const ourDay = Date.parse(f.match_date);
      if (!Number.isFinite(ourDay) || Math.abs(ourDay - result.dayMs) > 1.5 * DAY_MS) {
        return f;
      }
    }
    return {
      ...f,
      home_score: result.home,
      away_score: result.away,
      status: 'finished' as const,
      ...(result.homeScorers.length ? { home_scorers: result.homeScorers } : {}),
      ...(result.awayScorers.length ? { away_scorers: result.awayScorers } : {}),
    };
  });
}
