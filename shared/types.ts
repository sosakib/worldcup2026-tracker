export interface Team {
  id: number;
  name: string;
  short_name?: string;
  flag_emoji?: string;
  group_name?: string;
  confederation?: string;
  created_at?: string;
}

export interface Fixture {
  id: number;
  home_team_id?: number;
  away_team_id?: number;
  home_team_name: string;
  away_team_name: string;
  home_score?: number | null;
  away_score?: number | null;
  status: 'upcoming' | 'live' | 'finished' | 'postponed';
  stage: 'group' | 'round_of_32' | 'round_of_16' | 'quarter' | 'semi' | 'third_place' | 'final';
  group_name?: string;
  match_date: string;
  venue?: string;
  city?: string;
  match_id_external?: string;
  last_synced?: string;
  /** Global chronological match number (1..104), computed by the API */
  match_number?: number;
}

export interface LiveScore {
  id: number;
  match_id: number;
  home_score: number;
  away_score: number;
  minute?: number;
  status: string;
  events?: MatchEvent[];
  updated_at: string;
  fixture?: Fixture;
}

export interface Standing {
  id: number;
  group_name: string;
  team_id?: number;
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_diff: number;
  points: number;
  form?: string;
  position?: number;
  updated_at?: string;
}

export interface MatchEvent {
  id?: number;
  match_id?: number;
  minute?: number;
  event_type: 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'var';
  team_id?: number;
  player_name?: string;
  detail?: string;
}

export interface MatchDetail {
  fixture: Fixture;
  events: MatchEvent[];
  statistics?: MatchStatistic[];
  lineups?: TeamLineup[];
  live?: LiveScore;
}

export interface MatchStatistic {
  name: string;
  home: string | number;
  away: string | number;
}

export interface TeamLineup {
  team_id: number;
  team_name: string;
  formation?: string;
  starting: Player[];
  substitutes: Player[];
}

export interface Player {
  name: string;
  position?: string;
  number?: number;
}

export interface PlayerStat {
  player_name: string;
  team_name: string;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}

export interface SyncStatus {
  last_sync: string | null;
  next_sync: string | null;
  status: 'idle' | 'syncing' | 'error';
  tournament_active: boolean;
  initial_sync_done: boolean;
  error_message?: string;
}

export interface WallChartData {
  groups: GroupData[];
  knockout: KnockoutData;
}

export interface GroupData {
  group_name: string;
  standings: Standing[];
  fixtures: Fixture[];
}

export interface KnockoutData {
  round_of_32: KnockoutMatch[];
  round_of_16: KnockoutMatch[];
  quarter_finals: KnockoutMatch[];
  semi_finals: KnockoutMatch[];
  final: KnockoutMatch;
  champion?: string;
}

export interface KnockoutMatch {
  id?: number;
  match_id?: string;
  home_team?: string;
  away_team?: string;
  home_score?: number | null;
  away_score?: number | null;
  status?: string;
  match_date?: string;
  winner?: string;
  slot_home?: string;
  slot_away?: string;
}

export type TimezoneOption = {
  label: string;
  value: string;
  offset: string;
};

export const TIMEZONE_OPTIONS: TimezoneOption[] = [
  { label: 'BST (GMT+6)', value: 'Asia/Dhaka', offset: '+06:00' },
  { label: 'UTC (GMT+0)', value: 'UTC', offset: '+00:00' },
  { label: 'IST (GMT+5:30)', value: 'Asia/Kolkata', offset: '+05:30' },
  { label: 'EST (GMT-5)', value: 'America/New_York', offset: '-05:00' },
  { label: 'CET (GMT+1)', value: 'Europe/Paris', offset: '+01:00' },
  { label: 'PST (GMT-8)', value: 'America/Los_Angeles', offset: '-08:00' },
  { label: 'AEST (GMT+10)', value: 'Australia/Sydney', offset: '+10:00' },
  { label: 'BRT (GMT-3)', value: 'America/Sao_Paulo', offset: '-03:00' },
  { label: 'GST (GMT+4)', value: 'Asia/Dubai', offset: '+04:00' },
];

export const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'] as const;
export type GroupName = typeof GROUPS[number];
