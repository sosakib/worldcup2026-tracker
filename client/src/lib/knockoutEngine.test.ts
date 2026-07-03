import { describe, it, expect } from 'vitest';
import { Fixture, Team } from '@shared/types';
import {
  deriveOutcome,
  parseOpenFootball,
  buildTeamLookup,
  reconcileKnockoutResults,
  resolveKnockoutProgression,
  getOfficialMatchNumber,
  normalizeMatchNumbers,
  normTeam,
  pairKey,
  toGoalScorers,
  OpenFootballMatch,
} from './knockoutEngine';

// ── deriveOutcome — the heart of the winner derivation ──────────────────────
describe('deriveOutcome', () => {
  it('resolves a regulation win (Brazil 2–1 Japan)', () => {
    const o = deriveOutcome({ ft: [2, 1], ht: [0, 1] });
    expect(o.decidedBy).toBe('regulation');
    expect(o.winnerSide).toBe('home');
    expect([o.home, o.away]).toEqual([2, 1]);
    expect(o.pen).toBeNull();
    expect(o.et).toBeNull();
  });

  it('resolves an away regulation win (0–1)', () => {
    const o = deriveOutcome({ ft: [0, 1], ht: [0, 0] });
    expect(o.decidedBy).toBe('regulation');
    expect(o.winnerSide).toBe('away');
    expect([o.home, o.away]).toEqual([0, 1]);
  });

  it('leaves a group draw undecided', () => {
    const o = deriveOutcome({ ft: [1, 1] });
    expect(o.decidedBy).toBe('regulation');
    expect(o.winnerSide).toBeNull();
  });

  it('resolves an extra-time win and shows the AET score', () => {
    // 1–1 after 90, 2–1 after extra time, no shootout
    const o = deriveOutcome({ ft: [1, 1], et: [2, 1] });
    expect(o.decidedBy).toBe('extra_time');
    expect(o.winnerSide).toBe('home');
    expect([o.home, o.away]).toEqual([2, 1]); // headline = AET score
    expect(o.pen).toBeNull();
  });

  it('resolves a penalty win for the AWAY side (Netherlands 1–1 Morocco, pens 2–3)', () => {
    const o = deriveOutcome({ ht: [0, 0], ft: [1, 1], et: [1, 1], p: [2, 3] });
    expect(o.decidedBy).toBe('penalties');
    expect(o.winnerSide).toBe('away'); // Morocco
    expect([o.home, o.away]).toEqual([1, 1]); // headline stays level
    expect(o.pen).toEqual([2, 3]);
  });

  it('resolves a penalty win for the HOME side', () => {
    const o = deriveOutcome({ ft: [1, 1], et: [1, 1], p: [5, 4] });
    expect(o.decidedBy).toBe('penalties');
    expect(o.winnerSide).toBe('home');
    expect(o.pen).toEqual([5, 4]);
  });

  it('handles a penalty shootout with no separate ET key', () => {
    const o = deriveOutcome({ ft: [0, 0], p: [4, 2] });
    expect(o.decidedBy).toBe('penalties');
    expect(o.winnerSide).toBe('home');
    expect([o.home, o.away]).toEqual([0, 0]);
  });
});

// ── parseOpenFootball — byKey + byNum extraction ────────────────────────────
describe('parseOpenFootball', () => {
  const feed: OpenFootballMatch[] = [
    { num: 73, round: 'Round of 32', team1: 'South Africa', team2: 'Canada', date: '2026-06-28',
      score: { ft: [0, 1], ht: [0, 0] }, goals2: { name: 'Eustáquio', minute: "90+2'" } },
    { num: 75, round: 'Round of 32', team1: 'Netherlands', team2: 'Morocco', date: '2026-06-29',
      score: { ht: [0, 0], ft: [1, 1], et: [1, 1], p: [2, 3] } },
    // unplayed knockout slot — placeholder teams, no score
    { num: 89, round: 'Round of 16', team1: 'W74', team2: 'W77', date: '2026-07-04' },
  ];
  const { byKey, byNum } = parseOpenFootball(feed);

  it('keys played matches by name pair', () => {
    expect(byKey.has(pairKey('Netherlands', 'Morocco'))).toBe(true);
    expect(byKey.get(pairKey('Netherlands', 'Morocco'))!.decidedBy).toBe('penalties');
  });

  it('keys played matches by official number', () => {
    expect(byNum.get(73)!.team1).toBe('South Africa');
    expect(byNum.get(75)!.pen).toEqual([2, 3]);
  });

  it('skips unplayed matches (no full-time score)', () => {
    expect(byNum.has(89)).toBe(false);
    expect(byKey.size).toBe(2);
  });

  it('parses goal scorers with minutes', () => {
    expect(byNum.get(73)!.awayScorers[0]).toEqual({ name: 'Eustáquio', minute: '90+2' });
  });

  it('does not index placeholder-team rows by number', () => {
    const withPlaceholderScore = parseOpenFootball([
      { num: 90, round: 'Round of 16', team1: 'W75', team2: 'W78', score: { ft: [1, 0] } },
    ]);
    expect(withPlaceholderScore.byNum.has(90)).toBe(false);
  });
});

