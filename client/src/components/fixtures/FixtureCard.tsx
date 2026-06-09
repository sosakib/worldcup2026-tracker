import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, ArrowRight } from 'lucide-react';
import { Fixture } from '@shared/types';
import { getFlagUrl } from '../../utils/flagUtils';
import { formatMatchDateTime } from '../../utils/timeUtils';
import CountdownTimer from './CountdownTimer';

interface Props {
  fixture: Fixture;
  timezone: string;
  index?: number;
}

export default function FixtureCard({ fixture, timezone, index = 0 }: Props) {
  const isFinished  = fixture.status === 'finished';
  const isPostponed = fixture.status === 'postponed';
  const isUpcoming  = !isFinished && !isPostponed;

  const homeFlag = getFlagUrl(fixture.home_team_name, 'w80');
  const awayFlag = getFlagUrl(fixture.away_team_name, 'w80');

  const timeStr = fixture.match_date
    ? formatMatchDateTime(fixture.match_date, timezone).split('•')[1]?.trim() || ''
    : 'TBD';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3, ease: 'easeOut' }}
      whileHover={{ y: -3, transition: { type: 'spring', stiffness: 320, damping: 22 } }}
      whileTap={{ scale: 0.985 }}
    >
      <div className="glass-card relative overflow-hidden group">

        {/* Separated flag backgrounds — hidden on mobile for readability */}
        <div className="fixture-card-bg hidden sm:flex">
          <div className="fixture-card-bg-left">
            <img src={homeFlag} alt="" aria-hidden="true" loading="lazy" />
          </div>
          <div className="fixture-card-bg-right">
            <img src={awayFlag} alt="" aria-hidden="true" loading="lazy" />
          </div>
        </div>
        {/* Subtle center divider line */}
        <div className="fixture-card-center-line hidden sm:block" />

        <div className="relative z-10 p-5">

          {/* Top row: group badge + kickoff time */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {fixture.group_name && (
                <span className="group-badge">Group {fixture.group_name}</span>
              )}
              {fixture.stage && fixture.stage !== 'group' && (
                <span className="text-[10px] font-medium uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}>
                  {fixture.stage.replace(/_/g, ' ')}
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
              <img
                src={homeFlag}
                alt={fixture.home_team_name}
                className="w-12 h-8 rounded-md object-cover shadow-[0_4px_12px_rgba(0,0,0,0.4)]
                  border border-white/10 bg-white/5"
                loading="lazy"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
              <p className="font-bold text-base text-center leading-tight"
                style={{ color: 'var(--text-primary)' }}>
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
              <img
                src={awayFlag}
                alt={fixture.away_team_name}
                className="w-12 h-8 rounded-md object-cover shadow-[0_4px_12px_rgba(0,0,0,0.4)]
                  border border-white/10 bg-white/5"
                loading="lazy"
                onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
              <p className="font-bold text-base text-center leading-tight"
                style={{ color: 'var(--text-primary)' }}>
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
