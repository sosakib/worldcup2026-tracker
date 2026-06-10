export const API_BASE = '/api';

export const GROUPS = ['A','B','C','D','E','F','G','H','I','J','K','L'] as const;

export const STAGES = [
  { value: 'group',       label: 'Group Stage' },
  { value: 'round_of_32', label: 'Round of 32' },
  { value: 'round_of_16', label: 'Round of 16' },
  { value: 'quarter',     label: 'Quarter-Finals' },
  { value: 'semi',        label: 'Semi-Finals' },
  { value: 'third_place', label: 'Third Place' },
  { value: 'final',       label: 'Final' },
] as const;

/** Display labels for knockout stage badges on fixture cards */
export const STAGE_LABELS: Record<string, string> = {
  round_of_32: 'Round of 32',
  round_of_16: 'Round of 16',
  quarter: 'Quarter-Final',
  semi: 'Semi-Final',
  third_place: 'Third Place',
  final: 'Final',
};

export const TOURNAMENT_START = new Date('2026-06-11T19:00:00Z');

export const DID_YOU_KNOW = [
  'The 2026 World Cup is the first with 48 teams across 12 groups.',
  'Three host nations: USA, Canada, and Mexico.',
  'MetLife Stadium, New Jersey will host the Final on July 19, 2026.',
  '104 matches total — the most in World Cup history.',
  'The new 48-team format means more teams qualify from every confederation.',
  'Each group has 4 teams; the top 2 plus 8 best third-placed teams advance.',
  'Boston, Dallas, Houston, Kansas City, LA, Miami, NYC, Philadelphia, San Francisco, Seattle all host games.',
  'FIFA World Cup 2026 — the Centennial celebration of the tournament.',
];