// ── normalisation + aliases ─────────────────────────────────────────────────
describe('normTeam', () => {
  it('aliases divergent feed names to the roster name', () => {
    expect(normTeam('United States')).toBe('usa');
    expect(normTeam('USA')).toBe('usa');
    expect(normTeam('South Korea')).toBe(normTeam('Korea Republic'));
    expect(normTeam('Türkiye')).toBe('turkey');
  });
});

// ── buildTeamLookup ─────────────────────────────────────────────────────────
const ROSTER: Team[] = [
  { id: 1449, name: 'Germany' },
  { id: 4040, name: 'Paraguay' },
  { id: 1649, name: 'Netherlands' },
  { id: 1435, name: 'Morocco' },
  { id: 1448, name: 'Brazil' },
  { id: 1458, name: 'Japan' },
  { id: 1451, name: 'Sweden' },
];
const lookup = buildTeamLookup(ROSTER);

describe('buildTeamLookup', () => {
  it('maps normalised names to roster identity', () => {
    expect(lookup.get(normTeam('Paraguay'))).toEqual({ id: 4040, name: 'Paraguay' });
  });
});

// ── reconcileKnockoutResults — the synchronization engine ───────────────────
describe('reconcileKnockoutResults', () => {
  const { byNum } = parseOpenFootball([
    { num: 74, round: 'Round of 32', team1: 'Germany', team2: 'Paraguay', date: '2026-06-29',
      score: { ht: [0, 1], ft: [1, 1], et: [1, 1], p: [3, 4] } },
    { num: 75, round: 'Round of 32', team1: 'Netherlands', team2: 'Morocco', date: '2026-06-29',
      score: { ht: [0, 0], ft: [1, 1], et: [1, 1], p: [2, 3] } },
    { num: 76, round: 'Round of 32', team1: 'Brazil', team2: 'Japan', date: '2026-06-29',
      score: { ft: [2, 1], ht: [0, 1] } },
  ]);

  const mkFixture = (over: Partial<Fixture>): Fixture => ({
    id: 1, home_team_name: 'TBD', away_team_name: 'TBD',
    status: 'upcoming', stage: 'round_of_32', match_date: '2026-06-29T20:30:00Z',
    ...over,
  });

  it('overrides a wrong standings prediction with the real teams + penalty result', () => {
    // Standings *predicted* Germany vs Sweden; reality is Germany vs Paraguay (pens).
    const predicted = mkFixture({
      match_id_external: 'wc26-74',
      home_team_name: 'Germany', home_team_id: 1449,
      away_team_name: 'Sweden', away_team_id: 1451,
    });
    const [out] = reconcileKnockoutResults([predicted], byNum, lookup);
    expect(out.home_team_name).toBe('Germany');
    expect(out.away_team_name).toBe('Paraguay'); // corrected!
    expect(out.away_team_id).toBe(4040);
    expect(out.status).toBe('finished');
    expect(out.pen_score).toEqual([3, 4]);
    expect(out.decided_by).toBe('penalties');
    expect(out.winner_name).toBe('Paraguay');
    expect([out.home_score, out.away_score]).toEqual([1, 1]);
  });

  it('resolves the away penalty winner (Netherlands–Morocco)', () => {
    const f = mkFixture({ id: 75, match_id_external: 'wc26-75',
      home_team_name: 'Netherlands', away_team_name: 'Morocco' });
    const [out] = reconcileKnockoutResults([f], byNum, lookup);
    expect(out.winner_name).toBe('Morocco');
    expect(out.pen_score).toEqual([2, 3]);
    expect(out.decided_by).toBe('penalties');
  });

  it('handles a plain regulation knockout win', () => {
    const f = mkFixture({ id: 76, match_id_external: 'wc26-76',
      home_team_name: 'Brazil', away_team_name: 'Japan' });
    const [out] = reconcileKnockoutResults([f], byNum, lookup);
    expect(out.winner_name).toBe('Brazil');
    expect(out.pen_score).toBeNull();
    expect(out.decided_by).toBe('regulation');
    expect([out.home_score, out.away_score]).toEqual([2, 1]);
  });

  it('leaves group fixtures untouched', () => {
    const g = mkFixture({ stage: 'group', match_id_external: 'wc26-74', home_team_name: 'Germany' });
    const [out] = reconcileKnockoutResults([g], byNum, lookup);
    expect(out.status).toBe('upcoming');
    expect(out.pen_score).toBeUndefined();
  });

  it('keeps the prediction when the official match is not played yet', () => {
    const f = mkFixture({ match_id_external: 'wc26-99',
      home_team_name: 'Winner 95', away_team_name: 'Winner 96' });
    const [out] = reconcileKnockoutResults([f], byNum, lookup);
    expect(out.status).toBe('upcoming');
    expect(out.home_team_name).toBe('Winner 95');
  });

  it('is a no-op with an empty feed', () => {
    const f = mkFixture({ match_id_external: 'wc26-74' });
    const [out] = reconcileKnockoutResults([f], new Map(), lookup);
    expect(out).toBe(f);
  });
});

