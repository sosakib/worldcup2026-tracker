import { motion } from 'framer-motion';
import { CalendarSearch } from 'lucide-react';
import { Fixture } from '@shared/types';
import { localDateKey, localDateLabel } from '../../utils/timeUtils';
import { LiveMatchData } from '../../lib/liveMatch';
import FixtureCard from './FixtureCard';

interface Props {
  fixtures: Fixture[];
  offsetMin: number;
  liveMap?: Map<number, LiveMatchData>;
}

interface DateGroup {
  dateKey: string;
  label: string;
  fixtures: Fixture[];
}

/** Group fixtures by their calendar date in the active UTC offset */
function groupByDate(fixtures: Fixture[], offsetMin: number): DateGroup[] {
  const map = new Map<string, Fixture[]>();

  for (const f of fixtures) {
    if (!f.match_date) continue;
    const key = localDateKey(f.match_date, offsetMin);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }

  return Array.from(map.entries()).map(([dateKey, fixtures]) => ({
    dateKey,
    label: localDateLabel(fixtures[0].match_date, offsetMin),
    fixtures,
  }));
}

export default function FixtureList({ fixtures, offsetMin, liveMap }: Props) {
  if (fixtures.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="flex flex-col items-center justify-center py-24 text-center"
      >
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)' }}>
          <CalendarSearch size={26} style={{ color: 'var(--text-muted)' }} />
        </div>
        <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>No fixtures found</p>
        <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>
          Try adjusting your filters
        </p>
      </motion.div>
    );
  }

  const groups = groupByDate(fixtures, offsetMin);
  let cardIndex = 0;

  return (
    <div className="space-y-10">
      {groups.map(group => (
        <div key={group.dateKey}>
          {/* Date header — gold accent dot anchors the divider */}
          <div className="flex items-center gap-3 mb-4">
            <span className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: 'var(--accent-gold)', boxShadow: '0 0 6px var(--accent-gold-glow)' }} />
            <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase whitespace-nowrap"
              style={{ color: 'var(--text-muted)' }}>
              {group.label}
            </h3>
            <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
            <span className="text-[10px] font-medium shrink-0" style={{ color: 'var(--text-muted)' }}>
              {group.fixtures.length} match{group.fixtures.length !== 1 ? 'es' : ''}
            </span>
          </div>

          {/* Responsive card grid — 3 columns on very wide screens */}
          <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-4 min-[1440px]:gap-5">
            {group.fixtures.map(fixture => (
              <FixtureCard
                key={fixture.id}
                fixture={fixture}
                offsetMin={offsetMin}
                index={cardIndex++}
                live={liveMap?.get(fixture.id) ?? null}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
