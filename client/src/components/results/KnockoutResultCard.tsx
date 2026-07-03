import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, Trophy, ChevronRight, Check, Target } from 'lucide-react';
import { Fixture, ScorePair } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { shortDate } from '../../utils/timeUtils';
import { cityWithCountry } from '../../lib/timezone';
import { STAGE_LABELS } from '../../utils/constants';

interface Props {
  fixture: Fixture;
  offsetMin: number;
  index?: number;
  isNew?: boolean;
}

/** Approx wall-clock end: kickoff + 90' + ~25' (HT + stoppage). */
function finishedAgo(matchDate?: string): string | null {
  if (!matchDate) return null;
  const end = Date.parse(matchDate) + 115 * 60_000;
  const diff = Date.now() - end;
  if (diff < 0) return null;
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `Finished ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Finished ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Finished ${days}d ago`;
}

/** One team row: flag, name, score. Winner gold + bold, loser dimmed. */
function TeamRow({
  name,
  score,
  isWinner,
  isLoser,
  qualified,
}: {
  name: string;
  score?: number | null;
  isWinner: boolean;
  isLoser: boolean;
  qualified: boolean;
}) {
  const iso = getIsoCode(name);
  const color = isWinner ? 'var(--accent-gold)' : isLoser ? 'var(--text-muted)' : 'var(--text-primary)';
  return (
    <div className="flex items-center gap-3">
      {iso ? (
        <img
          src={getFlagUrl(name, 'w40')}
          alt=""
          aria-hidden="true"
          className="w-9 h-6 rounded object-cover shrink-0 img-outline
            shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
          loading="lazy"
          style={{ opacity: isLoser ? 0.55 : 1 }}
          onError={e => { (e.target as HTMLImageElement).style.opacity = '0'; }}
        />
      ) : (
        <span className="w-9 h-6 rounded shrink-0"
          style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }} />
      )}

      <span className="flex items-center gap-2 min-w-0 flex-1">
        <span className="font-bold text-base sm:text-lg truncate" style={{ color }}>
          {name}
        </span>
        {qualified && (
          <span className="hidden sm:inline-flex items-center gap-0.5 text-[9px] font-black tracking-wide
            uppercase rounded-full px-1.5 py-0.5 shrink-0"
            style={{ color: 'var(--accent-gold)', background: 'var(--accent-gold-soft)',
              border: '1px solid var(--border-gold)' }}>
            <Check size={9} strokeWidth={3} />
            Qual.
          </span>
        )}
      </span>

      <span className="font-black text-3xl sm:text-4xl tabular-nums shrink-0 w-9 text-center" style={{ color }}>
        {score ?? '–'}
      </span>
    </div>
  );
}

/** Penalty shootout strip — deliberately unmissable. Winner's tally is gold. */
function PenaltyStrip({ pen, homeWon }: { pen: ScorePair; homeWon: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 mt-3 rounded-lg px-3 py-2"
      style={{ background: 'var(--accent-gold-soft)', border: '1px solid var(--border-gold)' }}>
      <span className="flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em] uppercase"
        style={{ color: 'var(--accent-gold)' }}>
        <Target size={11} strokeWidth={2.5} />
        Penalties
      </span>
      <span className="font-black text-base tabular-nums tracking-wide">
        <span style={{ color: homeWon ? 'var(--accent-gold)' : 'var(--text-muted)' }}>{pen[0]}</span>
        <span className="mx-1.5 font-light" style={{ color: 'var(--text-muted)' }}>–</span>
        <span style={{ color: !homeWon ? 'var(--accent-gold)' : 'var(--text-muted)' }}>{pen[1]}</span>
      </span>
    </div>
  );
}

/** Subtle "after extra time" marker for ET wins that didn't reach penalties. */
function ExtraTimeStrip() {
  return (
    <div className="flex items-center gap-1.5 mt-3 rounded-lg px-3 py-1.5"
      style={{ background: 'var(--bg-glass-strong)', border: '1px solid var(--border-glass)' }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent-gold)' }} />
      <span className="text-[10px] font-bold tracking-[0.16em] uppercase" style={{ color: 'var(--text-secondary)' }}>
        After Extra Time
      </span>
    </div>
  );
}

