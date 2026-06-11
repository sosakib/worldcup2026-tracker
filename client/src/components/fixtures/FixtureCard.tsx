import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MapPin, ArrowRight, HelpCircle, Trophy, Landmark } from 'lucide-react';
import { Fixture } from '@shared/types';
import { getFlagUrl, getIsoCode } from '../../utils/flagUtils';
import { format24h, format12h } from '../../utils/timeUtils';
import { getStadiumOffset, formatOffsetLabel, cityWithCountry } from '../../lib/timezone';
import { LiveMatchData, isInPlay } from '../../lib/liveMatch';
import { STAGE_LABELS } from '../../utils/constants';
import CountdownTimer from './CountdownTimer';
import LiveBadge from './LiveBadge';

interface Props {
  fixture: Fixture;
  offsetMin: number;
  index?: number;
  /** Live/simulated state for this fixture, when inside its live window */
  live?: LiveMatchData | null;
}

/** Flag image, or a dashed "?" placeholder for TBD / unresolved knockout slots */
function TeamFlag({ name }: { name: string }) {
  const iso = getIsoCode(name);
  if (!iso) {
    return (
      <div className="w-10 h-7 sm:w-12 sm:h-8 rounded-md flex items-center justify-center shrink-0"
        style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }}>
        <HelpCircle size={14} style={{ color: 'var(--text-muted)' }} />
      </div>
    );
  }
  return (
    <img
      src={getFlagUrl(name, 'w80')}
      alt={name}
      className="w-10 h-7 sm:w-12 sm:h-8 shrink-0 rounded-md object-cover
        shadow-[0_2px_8px_rgba(0,0,0,0.3)] border border-white/10 bg-white/5"
      loading="lazy"
      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
    />
  );
}

