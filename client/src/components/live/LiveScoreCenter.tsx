import { motion } from 'framer-motion';
import { Fixture } from '@shared/types';
import { LiveMatchData } from '../../lib/liveMatch';
import LiveBadge from '../fixtures/LiveBadge';

/**
 * Center block of the match-detail hero while a match is live (or just
 * finished): LIVE badge + clock, big score with goal pop, scorer list.
 */
export default function LiveScoreCenter({ fixture, live }: { fixture: Fixture; live: LiveMatchData }) {
  const finished = live.phase === 'finished';

  return (
    <div className="flex flex-col items-center gap-2 min-w-0">
      {finished ? (
        <span className="text-[10px] font-bold tracking-[0.2em] uppercase"
          style={{ color: 'var(--text-muted)' }}>
          Full Time
        </span>
      ) : (
        <LiveBadge clock={live.clock} />
      )}

      <motion.div
        key={`${live.homeScore}-${live.awayScore}`}
        initial={{ scale: 1.2 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 22 }}
        className="font-black text-5xl sm:text-7xl tabular tracking-tight"
        style={{ color: finished ? 'var(--accent-gold)' : 'var(--text-primary)' }}
        aria-live="polite"
        aria-label={`${fixture.home_team_name} ${live.homeScore}, ${fixture.away_team_name} ${live.awayScore}${finished ? ', full time' : `, ${live.elapsed} minutes played`}`}
      >
        {live.homeScore}
        <span className="mx-2 sm:mx-3 font-light text-4xl sm:text-5xl"
          style={{ color: 'var(--text-muted)' }}>
          :
        </span>
        {live.awayScore}
      </motion.div>

      {/* Scorers */}
      {live.scorers.length > 0 && (
        <ul className="flex flex-col items-center gap-0.5 mt-1">
          {live.scorers.map((s, i) => (
            <li key={`${s.minute}-${i}`}
              className="text-[11px] font-medium tabular"
              style={{ color: 'var(--text-secondary)' }}>
              ⚽ {s.minute}&prime; {s.player}
              <span style={{ color: 'var(--text-muted)' }}>
                {' '}({s.team === 'home' ? fixture.home_team_name : fixture.away_team_name})
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