// ── resolveKnockoutProgression — bracket adjacency propagation ──────────────
describe('resolveKnockoutProgression', () => {
  const mk = (over: Partial<Fixture>): Fixture => ({
    id: over.match_number!, home_team_name: 'TBD', away_team_name: 'TBD',
    status: 'upcoming', stage: 'round_of_32', match_date: '2026-06-29T20:30:00Z',
    ...over,
  });

  it('propagates the R32 penalty winner (Germany) into its R16 slot', () => {
    // Match 74 (Germany vs Paraguay) feeds match 89's home slot.
    const m74 = mk({
      match_number: 74, stage: 'round_of_32', status: 'finished',
      home_team_name: 'Germany', home_team_id: 1449,
      away_team_name: 'Paraguay', away_team_id: 4040,
      home_score: 1, away_score: 1, pen_score: [3, 4], winner_name: 'Paraguay',
    });
    // Match 77 (R32) hasn't been played — 89's away slot must stay TBD.
    const m77 = mk({ match_number: 77, stage: 'round_of_32', status: 'upcoming' });
    const m89 = mk({ match_number: 89, stage: 'round_of_16' });

    const [, , out89] = resolveKnockoutProgression([m74, m77, m89]);
    expect(out89.home_team_name).toBe('Paraguay');
    expect(out89.home_team_id).toBe(4040);
    expect(out89.away_team_name).toBe('TBD'); // feeder 77 undecided — no guess
  });

  it('never guesses a winner from a drawn, unresolved feeder', () => {
    const m73 = mk({ match_number: 73, stage: 'round_of_32', status: 'finished',
      home_team_name: 'South Africa', away_team_name: 'Canada',
      home_score: 1, away_score: 1, winner_name: undefined }); // draw, no pens yet
    const m90 = mk({ match_number: 90, stage: 'round_of_16' });

    const [, out90] = resolveKnockoutProgression([m73, m90]);
    expect(out90.home_team_name).toBe('TBD');
  });

  it('propagates the LOSER (not winner) into the third-place match', () => {
    const sf1 = mk({ match_number: 101, stage: 'semi', status: 'finished',
      home_team_name: 'Brazil', home_team_id: 1448,
      away_team_name: 'France', away_team_id: 1439,
      home_score: 2, away_score: 1, winner_name: 'Brazil' });
    const sf2 = mk({ match_number: 102, stage: 'semi', status: 'upcoming' });
    const third = mk({ match_number: 103, stage: 'third_place' });
    const final = mk({ match_number: 104, stage: 'final' });

    const [, , outThird, outFinal] = resolveKnockoutProgression([sf1, sf2, third, final]);
    expect(outThird.home_team_name).toBe('France'); // loser of SF1
    expect(outThird.home_team_id).toBe(1439);
    expect(outFinal.home_team_name).toBe('Brazil'); // winner of SF1
    expect(outFinal.home_team_id).toBe(1448);
  });

  it('is idempotent — running twice produces the same result', () => {
    const m74 = mk({ match_number: 74, stage: 'round_of_32', status: 'finished',
      home_team_name: 'Germany', home_team_id: 1449,
      away_team_name: 'Paraguay', away_team_id: 4040,
      winner_name: 'Paraguay' });
    const m77 = mk({ match_number: 77, stage: 'round_of_32', status: 'upcoming' });
    const m89 = mk({ match_number: 89, stage: 'round_of_16' });

    const once = resolveKnockoutProgression([m74, m77, m89]);
    const twice = resolveKnockoutProgression(once);
    expect(twice[2].home_team_name).toBe(once[2].home_team_name);
  });

  it('leaves fixtures with no adjacency entry (e.g. R32) untouched', () => {
    const m73 = mk({ match_number: 73, stage: 'round_of_32' });
    const [out] = resolveKnockoutProgression([m73]);
    expect(out).toBe(m73);
  });
});

