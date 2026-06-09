import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin, Calendar, Clock } from 'lucide-react';
import axios from 'axios';
import { getFlagUrl } from '../utils/flagUtils';
import { useTimezone } from '../hooks/useTimezone';
import { formatMatchDateTime } from '../utils/timeUtils';
import CountdownTimer from '../components/fixtures/CountdownTimer';

function useMatch(id: string | undefined) {
  return useQuery({
    queryKey: ['match', id],
    queryFn: async () => {
      const { data } = await axios.get(`/api/match/${id}`);
      return data.data;
    },
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}

export default function MatchDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError } = useMatch(id);
  const { timezone } = useTimezone();

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 animate-pulse">
        <div className="h-8 w-24 bg-white/5 rounded-xl mb-8" />
        <div className="h-64 bg-white/5 rounded-glass-lg" />
      </div>
    );
  }

  if (isError || !data?.fixture) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-white text-xl font-bold mb-2">Match not found</p>
        <p className="text-[#6b6b7b] mb-6">This match doesn't exist or has been removed.</p>
        <Link to="/fixtures" className="text-[#d4af37] font-semibold hover:underline">
          ← Back to Fixtures
        </Link>
      </div>
    );
  }

  const { fixture } = data;
  const isFinished  = fixture.status === 'finished';
  const isPostponed = fixture.status === 'postponed';
  const isUpcoming  = !isFinished && !isPostponed;

  const homeFlag = getFlagUrl(fixture.home_team_name, 'w160');
  const awayFlag = getFlagUrl(fixture.away_team_name, 'w160');
  const kickoffStr = fixture.match_date
    ? formatMatchDateTime(fixture.match_date, timezone)
    : 'TBD';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 py-8"
    >
      {/* Back link */}
      <Link
        to="/fixtures"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#6b6b7b]
          hover:text-white transition-colors mb-8 group"
      >
        <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5" />
        All Fixtures
      </Link>

      {/* Hero scoreboard */}
      <div className="glass-panel p-8 sm:p-10 mb-6 relative overflow-hidden">

        {/* Background flags */}
        <div className="absolute inset-0 z-0 opacity-[0.07] pointer-events-none overflow-hidden">
          <img
            src={homeFlag} alt="" aria-hidden="true"
            className="absolute left-0 top-0 h-full w-1/2 object-cover object-right"
            style={{ filter: 'blur(6px)', maskImage: 'linear-gradient(to right, rgba(0,0,0,0.9), transparent)', WebkitMaskImage: 'linear-gradient(to right, rgba(0,0,0,0.9), transparent)' }}
          />
          <img
            src={awayFlag} alt="" aria-hidden="true"
            className="absolute right-0 top-0 h-full w-1/2 object-cover object-left"
            style={{ filter: 'blur(6px)', maskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent)', WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent)' }}
          />
        </div>

        <div className="relative z-10">
          {/* Badge row */}
          <div className="flex items-center justify-center gap-3 mb-8">
            {fixture.group_name && (
              <span className="group-badge">Group {fixture.group_name}</span>
            )}
            {fixture.stage && fixture.stage !== 'group' && (
              <span className="group-badge" style={{ background: 'rgba(0,240,255,0.1)', borderColor: 'rgba(0,240,255,0.25)', color: '#00f0ff' }}>
                {fixture.stage.replace(/_/g, ' ')}
              </span>
            )}
          </div>

          {/* Main match display */}
          <div className="flex items-center justify-between gap-6">

            {/* Home team */}
            <div className="flex-1 flex flex-col items-center gap-4">
              <img
                src={homeFlag}
                alt={fixture.home_team_name}
                className="w-20 h-14 rounded-lg object-cover border border-white/15
                  shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                onError={e => { (e.target as HTMLImageElement).style.opacity = '0.3'; }}
              />
              <p className="font-bold text-xl text-white text-center">{fixture.home_team_name}</p>
            </div>

            {/* Score / Time */}
            <div className="flex flex-col items-center gap-2 px-4 shrink-0 min-w-[120px]">
              {isFinished ? (
                <>
                  <div className="font-black text-6xl sm:text-7xl tabular tracking-tight text-gradient-gold">
                    {fixture.home_score ?? 0}
                    <span className="text-[#4a4a5a] mx-3 font-light text-5xl">:</span>
                    {fixture.away_score ?? 0}
                  </div>
                  <span className="text-xs font-bold text-[#6b6b7b] tracking-[0.2em] uppercase">
                    Full Time
                  </span>
                </>
              ) : isPostponed ? (
                <span className="text-lg font-bold text-[#ff2e63] bg-[rgba(255,46,99,0.12)]
                  border border-[rgba(255,46,99,0.25)] rounded-xl px-4 py-2">
                  Postponed
                </span>
              ) : (
                <>
                  <div className="font-black text-3xl sm:text-4xl tabular text-white">
                    {kickoffStr.split('•')[1]?.trim() || 'TBD'}
                  </div>
                  <div className="text-xs text-[#6b6b7b] font-medium text-center">
                    {kickoffStr.split('•')[0]?.trim()}
                  </div>
                  {isUpcoming && fixture.match_date && (
                    <CountdownTimer targetDate={fixture.match_date} />
                  )}
                </>
              )}
            </div>

            {/* Away team */}
            <div className="flex-1 flex flex-col items-center gap-4">
              <img
                src={awayFlag}
                alt={fixture.away_team_name}
                className="w-20 h-14 rounded-lg object-cover border border-white/15
                  shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
                onError={e => { (e.target as HTMLImageElement).style.opacity = '0.3'; }}
              />
              <p className="font-bold text-xl text-white text-center">{fixture.away_team_name}</p>
            </div>
          </div>

          {/* Meta info */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-8
            pt-6 border-t border-white/8">
            {fixture.venue && (
              <span className="flex items-center gap-1.5 text-sm text-[#6b6b7b]">
                <MapPin size={13} />
                {fixture.venue}
                {fixture.city ? `, ${fixture.city}` : ''}
              </span>
            )}
            {fixture.match_date && (
              <span className="flex items-center gap-1.5 text-sm text-[#6b6b7b]">
                <Calendar size={13} />
                {new Date(fixture.match_date).toLocaleDateString('en-US', {
                  timeZone: timezone,
                  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
                })}
              </span>
            )}
            {fixture.match_date && (
              <span className="flex items-center gap-1.5 text-sm text-[#6b6b7b]">
                <Clock size={13} />
                {new Date(fixture.match_date).toLocaleTimeString('en-US', {
                  timeZone: timezone,
                  hour: '2-digit', minute: '2-digit'
                })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats panels — visible when there's data */}
      {data.events && data.events.length > 0 && (
        <div className="glass-card p-6 mb-6">
          <h3 className="text-base font-black text-white mb-4 tracking-tight">Match Events</h3>
          <div className="space-y-2">
            {data.events.map((event: any, i: number) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-white/5 last:border-0">
                <span className="text-xs font-black text-[#d4af37] tabular w-8 shrink-0">
                  {event.minute}'
                </span>
                <span className="text-xs font-semibold text-[#a0a0b0] uppercase tracking-wider w-20 shrink-0">
                  {event.event_type}
                </span>
                <span className="text-sm font-medium text-white">{event.player_name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center pt-4">
        <Link to="/fixtures"
          className="flex items-center gap-2 text-sm font-semibold text-[#6b6b7b] hover:text-white transition-colors">
          <ArrowLeft size={14} />
          All Fixtures
        </Link>
        <Link to="/wallchart"
          className="text-sm font-semibold text-[#d4af37] hover:text-[#f0e68c] transition-colors">
          Wall Chart →
        </Link>
      </div>
    </motion.div>
  );
}
