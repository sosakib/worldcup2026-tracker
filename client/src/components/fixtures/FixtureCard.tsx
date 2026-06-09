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
  const hasScore    = isFinished;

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

        {/* Home flag background (left-to-right fade) */}
        <div className="flag-bg hidden sm:block">
          <img src={homeFlag} alt="" aria-hidden="true" />
        </div>

        {/* Away flag background (right-to-left fade) */}
        <div className="flag-bg flag-bg-right hidden sm:block opacity-[0.06]">
          <img src={awayFlag} alt="" aria-hidden="true" />
        </div>

        <div className="relative z-10 p-5">

          {/* Top row: group badge + time */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {fixture.group_name && (
                <span className="group-badge">Group {fixture.group_name}</span>
              )}
              {fixture.stage && fixture.stage !== 'group' && (
                <span className="text-[10px] text-[#6b6b7b] font-medium uppercase tracking-wider">
                  {fixture.stage.replace(/_/g, ' ')}
                </span>
              )}
            </div>

            {isPostponed ? (
              <span className="text-xs font-semibold text-[#ff2e63] bg-[rgba(255,46,99,0.12)]
                border border-[rgba(255,46,99,0.25)] rounded-full px-3 py-0.5">
                Postponed
              </span>
            ) : (
              <span className="text-xs text-[#6b6b7b] font-medium tabular">
                {timeStr}
              </span>
            )}
          </div>

          {/* Teams + Score/Time */}
          <div className="flex items-center gap-4">

            {/* Home team */}
            <div className="flex-1 flex flex-col items-center gap-2">
              <div className="relative">
                <img
                  src={homeFlag}
                  alt={fixture.home_team_name}
                  className="w-12 h-8 rounded-md object-cover shadow-[0_4px_12px_rgba(0,0,0,0.5)]
                    border border-white/10 bg-white/5"
                  loading="lazy"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
              <div className="text-center">
                <p className="font-bold text-base text-white leading-tight">
                  {fixture.home_team_name}
                </p>
              </div>
            </div>

            {/* Center: score or time */}
            <div className="flex flex-col items-center gap-1 px-2 shrink-0 min-w-[80px]">
              {hasScore ? (
                <div className="font-black text-4xl tabular text-white tracking-tight">
                  <span>{fixture.home_score ?? 0}</span>
                  <span className="text-[#4a4a5a] mx-2 font-light">:</span>
                  <span>{fixture.away_score ?? 0}</span>
                </div>
              ) : (
                <>
                  <div className="font-black text-2xl tabular text-white tracking-tight">
                    {timeStr || 'TBD'}
                  </div>
                  {isUpcoming && fixture.match_date && (
                    <CountdownTimer targetDate={fixture.match_date} compact />
                  )}
                </>
              )}
              {isFinished && (
                <span className="text-[10px] font-semibold text-[#6b6b7b] tracking-widest uppercase">
                  FT
                </span>
              )}
            </div>

            {/* Away team */}
            <div className="flex-1 flex flex-col items-center gap-2">
              <div className="relative">
                <img
                  src={awayFlag}
                  alt={fixture.away_team_name}
                  className="w-12 h-8 rounded-md object-cover shadow-[0_4px_12px_rgba(0,0,0,0.5)]
                    border border-white/10 bg-white/5"
                  loading="lazy"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              </div>
              <div className="text-center">
                <p className="font-bold text-base text-white leading-tight">
                  {fixture.away_team_name}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom: venue + match details link */}
          <div className="flex items-center justify-between mt-4 pt-4
            border-t border-white/5">
            {fixture.city ? (
              <span className="flex items-center gap-1.5 text-xs text-[#6b6b7b]">
                <MapPin size={11} />
                {fixture.city}
              </span>
            ) : <span />}

            <Link
              to={`/match/${fixture.id}`}
              className="flex items-center gap-1 text-xs font-semibold text-[#d4af37]
                hover:text-[#f0e68c] transition-colors group/link"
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
