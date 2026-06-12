import { Fixture } from '@shared/types';
import { LiveMatchData } from '../../lib/liveMatch';
import LiveBadge from '../fixtures/LiveBadge';

/**
 * Center block of the match-detail hero while a match is live: LIVE badge +
 * clock. No score is shown until the real result is synced.
 */
export default function LiveScoreCenter({ fixture, live }: { fixture: Fixture; live: LiveMatchData }) {
  return (
    <div className="flex flex-col items-center gap-2 min-w-0">
      <LiveBadge clock={live.clock} />

      <div className="font-black text-5xl sm:text-7xl tabular tracking-tight"
        style={{ color: 'var(--text-muted)' }}
        aria-label={`${fixture.home_team_name} vs ${fixture.away_team_name}, ${live.elapsed} minutes played`}>
        &ndash;:&ndash;
      </div>
    </div>
  );
}