export default function FixtureCard({ fixture, offsetMin, index = 0, live }: Props) {
  const inPlay      = isInPlay(live);
  const simFinished = !!live && live.phase === 'finished';
  const isFinished  = fixture.status === 'finished' || simFinished;
  const isPostponed = fixture.status === 'postponed';
  const isUpcoming  = !isFinished && !isPostponed && !inPlay;
  const isFinal     = fixture.stage === 'final';
  const stageLabel  = fixture.stage ? STAGE_LABELS[fixture.stage] : undefined;

  const homeScore = live ? live.homeScore : fixture.home_score ?? 0;
  const awayScore = live ? live.awayScore : fixture.away_score ?? 0;

  const homeIso = getIsoCode(fixture.home_team_name);
  const awayIso = getIsoCode(fixture.away_team_name);

  const time24 = fixture.match_date ? format24h(fixture.match_date, offsetMin) : '';
  const time12 = fixture.match_date ? format12h(fixture.match_date, offsetMin) : null;

  // Game local time at the stadium — hidden when it matches the user's zone
  const stadiumOffset = getStadiumOffset(fixture.city);
  const showStadiumTime = stadiumOffset !== null
    && stadiumOffset !== offsetMin
    && !!fixture.match_date;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04, duration: 0.3, ease: 'easeOut' }}
    >
      <div
        className={`glass-card relative overflow-hidden group min-h-[160px] sm:min-h-[180px]
          ${inPlay ? 'glass-card-live' : ''}`}
        style={isFinal && !inPlay ? { borderColor: 'var(--border-gold)', boxShadow: 'var(--shadow-gold)' } : undefined}
      >

        {/* Separated flag backgrounds — visible on all breakpoints */}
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
        {/* Subtle center divider line */}
        <div className="fixture-card-center-line" />

        <div className="relative z-10 p-4 sm:p-5 lg:p-6">

          {/* Top row: stage/group badge + match number + 24h kickoff */}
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

            {inPlay ? (
              <LiveBadge clock={live!.clock} />
            ) : isPostponed ? (
              <span className="text-xs font-semibold rounded-full px-3 py-0.5 shrink-0"
                style={{ color: 'var(--accent-rose)', background: 'var(--accent-rose-soft)',
                  border: '1px solid var(--accent-rose-soft)' }}>
                Postponed
              </span>
            ) : (
              <span className="text-xs font-medium tabular shrink-0"
                style={{ color: 'var(--text-muted)' }}>
                {time24 || 'TBD'}
              </span>
            )}
          </div>

          {/* Teams + Score/Time.
              min-w-0 on the side columns lets long single-word names
              (Switzerland, Herzegovina) wrap instead of forcing min-content
              width and clipping at the card edge on narrow screens. */}
          <div className="flex items-center gap-2 sm:gap-4">

            {/* Home team */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
              <TeamFlag name={fixture.home_team_name} />
              <p className="w-full font-bold text-sm sm:text-base lg:text-lg text-center leading-tight
                  break-words hyphens-auto"
                style={{ color: homeIso ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {fixture.home_team_name}
              </p>
            </div>

            {/* Center: live score, final score, or 12h kickoff time */}
            <div className="flex flex-col items-center gap-1 px-1 sm:px-2 shrink-0 sm:min-w-[88px]">
              {inPlay ? (
                <>
                  {/* key on the score so a goal re-mounts the node with a pop */}
                  <motion.div
                    key={`${homeScore}-${awayScore}`}
                    initial={{ scale: 1.25 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                    className="font-black text-4xl tabular tracking-tight"
                    style={{ color: 'var(--text-primary)' }}
                    aria-live="polite"
                    aria-label={`${fixture.home_team_name} ${homeScore}, ${fixture.away_team_name} ${awayScore}, ${live!.clock}`}
                  >
                    {homeScore}
                    <span className="mx-2 font-light" style={{ color: 'var(--text-muted)' }}>:</span>
                    {awayScore}
                  </motion.div>
                  <span className="text-[10px] font-bold tracking-widest uppercase tabular"
                    style={{ color: 'var(--live-red)' }}>
                    {live!.phase === 'halftime' ? 'Half-time' : live!.clock}
                  </span>
                </>
              ) : isFinished ? (
                <>
                  <div className="font-black text-4xl tabular tracking-tight text-gold">
                    {homeScore}
                    <span className="mx-2 font-light" style={{ color: 'var(--text-muted)' }}>:</span>
                    {awayScore}
                  </div>
                  <span className="text-[10px] font-semibold tracking-widest uppercase"
                    style={{ color: 'var(--text-muted)' }}>
                    FT
                  </span>
                </>
              ) : (
                <>
                  <div className="font-black text-2xl lg:text-3xl tabular tracking-tight"
                    style={{ color: 'var(--text-primary)' }}>
                    {time12 ? (
                      <>
                        {time12.time}
                        <span className="text-sm font-semibold ml-1" style={{ opacity: 0.8 }}>
                          {time12.meridiem}
                        </span>
                      </>
                    ) : 'TBD'}
                  </div>
                  {isUpcoming && fixture.match_date && (
                    <CountdownTimer targetDate={fixture.match_date} compact />
                  )}
                  {showStadiumTime && (
                    <span className="flex items-center justify-center gap-1 text-[10px] font-medium
                        text-center leading-tight"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label={`Stadium local time ${format24h(fixture.match_date, stadiumOffset!)} ${formatOffsetLabel(stadiumOffset!)}`}>
                      <Landmark size={9} className="shrink-0" />
                      <span>Local {format24h(fixture.match_date, stadiumOffset!)} ({formatOffsetLabel(stadiumOffset!)})</span>
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Away team */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
              <TeamFlag name={fixture.away_team_name} />
              <p className="w-full font-bold text-sm sm:text-base lg:text-lg text-center leading-tight
                  break-words hyphens-auto"
                style={{ color: awayIso ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {fixture.away_team_name}
              </p>
            </div>
          </div>

          {/* Bottom: venue + match details */}
          <div className="flex items-center justify-between mt-4 pt-4"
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
