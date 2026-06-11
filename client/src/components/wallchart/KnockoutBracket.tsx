import { KnockoutData, KnockoutMatch } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { Trophy } from 'lucide-react';

interface Props {
  knockout: KnockoutData;
}

/** API rows are raw fixtures (home_team_name); the shared type uses home_team. */
function teamName(match: KnockoutMatch | undefined, side: 'home' | 'away'): string | undefined {
  if (!match) return undefined;
  const m = match as any;
  return m[`${side}_team`] || m[`${side}_team_name`];
}

interface SlotProps {
  team?: string;
  score?: number | null;
  opponent_score?: number | null;
  isWinner?: boolean;
  label?: string;
}

function SlotFlag({ team }: { team?: string }) {
  const iso = team ? getIsoCode(team) : '';
  if (!iso) {
    return (
      <span className="w-5 h-3.5 rounded-[2px] shrink-0 inline-block"
        style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }} />
    );
  }
  return (
    <img
      src={getFlagUrl(team!, 'w20')}
      alt=""
      aria-hidden="true"
      className="w-5 h-3.5 rounded-[2px] object-cover shrink-0 border border-white/10"
      loading="lazy"
      onError={e => { (e.target as HTMLImageElement).style.opacity = '0'; }}
    />
  );
}

function MatchSlot({ team, score, opponent_score, isWinner, label }: SlotProps) {
  const hasScore = score !== null && score !== undefined;
  const won = hasScore && score! > (opponent_score ?? -1);
  const isReal = !!team && team !== 'TBD' && !!getIsoCode(team);

  return (
    <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs transition-colors"
      style={{
        border: `1px solid ${isWinner ? 'var(--border-gold)' : 'var(--border-glass)'}`,
        background: isWinner ? 'var(--accent-gold-soft)' : 'var(--bg-glass-strong)',
      }}>
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <SlotFlag team={team} />
        <span className={`font-semibold truncate text-[11px] ${isWinner ? 'winner-shimmer' : ''}`}
          style={!isWinner ? { color: isReal ? 'var(--text-primary)' : 'var(--text-muted)' } : undefined}>
          {team || label || 'TBD'}
        </span>
      </div>
      {hasScore && (
        <span className="font-mono font-bold tabular-nums shrink-0 text-xs"
          style={{ color: won ? 'var(--text-primary)' : 'var(--text-muted)' }}>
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
}

function MatchCard({ match, slotHome, slotAway }: MatchCardProps) {
  const homeWon = match?.home_score !== null && match?.home_score !== undefined &&
    match?.away_score !== null && match?.away_score !== undefined &&
    match.home_score > match.away_score!;
  const awayWon = match?.home_score !== null && match?.home_score !== undefined &&
    match?.away_score !== null && match?.away_score !== undefined &&
    match.away_score! > match.home_score;

  return (
    <div className="w-40 rounded-lg overflow-hidden flex-shrink-0"
      style={{ border: '1px solid var(--border-glass)', background: 'var(--bg-glass)',
        boxShadow: 'var(--shadow-glass)' }}>
      <MatchSlot
        team={teamName(match, 'home') || slotHome}
        score={match?.home_score}
        opponent_score={match?.away_score}
        isWinner={homeWon}
        label={slotHome}
      />
      <div className="h-px" style={{ background: 'var(--border-glass)' }} />
      <MatchSlot
        team={teamName(match, 'away') || slotAway}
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
    <div className="flex flex-col gap-3 min-w-[168px]">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-center pb-1"
        style={{ color: 'var(--accent-gold)', borderBottom: '1px solid var(--border-glass)' }}>
        {title}
      </div>
      <div className="flex flex-col justify-around flex-1 gap-3">
        {matches.length > 0
          ? matches.map((m, i) => (
              <MatchCard
                key={m.match_id || m.id || i}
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
    <div className="overflow-x-auto pb-4 snap-x snap-mandatory sm:snap-none">
      <div className="flex gap-6 items-start min-w-max px-2 py-4">
        <div className="snap-start">
          <RoundColumn
            title="Round of 32"
            matches={r32.slice(0, 8)}
            slotLabels={generateR32Slots().slice(0, 8)}
          />
        </div>

        {/* vertical separator */}
        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        <div className="snap-start">
          <RoundColumn
            title="Round of 16"
            matches={r16.slice(0, 4)}
            slotLabels={[['W49','W50'],['W51','W52'],['W53','W54'],['W55','W56']]}
          />
        </div>

        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        <div className="snap-start">
          <RoundColumn
            title="Quarter-Finals"
            matches={qf.slice(0, 2)}
            slotLabels={[['W57','W58'],['W59','W60']]}
          />
        </div>

        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        <div className="snap-start">
          <RoundColumn
            title="Semi-Finals"
            matches={sf.slice(0, 1)}
            slotLabels={[['W QF1','W QF2']]}
          />
        </div>

        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        {/* Final + Champion */}
        <div className="flex flex-col gap-4 min-w-[168px] snap-start">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-center pb-1"
            style={{ color: 'var(--accent-gold)', borderBottom: '1px solid var(--border-gold)' }}>
            Final
          </div>
          {fin
            ? <MatchCard match={fin as KnockoutMatch} slotHome="SF1 Winner" slotAway="SF2 Winner" />
            : <MatchCard slotHome="SF1 Winner" slotAway="SF2 Winner" />}

          <div className="champion-slot flex flex-col items-center gap-2 mt-2 p-3">
            <Trophy size={20} style={{ color: 'var(--accent-gold)' }} />
            <span className="text-[10px] uppercase tracking-widest"
              style={{ color: 'var(--text-muted)' }}>
              Champion
            </span>
            <span className={`font-display text-xl tracking-[0.02em] uppercase ${champion ? 'winner-shimmer' : ''}`}
              style={!champion ? { color: 'var(--text-muted)' } : undefined}>
              {champion || 'TBD'}
            </span>
            {champion && <SlotFlag team={champion} />}
          </div>
        </div>
      </div>
    </div>
  );
}