// ── getOfficialMatchNumber / normalizeMatchNumbers ──────────────────────────
// Root cause of the "wrong kickoff time" report: the exported `match_number`
// field does NOT always match the FIFA number embedded in `match_id_external`
// (real production data, e.g. the fixture at NRG Stadium Houston is externally
// "wc26-76" but was exported with match_number 74). Since resolveKnockoutProgression
// and every "#N" badge trust match_number, that mismatch silently fed the wrong
// bracket adjacency and displayed the wrong match number — not a timezone bug.
describe('getOfficialMatchNumber / normalizeMatchNumbers', () => {
  const mkFixture = (over: Partial<Fixture>): Fixture => ({
    id: 1, home_team_name: 'TBD', away_team_name: 'TBD',
    status: 'upcoming', stage: 'round_of_32', match_date: '2026-06-29T17:00:00Z',
    ...over,
  });

  it('prefers the external id number over a mismatched match_number label', () => {
    expect(getOfficialMatchNumber({ match_id_external: 'wc26-76', match_number: 74 })).toBe(76);
  });

  it('falls back to match_number when there is no external id', () => {
    expect(getOfficialMatchNumber({ match_number: 42 })).toBe(42);
  });

  it('corrects the real scrambled case: Houston R32 slot mislabeled 74, truly 76', () => {
    const f = mkFixture({ match_number: 74, match_id_external: 'wc26-76' });
    const [out] = normalizeMatchNumbers([f]);
    expect(out.match_number).toBe(76);
  });

  it('is a referential no-op when already aligned', () => {
    const f = mkFixture({ match_number: 73, match_id_external: 'wc26-73' });
    const [out] = normalizeMatchNumbers([f]);
    expect(out).toBe(f);
  });

  it('end-to-end: normalizing first makes progression wire the correct feeders despite scrambled labels', () => {
    // True match 76 (Brazil beat Japan) was exported as match_number 74.
    const brazilJapan = mkFixture({
      id: 1, match_number: 74, match_id_external: 'wc26-76', status: 'finished',
      home_team_name: 'Brazil', home_team_id: 1448, away_team_name: 'Japan', away_team_id: 1458,
      home_score: 2, away_score: 1, winner_name: 'Brazil',
    });
    // True match 78 hasn't been played yet, exported as match_number 77.
    const unplayedFeeder = mkFixture({ id: 2, match_number: 77, match_id_external: 'wc26-78', status: 'upcoming' });
    // R16 slot 91 (correctly aligned in production data) is fed by true [76, 78].
    const r16Slot91 = mkFixture({ id: 3, match_number: 91, match_id_external: 'wc26-91', stage: 'round_of_16' });

    const normalized = normalizeMatchNumbers([brazilJapan, unplayedFeeder, r16Slot91]);
    const [, , out91] = resolveKnockoutProgression(normalized);
    expect(out91.home_team_name).toBe('Brazil'); // fed from true match 76
    expect(out91.away_team_name).toBe('TBD');    // true match 78 undecided — no guessing

    // Without normalization, the raw (scrambled) labels 74/77 don't match
    // KNOCKOUT_FEEDS[91] = [76, 78] at all, so nothing propagates.
    const [, , unnormalized91] = resolveKnockoutProgression([brazilJapan, unplayedFeeder, r16Slot91]);
    expect(unnormalized91.home_team_name).toBe('TBD');
  });
});

// ── toGoalScorers — penalty / own-goal annotation ───────────────────────────
describe('toGoalScorers', () => {
  it('annotates penalties and own goals, strips the trailing apostrophe', () => {
    expect(toGoalScorers([
      { name: 'A', minute: "23'", penalty: true },
      { name: 'B', minute: '45+1', owngoal: true },
    ])).toEqual([
      { name: 'A (pen)', minute: '23' },
      { name: 'B (og)', minute: '45+1' },
    ]);
  });

  it('accepts a single object as well as an array', () => {
    expect(toGoalScorers({ name: 'Solo', minute: "9'" })).toEqual([{ name: 'Solo', minute: '9' }]);
  });
});
