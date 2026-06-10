import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, ArrowRight, HelpCircle, Trophy } from 'lucide-react';
import { Fixture } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { formatMatchDateTime } from '../../utils/timeUtils';
import { STAGE_LABELS } from '../../utils/constants';
import CountdownTimer from './CountdownTimer';

interface Props {
  fixture: Fixture;
  timezone: string;
  index?: number;
}

/** Flag image, or a dashed "?" placeholder for TBD / unresolved knockout slots */
function TeamFlag({ name }: { name: string }) {
  const iso = getIsoCode(name);
  if (!iso) {
    return (
      <div className="w-12 h-8 rounded-md flex items-center justify-center shrink-0"
        style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }}>
        <HelpCircle size={14} style={{ color: 'var(--text-muted)' }} />
      </div>
    );
  }
  return (
    <img
      src={getFlagUrl(name, 'w80')}
      alt={name}
      className="w-12 h-8 rounded-md object-cover shadow-[0_4px_12px_rgba(0,0,0,0.4)]
        border border-white/10 bg-white/5"
      loading="lazy"
      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
    />
  );
}

export default function FixtureCard({ fixture, timezone, index = 0 }: Props) {
  const isFinished  = fixture.status === 'finished';
  const isPostponed = fixture.status === 'postponed';
  const isUpcoming  = !isFinished && !isPostponed;
  const isFinal     = fixture.stage === 'final';
  const stageLabel  = fixture.stage ? STAGE_LABELS[fixture.stage] : undefined;

  const homeIso = getIsoCode(fixture.home_team_name);
  const awayIso = getIsoCode(fixture.away_team_name);

  const timeStr = fixture.match_date
    ? formatMatchDateTime(fixture.match_date, timezone).split('•')[1]?.trim() || ''
    : 'TBD';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04, duration: 0.3, ease: 'easeOut' }}
      whileHover={{ y: -3, transition: { type: 'spring', stiffness: 320, damping: 22 } }}
      whileTap={{ scale: 0.985 }}
    >
      <div
        className="glass-card relative overflow-hidden group"
        style={isFinal ? { borderColor: 'var(--border-gold)', boxShadow: 'var(--shadow-gold)' } : undefined}
      >

        {/* Separated flag backgrounds — hidden on mobile for readability */}
        {(homeIso || awayIso) && (
          <div className="fixture-card-bg hidden sm:flex">
            <div className="fixture-card-bg-left">
              {homeIso && (
                <img src={getFlagUrl(fixture.home_team_name, 'w80')} alt="" aria-hidden="true" loading="lazy" />
              )}
            </div>
            <div className="fixture-card-bg-right">
              {awayIso && (
                <img src={getFlagUrl(fixture.away_team_name, 'w80')} alt="" aria-hidden="true" loading="lazy" />
              )}
            </div>
          </div>
        )}
        {/* Subtle center divider line */}
        <div className="fixture-card-center-line hidden sm:block" />

        <div className="relative z-10 p-5">

          {/* Top row: stage/group badge + kickoff time */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {fixture.group_name && (
                <span className="group-badge">Group {fixture.group_name}</span>
              )}
              {stageLabel && (
                <span className={isFinal ? 'stage-badge-final' : 'stage-badge'}>
                  {isFinal && <Trophy size={10} />}
                  {stageLabel}
                </span>
              )}
            </div>

            {isPostponed ? (
              <span className="text-xs font-semibold rounded-full px-3 py-0.5"
                style={{ color: 'var(--accent-rose)', background: 'var(--accent-rose-soft)',
                  border: '1px solid var(--accent-rose-soft)' }}>
                Postponed
              </span>
            ) : (
              <span className="text-xs font-medium tabular"
                style={{ color: 'var(--text-muted)' }}>
                {timeStr}
              </span>
            )}
          </div>

          {/* Teams + Score/Time */}
          <div className="flex items-center gap-4">

            {/* Home team */}
            <div className="flex-1 flex flex-col items-center gap-2">
              <TeamFlag name={fixture.home_team_name} />
              <p className="font-bold text-base text-center leading-tight"
                style={{ color: homeIso ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {fixture.home_team_name}
              </p>
            </div>

            {/* Center: score or time */}
            <div className="flex flex-col items-center gap-1 px-2 shrink-0 min-w-[80px]">
              {isFinished ? (
                <>
                  <div className="font-black text-4xl tabular tracking-tight text-gradient-gold">
                    {fixture.home_score ?? 0}
                    <span className="mx-2 font-light" style={{ color: 'var(--text-muted)' }}>:</span>
                    {fixture.away_score ?? 0}
                  </div>
                  <span className="text-[10px] font-semibold tracking-widest uppercase"
                    style={{ color: 'var(--text-muted)' }}>
                    FT
                  </span>
                </>
              ) : (
                <>
                  <div className="font-black text-2xl tabular tracking-tight"
                    style={{ color: 'var(--text-primary)' }}>
                    {timeStr || 'TBD'}
                  </div>
                  {isUpcoming && fixture.match_date && (
                    <CountdownTimer targetDate={fixture.match_date} compact />
                  )}
                </>
              )}
            </div>

            {/* Away team */}
            <div className="flex-1 flex flex-col items-center gap-2">
              <TeamFlag name={fixture.away_team_name} />
              <p className="font-bold text-base text-center leading-tight"
                style={{ color: awayIso ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {fixture.away_team_name}
              </p>
            </div>
          </div>

          {/* Bottom: venue + match details */}
          <div className="flex items-center justify-between mt-4 pt-4"
            style={{ borderTop: '1px solid var(--border-glass)' }}>
            {fixture.city ? (
              <span className="flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--text-muted)' }}>
                <MapPin size={11} />
                {fixture.city}
              </span>
            ) : <span />}

            <Link
              to={`/match/${fixture.id}`}
              className="flex items-center gap-1 text-xs font-semibold transition-colors group/link"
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
