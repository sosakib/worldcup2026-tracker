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
