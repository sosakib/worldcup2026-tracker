import { Fixture } from '@shared/types';
import FixtureCard from './FixtureCard';

interface Props {
  fixtures: Fixture[];
  timezone: string;
}

interface DateGroup {
  dateKey: string;
  label: string;
  fixtures: Fixture[];
}

function groupByDate(fixtures: Fixture[], tz: string): DateGroup[] {
  const map = new Map<string, Fixture[]>();

  for (const f of fixtures) {
    if (!f.match_date) continue;
    const date = new Date(f.match_date);
    const key = date.toLocaleDateString('en-US', {
      timeZone: tz,
      year: 'numeric', month: '2-digit', day: '2-digit'
    });
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }

  return Array.from(map.entries()).map(([dateKey, fixtures]) => ({
    dateKey,
    label: new Date(fixtures[0].match_date).toLocaleDateString('en-US', {
      timeZone: tz,
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    }).toUpperCase(),
    fixtures,
  }));
}

export default function FixtureList({ fixtures, timezone }: Props) {
  if (fixtures.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-glass)' }}>
          ⚽
        </div>
        <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>No fixtures found</p>
        <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>
          Try adjusting your filters
        </p>
      </div>
    );
  }

  const groups = groupByDate(fixtures, timezone);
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
                timezone={timezone}
                index={cardIndex++}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
