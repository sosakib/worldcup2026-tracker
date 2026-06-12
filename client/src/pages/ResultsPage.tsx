import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, X, Trophy, CalendarRange } from 'lucide-react';
import { Fixture } from '@shared/types';
import { useResults } from '../hooks/useResults';
import { useTimezone } from '../hooks/useTimezone';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ResultCard from '../components/results/ResultCard';
import { GROUPS, STAGES } from '../utils/constants';
import { localDateKey, localDateLabel } from '../utils/timeUtils';

const TOTAL_MATCHES = 104;

interface DateGroup {
  dateKey: string;
  label: string;
  fixtures: Fixture[];
}

/** Group by calendar date in the active offset, most recent day first;
 *  within a day the latest kickoff leads (strict reverse chronology). */
function groupByDateDesc(fixtures: Fixture[], offsetMin: number): DateGroup[] {
  const map = new Map<string, Fixture[]>();
  for (const f of fixtures) {
    if (!f.match_date) continue;
    const key = localDateKey(f.match_date, offsetMin);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([dateKey, list]) => ({
      dateKey,
      label: localDateLabel(list[0].match_date, offsetMin),
      fixtures: list,
    }));
}

export default function ResultsPage() {
  useDocumentTitle('Results');
  const { offsetMin } = useTimezone();
  const { finished, newIds, isLoading } = useResults();

  const [selectedGroup, setSelectedGroup] = useState<string>();
  const [selectedStage, setSelectedStage] = useState<string>();
  const [selectedDate, setSelectedDate] = useState<string>();
  const [search, setSearch] = useState('');

  const hasFilters = !!(selectedGroup || selectedStage || selectedDate || search);

  const filtered = useMemo(() => {
    let out = finished;
    if (selectedGroup) out = out.filter(f => f.group_name === selectedGroup);
    if (selectedStage) out = out.filter(f => f.stage === selectedStage);
    if (selectedDate) {
      out = out.filter(f => f.match_date && localDateKey(f.match_date, offsetMin) === selectedDate);
    }
    if (search) {
      const q = search.toLowerCase();
      out = out.filter(f =>
        f.home_team_name.toLowerCase().includes(q) ||
        f.away_team_name.toLowerCase().includes(q)
      );
    }
    return out;
  }, [finished, selectedGroup, selectedStage, selectedDate, search, offsetMin]);

  const groups = useMemo(() => groupByDateDesc(filtered, offsetMin), [filtered, offsetMin]);

  const clearFilters = () => {
    setSelectedGroup(undefined);
    setSelectedStage(undefined);
    setSelectedDate(undefined);
    setSearch('');
  };

  // Global card index across date sections drives the stagger
  let cardIndex = 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-5xl xl:max-w-6xl min-[1920px]:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
    >
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-4xl lg:text-5xl min-[1440px]:text-6xl tracking-[0.01em] uppercase"
          style={{ color: 'var(--text-primary)' }}>
          Results
        </h1>
        <p className="text-sm mt-2 font-medium" style={{ color: 'var(--text-muted)' }}>
          {hasFilters
            ? `${filtered.length} of ${finished.length} results`
            : `${finished.length} of ${TOTAL_MATCHES} matches played`}
          {selectedGroup ? ` · Group ${selectedGroup}` : ''}
          {search ? ` · "${search}"` : ''}
          {!hasFilters && finished.length > 0 ? ' · updates automatically' : ''}
        </p>
      </div>

      {/* Filter bar */}
      <div className="glass-card p-4 mb-6 flex flex-wrap gap-3 items-center">

        {/* Text search */}
        <div className="relative flex-1 min-w-[160px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search teams…"
            className="glass-input w-full pl-9 pr-3 py-2 text-sm font-medium placeholder:opacity-50"
            style={{ color: 'var(--text-primary)' } as React.CSSProperties}
          />
        </div>

        {/* Group pills */}
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map(g => (
            <button
              key={g}
              onClick={() => setSelectedGroup(selectedGroup === g ? undefined : g)}
              aria-pressed={selectedGroup === g}
              className="w-8 h-8 rounded-lg text-xs font-bold transition-all duration-150 active:scale-95"
              style={{
                background: selectedGroup === g ? 'var(--accent-gold-soft)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${selectedGroup === g ? 'var(--border-gold)' : 'var(--border-glass)'}`,
                color: selectedGroup === g ? 'var(--accent-gold)' : 'var(--text-muted)',
              }}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Stage dropdown */}
        <select
          value={selectedStage || ''}
          onChange={e => setSelectedStage(e.target.value || undefined)}
          className="glass-input text-sm font-medium px-3 py-2 cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Filter by stage"
        >
          <option value="">All stages</option>
          {STAGES.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>

        {/* Date picker */}
        <input
          type="date"
          value={selectedDate || ''}
          onChange={e => setSelectedDate(e.target.value || undefined)}
          className="glass-input text-sm font-medium px-3 py-2 cursor-pointer"
          min="2026-06-11"
          max="2026-07-19"
          aria-label="Filter by date"
        />

        {/* Clear */}
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 text-xs font-medium px-2 py-2
              transition-colors active:scale-95"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={e => (e.currentTarget.style.color = 'var(--accent-rose)')}
            onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <X size={14} />
            Clear
          </button>
        )}
      </div>

      {/* Body */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 rounded-glass border animate-pulse"
              style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'var(--border-glass)' }} />
          ))}
        </div>
      ) : finished.length === 0 ? (
        /* Tournament-level empty state: nothing has finished yet */
        <div className="text-center py-24">
          <Trophy size={40} className="mx-auto mb-5" style={{ color: 'var(--text-muted)' }} />
          <p className="text-xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            No results yet
          </p>
          <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
            Final scores appear here as soon as matches finish.
          </p>
          <Link
            to="/fixtures"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold
              transition-all active:scale-95"
            style={{
              background: 'var(--accent-gold-soft)',
              border: '1px solid var(--border-gold)',
              color: 'var(--accent-gold)',
            }}
          >
            View Fixtures →
          </Link>
        </div>
      ) : filtered.length === 0 ? (
        /* Filter-level empty state */
        <div className="text-center py-20">
          <CalendarRange size={32} className="mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
          <p className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
            No results match your filters
          </p>
          <button
            onClick={clearFilters}
            className="mt-2 px-5 py-2 rounded-xl text-sm font-bold transition-all active:scale-95"
            style={{
              background: 'var(--accent-gold-soft)',
              border: '1px solid var(--border-gold)',
              color: 'var(--accent-gold)',
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groups.map(group => (
            <section key={group.dateKey}>
              <div className="flex items-center gap-3 mb-4">
                <span className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: 'var(--accent-gold)' }} />
                <h2 className="text-[11px] font-semibold tracking-[0.12em] uppercase"
                  style={{ color: 'var(--text-muted)' }}>
                  {group.label}
                </h2>
                <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  {group.fixtures.length} {group.fixtures.length === 1 ? 'match' : 'matches'}
                </span>
                <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-4">
                {group.fixtures.map(f => (
                  <ResultCard
                    key={f.id}
                    fixture={f}
                    offsetMin={offsetMin}
                    index={cardIndex++}
                    isNew={newIds.has(f.id)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </motion.div>
  );
}
