import axios from 'axios';
import { Fixture } from '@shared/types';
import {
  FinalScore,
  KnockoutEntry,
  OpenFootballMatch,
  parseOpenFootball,
  pairKey,
  deriveOutcome,
} from './knockoutEngine';

const OPENFOOTBALL_URL =
  'https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json';
const FALLBACK_API_URL = 'https://worldcup26.ir/get/games';
const FETCH_TIMEOUT_MS = 8_000;
const SCORES_TTL_MS = 3 * 60_000;
const CACHE_KEY = 'wc2026_scores';

export type { FinalScore, KnockoutEntry } from './knockoutEngine';

interface FallbackApiGame {
  finished: string;
  home_score: string;
  away_score: string;
  local_date: string;
  home_team_name_en?: string;
  away_team_name_en?: string;
  home_scorers?: string;
  away_scorers?: string;
}

export type ScoreSyncStatus = 'fresh' | 'cached' | 'stale';

export interface ScoreData {
  /** name-pair → result (group stage + knockout fallback). */
  byKey: Map<string, FinalScore>;
  /** official match number → knockout result (authoritative knockout join). */
  byNum: Map<number, KnockoutEntry>;
}

let scoresPromise: Promise<ScoreData> | null = null;
let scoresFetchedAt = 0;
let lastSyncStatus: ScoreSyncStatus = 'stale';

export function getSyncStatus(): ScoreSyncStatus {
  return lastSyncStatus;
}

function parseFallbackScorers(raw: string | undefined | null) {
  if (!raw || raw === 'null' || raw === '{}') return [];
  const out: { name: string; minute: string | null }[] = [];
  const entryRe = /["""]([^"""]+)["""]/g;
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

function parseFallbackDay(localDate: string): number {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(localDate ?? '');
  if (!m) return NaN;
  return Date.UTC(Number(m[3]), Number(m[1]) - 1, Number(m[2]));
}

/** The fallback feed has no extra-time/penalty fields — treat as regulation. */
function parseFallbackApi(games: FallbackApiGame[]): Map<string, FinalScore> {
  const scores = new Map<string, FinalScore>();
  for (const g of games) {
    if (g.finished !== 'TRUE') continue;
    if (!g.home_team_name_en || !g.away_team_name_en) continue;
    const home = Number.parseInt(g.home_score, 10);
    const away = Number.parseInt(g.away_score, 10);
    if (!Number.isFinite(home) || !Number.isFinite(away)) continue;
    const outcome = deriveOutcome({ ft: [home, away] });
    scores.set(pairKey(g.home_team_name_en, g.away_team_name_en), {
      ...outcome,
      dayMs: parseFallbackDay(g.local_date),
      homeScorers: parseFallbackScorers(g.home_scorers),
      awayScorers: parseFallbackScorers(g.away_scorers),
    });
  }
  return scores;
}

interface CacheShape {
  ts: number;
  byKey: Record<string, FinalScore>;
  byNum: Record<string, KnockoutEntry>;
}

function saveToCache(data: ScoreData): void {
  try {
    const payload: CacheShape = {
      ts: Date.now(),
      byKey: Object.fromEntries(data.byKey),
      byNum: Object.fromEntries(data.byNum),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    /* quota or private browsing */
  }
}

function loadFromCache(): ScoreData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheShape;
    if (!parsed?.byKey) return null;
    return {
      byKey: new Map(Object.entries(parsed.byKey)),
      byNum: new Map(
        Object.entries(parsed.byNum ?? {}).map(([k, v]) => [Number(k), v]),
      ),
    };
  } catch {
    return null;
  }
}

async function requestScores(): Promise<ScoreData> {
  let data: ScoreData = { byKey: new Map(), byNum: new Map() };
  let usedNetwork = false;

  try {
    const res = await axios.get<{ matches: OpenFootballMatch[] }>(OPENFOOTBALL_URL, {
      timeout: FETCH_TIMEOUT_MS,
    });
    data = parseOpenFootball(res.data.matches ?? []);
    usedNetwork = data.byKey.size > 0;
  } catch {
    /* openfootball down — try fallback */
  }

  if (data.byKey.size === 0) {
    try {
      const res = await axios.get<{ games: FallbackApiGame[] }>(FALLBACK_API_URL, {
        timeout: FETCH_TIMEOUT_MS,
      });
      data = { byKey: parseFallbackApi(res.data?.games ?? []), byNum: new Map() };
      usedNetwork = data.byKey.size > 0;
    } catch {
      /* both sources down */
    }
  }

  if (usedNetwork) {
    lastSyncStatus = 'fresh';
    saveToCache(data);
    return data;
  }

  const cached = loadFromCache();
  if (cached && cached.byKey.size > 0) {
    lastSyncStatus = 'cached';
    return cached;
  }

  lastSyncStatus = 'stale';
  return data;
}

export function fetchScoreData(): Promise<ScoreData> {
  const now = Date.now();
  if (!scoresPromise || now - scoresFetchedAt > SCORES_TTL_MS) {
    scoresFetchedAt = now;
    scoresPromise = requestScores().then(data => {
      if (data.byKey.size === 0) scoresPromise = null;
      return data;
    });
  }
  return scoresPromise;
}

/** Back-compat: name-keyed map only (used by group/standings + wall chart). */
export async function fetchFinalScores(): Promise<Map<string, FinalScore>> {
  return (await fetchScoreData()).byKey;
}

const DAY_MS = 86_400_000;

function winnerName(
  side: 'home' | 'away' | null,
  home: string,
  away: string,
): string | null {
  if (side === 'home') return home;
  if (side === 'away') return away;
  return null;
}

/**
 * Overlay name-matched results onto fixtures. Group matches resolve by team
 * name; knockout matches also get their extra-time / penalty fields here as a
 * fallback (the authoritative join is reconcileKnockoutResults, by match
 * number). Idempotent.
 */
export function applyFinalScores(
  fixtures: Fixture[],
  scores: Map<string, FinalScore>,
): Fixture[] {
  if (scores.size === 0) return fixtures;
  return fixtures.map(f => {
    if (!f.home_team_name || !f.away_team_name || !f.match_date) return f;
    const result = scores.get(pairKey(f.home_team_name, f.away_team_name));
    if (!result) return f;
    if (Number.isFinite(result.dayMs)) {
      const ourDay = Date.parse(f.match_date);
      if (!Number.isFinite(ourDay) || Math.abs(ourDay - result.dayMs) > 1.5 * DAY_MS) {
        return f;
      }
    }
    const isKnockout = f.stage !== 'group';
    return {
      ...f,
      home_score: result.home,
      away_score: result.away,
      status: 'finished' as const,
      ...(isKnockout
        ? {
            ht_score: result.ht,
            et_score: result.et,
            pen_score: result.pen,
            decided_by: result.decidedBy,
            winner_name: winnerName(result.winnerSide, f.home_team_name, f.away_team_name),
          }
        : {}),
      ...(result.homeScorers.length ? { home_scorers: result.homeScorers } : {}),
      ...(result.awayScorers.length ? { away_scorers: result.awayScorers } : {}),
    };
  });
}
