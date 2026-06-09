import { KnockoutData, KnockoutMatch } from '@shared/types';
import { getFlag } from '../../utils/flagUtils';
import { Trophy } from 'lucide-react';

interface Props {
  knockout: KnockoutData;
}

interface SlotProps {
  team?: string;
  score?: number | null;
  opponent_score?: number | null;
  isWinner?: boolean;
  label?: string;
}

function MatchSlot({ team, score, opponent_score, isWinner, label }: SlotProps) {
  const hasScore = score !== null && score !== undefined;
  const won = hasScore && score! > (opponent_score ?? -1);

  return (
    <div className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs
      border transition-colors
      ${isWinner ? 'border-accent-gold/40 bg-accent-gold/5' :
        team && team !== 'TBD' ? 'border-border bg-bg-elevated' : 'border-border/40 bg-bg-surface/50'}`}>
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <span className="text-sm shrink-0">{team && team !== 'TBD' ? getFlag(team) : '🏳'}</span>
        <span className={`font-display font-semibold truncate text-[11px]
          ${isWinner ? 'text-accent-gold winner-shimmer' :
            team && team !== 'TBD' ? 'text-text-primary' : 'text-text-dim'}`}>
          {team || label || 'TBD'}
        </span>
      </div>
      {hasScore && (
        <span className={`font-mono font-bold tabular-nums shrink-0 text-xs
          ${won ? 'text-text-primary' : 'text-text-dim'}`}>
          {score}
        </span>
      )}
    </div>
  );
}

interface MatchCardProps {
  match?: KnockoutMatch;
  slotHome?: string;
  slotAway?: string;
  label?: string;
}

function MatchCard({ match, slotHome, slotAway, label }: MatchCardProps) {
  const homeWon = match?.home_score !== null && match?.home_score !== undefined &&
    match?.away_score !== null && match?.away_score !== undefined &&
    match.home_score > match.away_score!;
  const awayWon = match?.home_score !== null && match?.home_score !== undefined &&
    match?.away_score !== null && match?.away_score !== undefined &&
    match.away_score! > match.home_score;

  return (
    <div className="w-36 rounded-lg border border-border bg-bg-surface overflow-hidden shadow-card flex-shrink-0">
      <MatchSlot
        team={match?.home_team || slotHome}
        score={match?.home_score}
        opponent_score={match?.away_score}
        isWinner={homeWon}
        label={slotHome}
      />
      <div className="h-px bg-border/50" />
      <MatchSlot
        team={match?.away_team || slotAway}
        score={match?.away_score}
        opponent_score={match?.home_score}
        isWinner={awayWon}
        label={slotAway}
      />
    </div>
  );
}

function RoundColumn({ title, matches, slotLabels }: {
  title: string;
  matches: KnockoutMatch[];
  slotLabels?: string[][];
}) {
  return (
    <div className="flex flex-col gap-3 min-w-[152px]">
      <div className="text-[10px] font-display font-semibold uppercase tracking-widest
        text-accent-gold text-center pb-1 border-b border-border/50">
        {title}
      </div>
      <div className="flex flex-col justify-around flex-1 gap-3">
        {matches.length > 0
          ? matches.map((m, i) => (
              <MatchCard
                key={m.match_id || i}
                match={m}
                slotHome={slotLabels?.[i]?.[0]}
                slotAway={slotLabels?.[i]?.[1]}
              />
            ))
          : Array.from({ length: Math.max(slotLabels?.length || 1, 1) }).map((_, i) => (
              <MatchCard
                key={i}
                slotHome={slotLabels?.[i]?.[0] || 'TBD'}
                slotAway={slotLabels?.[i]?.[1] || 'TBD'}
              />
            ))}
      </div>
    </div>
  );
}

function generateR32Slots(): string[][] {
  return [
    ['1A','2C'],['1B','2D'],['1C','2A'],['1D','2B'],
    ['1E','2G'],['1F','2H'],['1G','2E'],['1H','2F'],
    ['1I','2K'],['1J','2L'],['1K','2I'],['1L','2J'],
    ['3rd-1','3rd-2'],['3rd-3','3rd-4'],['3rd-5','3rd-6'],['3rd-7','3rd-8'],
  ];
}

export default function KnockoutBracket({ knockout }: Props) {
  const r32 = knockout?.round_of_32 || [];
  const r16 = knockout?.round_of_16 || [];
  const qf = knockout?.quarter_finals || [];
  const sf = knockout?.semi_finals || [];
  const fin = knockout?.final;
  const champion = knockout?.champion;

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-6 items-start min-w-max px-2 py-4">
        <RoundColumn
          title="Round of 32"
          matches={r32.slice(0, 8)}
          slotLabels={generateR32Slots().slice(0, 8)}
        />

        {/* vertical separator */}
        <div className="w-px bg-border self-stretch mx-1 mt-8" />

        <RoundColumn
          title="Round of 16"
          matches={r16.slice(0, 4)}
          slotLabels={[['W49','W50'],['W51','W52'],['W53','W54'],['W55','W56']]}
        />

        <div className="w-px bg-border self-stretch mx-1 mt-8" />

        <RoundColumn
          title="Quarter-Finals"
          matches={qf.slice(0, 2)}
          slotLabels={[['W57','W58'],['W59','W60']]}
        />

        <div className="w-px bg-border self-stretch mx-1 mt-8" />

        <RoundColumn
          title="Semi-Finals"
          matches={sf.slice(0, 1)}
          slotLabels={[['W QF1','W QF2']]}
        />

        <div className="w-px bg-border self-stretch mx-1 mt-8" />

        {/* Final + Champion */}
        <div className="flex flex-col gap-4 min-w-[152px]">
          <div className="text-[10px] font-display font-semibold uppercase tracking-widest
            text-accent-gold text-center pb-1 border-b border-border/50">
            Final
          </div>
          {fin
            ? <MatchCard match={fin as KnockoutMatch} slotHome="SF1 Winner" slotAway="SF2 Winner" />
            : <MatchCard slotHome="SF1 Winner" slotAway="SF2 Winner" />}

          {champion && (
            <div className="flex flex-col items-center gap-2 mt-2 p-3
              border border-accent-gold/40 rounded-lg bg-accent-gold/5 shadow-gold">
              <Trophy size={20} className="text-accent-glow" />
              <span className="text-[10px] text-text-dim uppercase tracking-widest">Champion</span>
              <span className="font-display font-bold text-lg text-accent-glow winner-shimmer">
                {champion}
              </span>
              <span className="text-2xl">{getFlag(champion)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
