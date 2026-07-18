import { useNavigate } from 'react-router-dom';
import { KnockoutData, KnockoutMatch } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { Trophy, Medal } from 'lucide-react';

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
  /** 'bronze' restyles the winner treatment for the third-place play-off —
   *  gold is reserved for the championship path. */
  accent?: 'gold' | 'bronze';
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
      className="w-5 h-3.5 rounded-[2px] object-cover shrink-0 img-outline"
      loading="lazy"
      onError={e => { (e.target as HTMLImageElement).style.opacity = '0'; }}
    />
  );
}

function MatchSlot({ team, score, opponent_score, isWinner, accent = 'gold' }: SlotProps) {
  const hasScore = score !== null && score !== undefined;
  const won = hasScore && score! > (opponent_score ?? -1);
  const isReal = !!team && team !== 'TBD' && !!getIsoCode(team);
  const bronze = accent === 'bronze';

  return (
    <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded text-xs transition-colors"
      style={{
        border: `1px solid ${isWinner ? (bronze ? 'var(--border-bronze)' : 'var(--border-gold)') : 'var(--border-glass)'}`,
        background: isWinner ? (bronze ? 'var(--accent-bronze-soft)' : 'var(--accent-gold-soft)') : 'var(--bg-glass-strong)',
      }}>
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <SlotFlag team={team} />
        <span className={`font-semibold truncate text-[11px] ${isWinner && !bronze ? 'winner-shimmer' : ''}`}
          style={!isWinner
            ? { color: isReal ? 'var(--text-primary)' : 'var(--text-muted)' }
            : bronze ? { color: 'var(--accent-bronze)' } : undefined}>
          {team || 'TBD'}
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
  accent?: 'gold' | 'bronze';
}

function MatchCard({ match, accent = 'gold' }: MatchCardProps) {
  const navigate = useNavigate();
  const homeWon = match?.home_score !== null && match?.home_score !== undefined &&
    match?.away_score !== null && match?.away_score !== undefined &&
    match.home_score > match.away_score!;
  const awayWon = match?.home_score !== null && match?.home_score !== undefined &&
    match?.away_score !== null && match?.away_score !== undefined &&
    match.away_score! > match.home_score;

  const matchId = match?.id;
  const goToMatch = () => { if (matchId != null) navigate(`/match/${matchId}`); };

  return (
    <div
      className={`result-card w-40 rounded-lg overflow-hidden flex-shrink-0 ${matchId != null ? 'cursor-pointer' : ''}`}
      style={{
        border: `1px solid ${accent === 'bronze' ? 'var(--border-bronze)' : 'var(--border-glass)'}`,
        background: 'var(--bg-glass)',
        boxShadow: 'var(--shadow-glass)',
      }}
      role={matchId != null ? 'button' : undefined}
      tabIndex={matchId != null ? 0 : undefined}
      aria-label={matchId != null ? `${teamName(match, 'home') || 'TBD'} vs ${teamName(match, 'away') || 'TBD'}` : undefined}
      onClick={matchId != null ? goToMatch : undefined}
      onKeyDown={matchId != null ? (e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToMatch(); } }) : undefined}
    >
      <MatchSlot
        team={teamName(match, 'home')}
        score={match?.home_score}
        opponent_score={match?.away_score}
        isWinner={homeWon}
        accent={accent}
      />
      <div className="h-px" style={{ background: 'var(--border-glass)' }} />
      <MatchSlot
        team={teamName(match, 'away')}
        score={match?.away_score}
        opponent_score={match?.home_score}
        isWinner={awayWon}
        accent={accent}
      />
    </div>
  );
}

/**
 * Renders every match handed to it — no truncation. Each round's array
 * already comes fully sized (16/8/4/2) from the knockout data pipeline; this
 * component's only job is to lay them out, never to decide how many exist.
 */
function RoundColumn({ title, matches }: {
  title: string;
  matches: KnockoutMatch[];
}) {
  return (
    <div className="flex flex-col gap-3 min-w-[168px]">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-center pb-1"
        style={{ color: 'var(--accent-gold)', borderBottom: '1px solid var(--border-glass)' }}>
        {title}
        <span className="ml-1.5 font-normal normal-case" style={{ color: 'var(--text-muted)' }}>
          ({matches.length})
        </span>
      </div>
      <div className="flex flex-col justify-around flex-1 gap-3">
        {matches.map((m, i) => (
          <MatchCard key={m.match_id || m.id || i} match={m} />
        ))}
      </div>
    </div>
  );
}

export default function KnockoutBracket({ knockout }: Props) {
  const r32 = knockout?.round_of_32 || [];
  const r16 = knockout?.round_of_16 || [];
  const qf = knockout?.quarter_finals || [];
  const sf = knockout?.semi_finals || [];
  const fin = knockout?.final;
  const third = knockout?.third_place;
  const champion = knockout?.champion;

  return (
    <div className="overflow-x-auto pb-4 snap-x snap-mandatory sm:snap-none">
      <div className="flex gap-6 items-start min-w-max px-2 py-4">
        <div className="snap-start">
          <RoundColumn title="Round of 32" matches={r32} />
        </div>

        {/* vertical separator */}
        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        <div className="snap-start">
          <RoundColumn title="Round of 16" matches={r16} />
        </div>

        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        <div className="snap-start">
          <RoundColumn title="Quarter-Finals" matches={qf} />
        </div>

        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        <div className="snap-start">
          <RoundColumn title="Semi-Finals" matches={sf} />
        </div>

        <div className="w-px self-stretch mx-1 mt-8" style={{ background: 'var(--border-glass)' }} />

        {/* Final + Champion */}
        <div className="flex flex-col gap-4 min-w-[168px] snap-start">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-center pb-1"
            style={{ color: 'var(--accent-gold)', borderBottom: '1px solid var(--border-gold)' }}>
            Final
          </div>
          <MatchCard match={fin as KnockoutMatch | undefined} />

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

          {/* Third Place play-off — bronze identity, deliberately NOT the
              Final's gold: different stakes, different metal. Fed by the two
              semi-final losers via resolveKnockoutProgression. */}
          {third && (
            <div className="mt-2 pt-4" style={{ borderTop: '1px dashed var(--border-bronze)' }}>
              <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold
                uppercase tracking-widest pb-2"
                style={{ color: 'var(--accent-bronze)' }}>
                <Medal size={11} />
                Third Place
              </div>
              <MatchCard match={third} accent="bronze" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
