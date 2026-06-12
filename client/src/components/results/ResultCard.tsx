import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, ArrowRight, Trophy } from 'lucide-react';
import { Fixture, GoalScorer } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { shortDate } from '../../utils/timeUtils';
import { cityWithCountry } from '../../lib/timezone';
import { STAGE_LABELS } from '../../utils/constants';

interface Props {
  fixture: Fixture;
  offsetMin: number;
  index?: number;
  /** Finished during this session (caught by polling) — gets a NEW chip */
  isNew?: boolean;
}

/** Minute-first scorer lines under each team; capped so cards stay scannable */
function ScorerList({ scorers, max = 3 }: { scorers?: GoalScorer[]; max?: number }) {
  if (!scorers || scorers.length === 0) return null;
  const shown = scorers.slice(0, max);
  const extra = scorers.length - shown.length;
  return (
    <ul className="mt-1.5 space-y-0.5 w-full px-1">
      {shown.map((s, i) => (
        <li key={i} className="text-[11px] leading-tight text-center truncate"
          style={{ color: 'var(--text-muted)' }}>
          {s.minute && (
            <span className="font-bold tabular" style={{ color: 'var(--accent-gold)' }}>
              {s.minute}&#8217;{' '}
            </span>
          )}
          {s.name}
        </li>
      ))}
      {extra > 0 && (
        <li className="text-[10px] text-center font-medium" style={{ color: 'var(--text-muted)' }}>
          +{extra} more
        </li>
      )}
    </ul>
  );
}

