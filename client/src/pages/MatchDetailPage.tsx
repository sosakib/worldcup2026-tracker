import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MapPin, Calendar, Clock, Trophy } from 'lucide-react';
import { getFlagUrl, getIsoCode } from '../utils/flagUtils';
import { useTimezone } from '../hooks/useTimezone';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatMatchDateTime, format24h, dayjs } from '../utils/timeUtils';
import { getStadiumOffset, formatOffsetLabel, cityWithCountry } from '../lib/timezone';
import { STAGE_LABELS } from '../utils/constants';
import { fetchMatch } from '../lib/staticApi';
import { useLiveMatch } from '../hooks/useLiveMatches';
import { hasMatchEnded } from '../lib/liveMatch';
import CountdownTimer from '../components/fixtures/CountdownTimer';
import LiveScoreCenter from '../components/live/LiveScoreCenter';

function useMatch(id: string | undefined) {
  return useQuery({
    queryKey: ['match', id],
    queryFn: async () => {
      const { data } = await fetchMatch(Number(id));
      return data;
    },
    enabled: !!id,
    staleTime: 30 * 60 * 1000,
  });
}

export default function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useMatch(id);
  const { offsetMin } = useTimezone();
  const live = useLiveMatch(data?.fixture);
  useDocumentTitle(data?.fixture
    ? `${data.fixture.home_team_name} vs ${data.fixture.away_team_name}`
    : undefined);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8" aria-hidden="true">
        {/* Back link */}
        <div className="skeleton-block h-4 w-24 rounded mb-8" />
        {/* Hero scoreboard */}
        <div className="glass-panel p-5 sm:p-10 mb-6">
          {/* Badge row */}
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="skeleton-block h-4 w-16 rounded-full" />
            <div className="skeleton-block h-4 w-20 rounded-full" />
          </div>
          {/* Teams + score */}
          <div className="flex items-center justify-between gap-3 sm:gap-6">
            <div className="flex-1 flex flex-col items-center gap-4">
              <div className="skeleton-block w-20 h-14 rounded-lg" />
              <div className="skeleton-block h-4 w-20 rounded" />
            </div>
            <div className="flex flex-col items-center gap-2 shrink-0 sm:min-w-[120px]">
              <div className="skeleton-block h-16 w-28 rounded-xl" />
              <div className="skeleton-block h-3 w-16 rounded" />
            </div>
            <div className="flex-1 flex flex-col items-center gap-4">
              <div className="skeleton-block w-20 h-14 rounded-lg" />
              <div className="skeleton-block h-4 w-20 rounded" />
            </div>
          </div>
          {/* Meta row */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-8 pt-6"
            style={{ borderTop: '1px solid var(--border-glass)' }}>
            <div className="skeleton-block h-3.5 w-32 rounded" />
            <div className="skeleton-block h-3.5 w-28 rounded" />
            <div className="skeleton-block h-3.5 w-24 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !data?.fixture) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Match not found</p>
        <p className="mb-6" style={{ color: 'var(--text-muted)' }}>This match doesn't exist or has been removed.</p>
        <Link to="/fixtures"
          className="inline-flex items-center gap-2 font-semibold hover:underline group"
          style={{ color: 'var(--accent-gold)' }}>
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
          Back to Fixtures
        </Link>
      </div>
    );
  }

  const { fixture } = data;
  const isFinished  = hasMatchEnded(fixture);
  const hasResult   = fixture.home_score != null && fixture.away_score != null;
  const isPostponed = fixture.status === 'postponed';
  const isUpcoming  = !isFinished && !isPostponed;
  const isFinal     = fixture.stage === 'final';
  const stageLabel  = fixture.stage ? STAGE_LABELS[fixture.stage] : undefined;

  // Knockout decider: extra time / penalties drive the FT label + shootout line.
  const pen        = fixture.pen_score ?? null;
  const et         = fixture.et_score ?? null;
  const penHomeWon = pen ? pen[0] > pen[1] : false;
  const ftLabel    = pen ? 'After Penalties' : et ? 'After Extra Time' : 'Full Time';
  const winnerName = fixture.winner_name
    ?? (hasResult
      ? (fixture.home_score! > fixture.away_score! ? fixture.home_team_name
        : fixture.away_score! > fixture.home_score! ? fixture.away_team_name : null)
      : null);

  const homeIso = getIsoCode(fixture.home_team_name);
  const awayIso = getIsoCode(fixture.away_team_name);
  const homeFlag = getFlagUrl(fixture.home_team_name, 'w160');
  const awayFlag = getFlagUrl(fixture.away_team_name, 'w160');
  const kickoffStr = fixture.match_date
    ? formatMatchDateTime(fixture.match_date, offsetMin)
    : 'TBD';
  const stadiumOffset = getStadiumOffset(fixture.city);
  const showStadiumTime = stadiumOffset !== null
    && stadiumOffset !== offsetMin
    && !!fixture.match_date;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 py-8"
    >
      {/* Back link */}
      <Link
        to="/fixtures"
        className="inline-flex items-center gap-2 text-sm font-semibold transition-colors mb-8 group"
        style={{ color: 'var(--text-muted)' }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
      >
        <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
        All Fixtures
      </Link>

      {/* Hero scoreboard */}
      <div className="glass-panel p-5 sm:p-10 mb-6 relative overflow-hidden"
        style={isFinal ? { borderColor: 'var(--border-gold)', boxShadow: 'var(--shadow-gold-lg)' } : undefined}>

        {/* Background flags */}
        {(homeIso || awayIso) && (
          <div className="absolute inset-0 z-0 opacity-[0.07] pointer-events-none overflow-hidden">
            {homeIso && (
              <img
                src={homeFlag} alt="" aria-hidden="true"
                className="absolute left-0 top-0 h-full w-1/2 object-cover object-right"
                style={{ filter: 'blur(6px)', maskImage: 'linear-gradient(to right, rgba(0,0,0,0.9), transparent)', WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,0.9), transparent)' }}
              />
            )}
            {awayIso && (
              <img
                src={awayFlag} alt="" aria-hidden="true"
                className="absolute right-0 top-0 h-full w-1/2 object-cover object-left"
                style={{ filter: 'blur(6px)', maskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent)', WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent)' }}
              />
            )}
          </div>
        )}

        <div className="relative z-10">
          {/* Badge row */}
          <div className="flex items-center justify-center gap-3 mb-8">
            {fixture.group_name && (
              <span className="group-badge">Group {fixture.group_name}</span>
            )}
            {stageLabel && (
              <span className={isFinal ? 'stage-badge-final' : 'stage-badge'}>
                {isFinal && <Trophy size={10} />}
                {stageLabel}
              </span>
            )}
            {fixture.match_number && (
              <span className="match-number">Match #{fixture.match_number}</span>
            )}
          </div>

          {/* Main match display.
              min-w-0 + wrapping mirrors the fixture-card fix: long names
              (Bosnia and Herzegovina) wrap instead of clipping on phones. */}
          <div className="flex items-center justify-between gap-3 sm:gap-6">

            {/* Home team */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-3 sm:gap-4">
              {homeIso ? (
                <img
                  src={homeFlag}
                  alt={fixture.home_team_name}
                  className="w-20 h-14 rounded-lg object-cover img-outline
                    shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                  onError={e => { (e.target as HTMLImageElement).style.opacity = '0.3'; }}
                />
              ) : (
                <div className="w-20 h-14 rounded-lg flex items-center justify-center"
                  style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }}>
                  <Trophy size={20} style={{ color: 'var(--text-muted)' }} />
                </div>
              )}
              <p className="w-full font-bold text-sm sm:text-xl text-center leading-tight
                  break-words hyphens-auto"
                style={{ color: 'var(--text-primary)' }}>
                {fixture.home_team_name}
              </p>
              {isFinished && fixture.home_scorers && fixture.home_scorers.length > 0 && (
                <ul className="space-y-0.5 -mt-1">
                  {fixture.home_scorers.map((s, i) => (
                    <li key={i} className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                      {s.minute && (
                        <span className="font-bold tabular" style={{ color: 'var(--accent-gold)' }}>
                          {s.minute}&#8217;{' '}
                        </span>
                      )}
                      {s.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Score / Time */}
            <div className="flex flex-col items-center gap-2 px-2 sm:px-4 shrink-0 sm:min-w-[120px]">
              {live ? (
                <LiveScoreCenter fixture={fixture} live={live} />
              ) : isFinished ? (
                <>
                  {hasResult ? (
                    <div className="font-black text-6xl sm:text-7xl tabular tracking-tight text-gold">
                      {fixture.home_score}
                      <span className="mx-3 font-light" style={{ color: 'var(--text-muted)' }}>:</span>
                      {fixture.away_score}
                    </div>
                  ) : (
                    <div className="font-black text-6xl sm:text-7xl tabular tracking-tight"
                      style={{ color: 'var(--text-muted)' }}>
                      &ndash;:&ndash;
                    </div>
                  )}
                  <span className="text-xs font-bold tracking-[0.2em] uppercase"
                    style={{ color: 'var(--text-muted)' }}>
                    {ftLabel}
                  </span>
                  {pen && (
                    <div className="flex items-center gap-2 mt-1 rounded-full px-3 py-1"
                      style={{ background: 'var(--accent-gold-soft)', border: '1px solid var(--border-gold)' }}>
                      <span className="text-[10px] font-black tracking-[0.16em] uppercase"
                        style={{ color: 'var(--accent-gold)' }}>
                        Pens
                      </span>
                      <span className="font-black text-sm tabular">
                        <span style={{ color: penHomeWon ? 'var(--accent-gold)' : 'var(--text-muted)' }}>{pen[0]}</span>
                        <span className="mx-1 font-light" style={{ color: 'var(--text-muted)' }}>–</span>
                        <span style={{ color: !penHomeWon ? 'var(--accent-gold)' : 'var(--text-muted)' }}>{pen[1]}</span>
                      </span>
                    </div>
                  )}
                  {winnerName && fixture.stage !== 'group' && (
                    <span className="text-[11px] font-semibold mt-1" style={{ color: 'var(--accent-gold)' }}>
                      {winnerName} advance
                    </span>
                  )}
                </>
              ) : isPostponed ? (
                <span className="text-lg font-bold rounded-xl px-4 py-2"
                  style={{ color: 'var(--accent-rose)', background: 'var(--accent-rose-soft)',
                    border: '1px solid var(--accent-rose-soft)' }}>
                  Postponed
                </span>
              ) : (
                <>
                  <div className="font-black text-3xl sm:text-4xl tabular"
                    style={{ color: 'var(--text-primary)' }}>
                    {kickoffStr.split('•')[1]?.trim() || 'TBD'}
                  </div>
                  <div className="text-xs font-medium text-center" style={{ color: 'var(--text-muted)' }}>
                    {kickoffStr.split('•')[0]?.trim()}
                  </div>
                  {isUpcoming && fixture.match_date && (
                    <CountdownTimer targetDate={fixture.match_date} />
                  )}
                </>
              )}
            </div>

            {/* Away team */}
            <div className="flex-1 min-w-0 flex flex-col items-center gap-3 sm:gap-4">
              {awayIso ? (
                <img
                  src={awayFlag}
                  alt={fixture.away_team_name}
                  className="w-20 h-14 rounded-lg object-cover img-outline
                    shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                  onError={e => { (e.target as HTMLImageElement).style.opacity = '0.3'; }}
                />
              ) : (
                <div className="w-20 h-14 rounded-lg flex items-center justify-center"
                  style={{ background: 'var(--bg-glass-strong)', border: '1px dashed var(--border-glass-hover)' }}>
                  <Trophy size={20} style={{ color: 'var(--text-muted)' }} />
                </div>
              )}
              <p className="w-full font-bold text-sm sm:text-xl text-center leading-tight
                  break-words hyphens-auto"
                style={{ color: 'var(--text-primary)' }}>
                {fixture.away_team_name}
              </p>
              {isFinished && fixture.away_scorers && fixture.away_scorers.length > 0 && (
                <ul className="space-y-0.5 -mt-1">
                  {fixture.away_scorers.map((s, i) => (
                    <li key={i} className="text-xs text-center" style={{ color: 'var(--text-muted)' }}>
                      {s.minute && (
                        <span className="font-bold tabular" style={{ color: 'var(--accent-gold)' }}>
                          {s.minute}&#8217;{' '}
                        </span>
                      )}
                      {s.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Meta info */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-8 pt-6"
            style={{ borderTop: '1px solid var(--border-glass)' }}>
            {fixture.venue && (
              <span className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                <MapPin size={13} />
                {fixture.venue}
                {fixture.city ? `, ${cityWithCountry(fixture.city)}` : ''}
              </span>
            )}
            {fixture.match_date && (
              <span className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                <Calendar size={13} />
                {dayjs.utc(fixture.match_date).utcOffset(offsetMin).format('ddd, MMM D, YYYY')}
              </span>
            )}
            {fixture.match_date && (
              <span className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--text-muted)' }}>
                <Clock size={13} />
                {format24h(fixture.match_date, offsetMin)} ({formatOffsetLabel(offsetMin)})
              </span>
            )}
            {showStadiumTime && (
              <span className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--accent-gold)' }}
                aria-label={`Stadium local time ${format24h(fixture.match_date, stadiumOffset!)}`}>
                <MapPin size={13} />
                Local: {format24h(fixture.match_date, stadiumOffset!)} ({formatOffsetLabel(stadiumOffset!)})
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats panels — visible when there's data */}
      {data.events && data.events.length > 0 && (
        <div className="glass-card p-6 mb-6">
          <h3 className="text-base font-black mb-4 tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Match Events
          </h3>
          <div className="space-y-2">
            {data.events.map((event: any, i: number) => (
              <div key={i} className="flex items-center gap-3 py-2 last:border-0"
                style={{ borderBottom: '1px solid var(--border-glass)' }}>
                <span className="text-xs font-black tabular w-8 shrink-0" style={{ color: 'var(--accent-gold)' }}>
                  {event.minute}'
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider w-20 shrink-0"
                  style={{ color: 'var(--text-secondary)' }}>
                  {event.event_type}
                </span>
                <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  {event.player_name}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center pt-4">
        <Link to="/fixtures"
          className="flex items-center gap-2 text-sm font-semibold transition-colors"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}>
          <ArrowLeft size={14} />
          All Fixtures
        </Link>
        <Link to="/wallchart"
          className="inline-flex items-center gap-2 text-sm font-semibold transition-colors group"
          style={{ color: 'var(--accent-gold)' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#f0e68c')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--accent-gold)')}>
          Wall Chart
          <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </motion.div>
  );
}