export default function KnockoutResultCard({ fixture, offsetMin, index = 0, isNew = false }: Props) {
  const navigate = useNavigate();
  const isFinal = fixture.stage === 'final';
  const stageLabel = fixture.stage ? STAGE_LABELS[fixture.stage] : 'Knockout';

  const pen = fixture.pen_score ?? null;
  const et = fixture.et_score ?? null;
  const hasScore = fixture.home_score != null && fixture.away_score != null;

  // Winner is penalty-aware: a 1–1 (pens 3–2) resolves to the shootout winner,
  // never an undecided draw.
  let homeWon = false;
  let awayWon = false;
  if (pen) {
    homeWon = pen[0] > pen[1];
    awayWon = pen[1] > pen[0];
  } else if (hasScore) {
    homeWon = fixture.home_score! > fixture.away_score!;
    awayWon = fixture.away_score! > fixture.home_score!;
  }
  const decided = homeWon || awayWon;
  const winnerName = fixture.winner_name ?? (homeWon ? fixture.home_team_name : awayWon ? fixture.away_team_name : null);

  // FT / AET / PENS pill
  const statusLabel = pen ? 'Pens' : et ? 'AET' : 'FT';

  const ago = finishedAgo(fixture.match_date);
  const decidedDesc = pen
    ? `, drawn ${fixture.home_score}–${fixture.away_score} after extra time, ${winnerName} win ${homeWon ? pen[0] : pen[1]}–${homeWon ? pen[1] : pen[0]} on penalties`
    : et
      ? `, ${fixture.home_team_name} ${fixture.home_score}, ${fixture.away_team_name} ${fixture.away_score} after extra time`
      : `, ${fixture.home_team_name} ${fixture.home_score}, ${fixture.away_team_name} ${fixture.away_score}`;
  const label = hasScore
    ? `${stageLabel}${decidedDesc}. ${winnerName ? `${winnerName} advance.` : ''}`
    : `${fixture.home_team_name} vs ${fixture.away_team_name}, ${stageLabel}, result pending`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04, duration: 0.3, ease: 'easeOut' }}
      className="h-full"
    >
      <div
        className="result-card knockout-card glass-card relative overflow-hidden h-full flex flex-col cursor-pointer"
        style={{
          borderColor: isFinal ? 'var(--border-gold)' : 'var(--border-glass)',
          boxShadow: isFinal ? 'var(--shadow-gold)' : undefined,
        }}
        onClick={() => navigate(`/match/${fixture.id}`)}
        role="article"
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/match/${fixture.id}`); } }}
        aria-label={label}
      >
        {/* Soft playoff glow in the top-right — distinguishes knockout from group cards */}
        <span aria-hidden="true" className="absolute -top-12 -right-12 w-32 h-32 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, var(--accent-gold-soft), transparent 70%)' }} />

        <div className="relative z-10 p-4 sm:p-5 flex flex-col flex-1">

          {/* Top row: stage badge + match no · status */}
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-[0.12em]
              uppercase rounded-full px-2.5 py-1"
              style={{ color: 'var(--accent-gold)', background: 'var(--accent-gold-soft)',
                border: '1px solid var(--border-gold)' }}>
              {isFinal && <Trophy size={11} />}
              {stageLabel}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              {isNew && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-[9px] font-black tracking-[0.15em] uppercase rounded-full px-2 py-0.5"
                  style={{ color: 'var(--accent-gold)', background: 'var(--accent-gold-soft)',
                    border: '1px solid var(--border-gold)' }}>
                  New
                </motion.span>
              )}
              {fixture.match_number && (
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  #{fixture.match_number}
                </span>
              )}
              <span className="text-[10px] font-bold tracking-widest uppercase rounded-full px-2 py-0.5"
                style={{ color: decided ? 'var(--accent-gold)' : 'var(--text-muted)',
                  border: `1px solid ${decided ? 'var(--border-gold)' : 'var(--border-glass)'}` }}>
                {hasScore ? statusLabel : 'FT'}
              </span>
            </div>
          </div>

          {/* Teams stacked — winner gold, loser dimmed */}
          <div className="flex flex-col gap-2.5">
            <TeamRow
              name={fixture.home_team_name}
              score={fixture.home_score}
              isWinner={homeWon}
              isLoser={awayWon}
              qualified={homeWon}
            />
            <div className="h-px" style={{ background: 'var(--border-glass)' }} />
            <TeamRow
              name={fixture.away_team_name}
              score={fixture.away_score}
              isWinner={awayWon}
              isLoser={homeWon}
              qualified={awayWon}
            />
          </div>

          {/* Decider strip: penalties (loud) or after-extra-time (subtle) */}
          {pen ? <PenaltyStrip pen={pen} homeWon={homeWon} /> : et ? <ExtraTimeStrip /> : null}

          {/* Footer: venue + advancement / finished-ago */}
          <div className="flex items-center justify-between gap-2 mt-4 pt-3"
            style={{ borderTop: '1px solid var(--border-glass)' }}>
            {fixture.city ? (
              <span className="flex items-center gap-1.5 text-[11px] min-w-0"
                style={{ color: 'var(--text-muted)' }}>
                <MapPin size={11} className="shrink-0" />
                <span className="truncate">{cityWithCountry(fixture.city)}</span>
              </span>
            ) : <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {fixture.match_date ? shortDate(fixture.match_date, offsetMin) : ''}
            </span>}

            {decided && winnerName ? (
              <span className="flex items-center gap-1 text-[11px] font-semibold shrink-0 whitespace-nowrap"
                style={{ color: 'var(--accent-gold)' }}>
                {winnerName} advances
                <ChevronRight size={13} />
              </span>
            ) : (
              <span className="text-[11px] font-medium shrink-0" style={{ color: 'var(--text-muted)' }}>
                {ago ?? 'result pending'}
              </span>
            )}
          </div>

        </div>
      </div>
    </motion.div>
  );
}