export default function ResultCard({ fixture, offsetMin, index = 0, isNew = false }: Props) {
  const hasResult = fixture.home_score != null && fixture.away_score != null;
  const homeWon = hasResult && fixture.home_score! > fixture.away_score!;
  const awayWon = hasResult && fixture.away_score! > fixture.home_score!;
  const isFinal = fixture.stage === 'final';
  const stageLabel = fixture.stage ? STAGE_LABELS[fixture.stage] : undefined;

  const homeIso = getIsoCode(fixture.home_team_name);
  const awayIso = getIsoCode(fixture.away_team_name);

  const scoreLabel = hasResult
    ? `${fixture.home_team_name} ${fixture.home_score}, ${fixture.away_team_name} ${fixture.away_score}, full time`
    : `${fixture.home_team_name} vs ${fixture.away_team_name}, full time, result pending`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04, duration: 0.3, ease: 'easeOut' }}
      className="h-full"
    >
      <div
        className="glass-card relative overflow-hidden group h-full flex flex-col"
        style={isFinal ? { borderColor: 'var(--border-gold)', boxShadow: 'var(--shadow-gold)' } : undefined}
      >
        {/* Separated flag backgrounds + center hairline (shared fixture-card look) */}
        {(homeIso || awayIso) && (
          <div className="fixture-card-bg">
            <div className="fixture-card-bg-left">
              {homeIso && (
                <img src={getFlagUrl(fixture.home_team_name, 'w160')} alt="" aria-hidden="true" loading="lazy" />
              )}
            </div>
            <div className="fixture-card-bg-right">
              {awayIso && (
                <img src={getFlagUrl(fixture.away_team_name, 'w160')} alt="" aria-hidden="true" loading="lazy" />
              )}
            </div>
          </div>
        )}
        <div className="fixture-card-center-line" />

        <div className="relative z-10 p-4 sm:p-5 lg:p-6 flex flex-col flex-1">

          {/* Top row: badges left, NEW + date + FT right */}
          <div className="flex items-center justify-between mb-4 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {fixture.group_name && (
                <span className="group-badge shrink-0">Group {fixture.group_name}</span>
              )}
              {stageLabel && (
                <span className={`${isFinal ? 'stage-badge-final' : 'stage-badge'} shrink-0`}>
                  {isFinal && <Trophy size={10} />}
                  {stageLabel}
                </span>
              )}
              {fixture.match_number && (
                <span className="match-number">#{fixture.match_number}</span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isNew && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-[9px] font-black tracking-[0.15em] uppercase rounded-full px-2 py-0.5"
                  style={{
                    color: 'var(--accent-gold)',
                    background: 'var(--accent-gold-soft)',
                    border: '1px solid var(--border-gold)',
                  }}
                >
                  New
                </motion.span>
              )}
              {fixture.match_date && (
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  {shortDate(fixture.match_date, offsetMin)}
                </span>
              )}
              <span className="text-[10px] font-bold tracking-widest uppercase rounded-full px-2.5 py-0.5"
                style={{ color: 'var(--text-muted)', border: '1px solid var(--border-glass)' }}>
                FT
              </span>
            </div>
          </div>

          {/* Teams + final score */}
          <div className="flex items-start gap-2 sm:gap-4 mb-4">

            {/* Home */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
              {homeIso ? (
                <img
                  src={getFlagUrl(fixture.home_team_name, 'w80')}
                  alt={fixture.home_team_name}
                  className="w-10 h-7 sm:w-12 sm:h-8 shrink-0 rounded-md object-cover
                    shadow-[0_2px_8px_rgba(0,0,0,0.3)] border border-white/10 bg-white/5"
                  loading="lazy"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              ) : (
                <div className="w-10 h-7 sm:w-12 sm:h-8 rounded-md shrink-0"
                  style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }} />
              )}
              <p className="w-full font-bold text-sm sm:text-base text-center leading-tight
                  break-words hyphens-auto"
                style={{ color: homeWon ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                {fixture.home_team_name}
              </p>
              <ScorerList scorers={fixture.home_scorers} />
            </div>

            {/* Score */}
            <div className="flex flex-col items-center gap-1 px-1 sm:px-2 shrink-0 sm:min-w-[96px] pt-1"
              role="text" aria-label={scoreLabel}>
              {hasResult ? (
                <div className="font-black text-4xl sm:text-5xl tabular tracking-tight text-gold">
                  {fixture.home_score}
                  <span className="mx-2 font-extralight" style={{ color: 'var(--text-muted)' }}>:</span>
                  {fixture.away_score}
                </div>
              ) : (
                <>
                  <div className="font-black text-4xl sm:text-5xl tabular tracking-tight"
                    style={{ color: 'var(--text-muted)' }}>
                    &ndash;:&ndash;
                  </div>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                    awaiting result
                  </span>
                </>
              )}
            </div>

            {/* Away */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
              {awayIso ? (
                <img
                  src={getFlagUrl(fixture.away_team_name, 'w80')}
                  alt={fixture.away_team_name}
                  className="w-10 h-7 sm:w-12 sm:h-8 shrink-0 rounded-md object-cover
                    shadow-[0_2px_8px_rgba(0,0,0,0.3)] border border-white/10 bg-white/5"
                  loading="lazy"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              ) : (
                <div className="w-10 h-7 sm:w-12 sm:h-8 rounded-md shrink-0"
                  style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }} />
              )}
              <p className="w-full font-bold text-sm sm:text-base text-center leading-tight
                  break-words hyphens-auto"
                style={{ color: awayWon ? 'var(--accent-gold)' : 'var(--text-primary)' }}>
                {fixture.away_team_name}
              </p>
              <ScorerList scorers={fixture.away_scorers} />
            </div>
          </div>

          {/* Footer pinned to the bottom so grid rows stay flush */}
          <div className="flex items-center justify-between mt-auto pt-4"
            style={{ borderTop: '1px solid var(--border-glass)' }}>
            {fixture.city ? (
              <span className="flex items-center gap-1.5 text-xs min-w-0 break-words"
                style={{ color: 'var(--text-muted)' }}>
                <MapPin size={11} className="shrink-0" />
                <span className="min-w-0">{cityWithCountry(fixture.city)}</span>
              </span>
            ) : <span />}

            <Link
              to={`/match/${fixture.id}`}
              className="flex items-center gap-1 text-xs font-semibold transition-colors group/link
                shrink-0 whitespace-nowrap pl-2 min-h-[44px] -my-3.5"
              style={{ color: 'var(--accent-gold)' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#f0e68c')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--accent-gold)')}
            >
              Match Details
              <ArrowRight size={12} className="transition-transform group-hover/link:translate-x-0.5" />
            </Link>
          </div>

        </div>
      </div>
    </motion.div>
  );
}
