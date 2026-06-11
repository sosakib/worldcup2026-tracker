import { motion, AnimatePresence } from 'framer-motion';
import { Fixture } from '@shared/types';
import { LiveMatchData, LiveEvent } from '../../lib/liveMatch';

/**
 * Timeline + statistics panels for the live match detail view.
 * Lazy-loaded: only fetched when a match is actually inside its live window.
 */

const EVENT_ICON: Record<LiveEvent['type'], string> = {
  goal: '⚽',
  yellow_card: '🟨',
  red_card: '🟥',
  substitution: '🔄',
  kickoff: '⏱️',
  halftime: '⏸️',
  fulltime: '🏁',
};

function teamName(fixture: Fixture, team: LiveEvent['team']): string {
  if (team === 'home') return fixture.home_team_name;
  if (team === 'away') return fixture.away_team_name;
  return '';
}

export function LiveTimeline({ fixture, live }: { fixture: Fixture; live: LiveMatchData }) {
  return (
    <div className="glass-card p-5 sm:p-6 mb-6">
      <h3 className="text-base font-black mb-4 tracking-tight"
        style={{ color: 'var(--text-primary)' }}>
        Match Timeline
      </h3>
      <ol className="live-timeline flex flex-col gap-3" aria-live="polite">
        <AnimatePresence initial={false}>
          {live.events.map(ev => (
            <motion.li
              key={`${ev.minute}-${ev.type}-${ev.description}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="flex items-baseline gap-3"
            >
              <span className="font-mono font-bold text-xs tabular w-9 shrink-0 text-right"
                style={{ color: 'var(--accent-gold)' }}>
                {ev.type === 'fulltime' ? 'FT' : ev.type === 'halftime' ? 'HT' : `${ev.minute}'`}
              </span>
              <span className="text-sm shrink-0" aria-hidden="true">{EVENT_ICON[ev.type]}</span>
              <span className="text-sm min-w-0 break-words"
                style={{ color: 'var(--text-secondary)' }}>
                {ev.description}
                {ev.team !== 'none' && (
                  <span style={{ color: 'var(--text-muted)' }}> · {teamName(fixture, ev.team)}</span>
                )}
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}

function StatRow({ label, home, away, max }: { label: string; home: number; away: number; max?: number }) {
  const total = max ?? Math.max(home + away, 1);
  return (
    <div>
      <div className="flex items-center justify-between text-xs font-semibold tabular mb-1">
        <span style={{ color: 'var(--text-primary)' }}>{home}</span>
        <span className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
        <span style={{ color: 'var(--text-primary)' }}>{away}</span>
      </div>
      <div className="flex gap-1 h-1 rounded-full overflow-hidden" aria-hidden="true">
        <div className="rounded-full transition-[width] duration-500"
          style={{ width: `${(home / total) * 100}%`, background: 'var(--accent-gold)' }} />
        <div className="rounded-full flex-1 transition-[width] duration-500"
          style={{ background: 'var(--bg-glass-strong)' }} />
      </div>
    </div>
  );
}

export function LiveStats({ fixture, live }: { fixture: Fixture; live: LiveMatchData }) {
  const s = live.stats;
  return (
    <div className="glass-card p-5 sm:p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-bold truncate" style={{ color: 'var(--text-secondary)' }}>
          {fixture.home_team_name}
        </span>
        <h3 className="text-base font-black tracking-tight px-3 shrink-0"
          style={{ color: 'var(--text-primary)' }}>
          Stats
        </h3>
        <span className="text-xs font-bold truncate text-right" style={{ color: 'var(--text-secondary)' }}>
          {fixture.away_team_name}
        </span>
      </div>
      <div className="flex flex-col gap-4">
        <StatRow label="Possession %" home={s.possession.home} away={s.possession.away} max={100} />
        <StatRow label="Shots" home={s.shots.home} away={s.shots.away} />
        <StatRow label="On Target" home={s.shotsOnTarget.home} away={s.shotsOnTarget.away} />
        <StatRow label="Corners" home={s.corners.home} away={s.corners.away} />
      </div>
      {live.simulated && (
        <p className="text-[10px] mt-4 text-center" style={{ color: 'var(--text-muted)' }}>
          Live data simulated for demo until the official feed is available
        </p>
      )}
    </div>
  );
}
