import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, X, Trophy, CalendarRange, ArrowRight } from 'lucide-react';
import { Fixture } from '@shared/types';
import { useResults } from '../hooks/useResults';
import { useTimezone } from '../hooks/useTimezone';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ResultCard from '../components/results/ResultCard';
import KnockoutResultCard from '../components/results/KnockoutResultCard';
import MatchCardSkeleton from '../components/fixtures/MatchCardSkeleton';
import { GROUPS, STAGES, STAGE_LABELS } from '../utils/constants';
import { localDateKey, localDateLabel } from '../utils/timeUtils';
import { staggerHeader, riseItem } from '../utils/motion';

const TOTAL_MATCHES = 104;

/** Knockout rounds in tournament order, used to group knockout results. */
const KNOCKOUT_ORDER = ['round_of_32', 'round_of_16', 'quarter', 'semi', 'third_place', 'final'] as const;

interface DateGroup {
  dateKey: string;
  label: string;
  fixtures: Fixture[];
}

interface RoundGroup {
  stage: string;
  label: string;
  fixtures: Fixture[];
}

/** Group knockout fixtures by round, ordered R32 → Final; latest match first within a round. */
function groupByRound(fixtures: Fixture[]): RoundGroup[] {
  const map = new Map<string, Fixture[]>();
  for (const f of fixtures) {
    if (!map.has(f.stage)) map.set(f.stage, []);
    map.get(f.stage)!.push(f);
  }
  return KNOCKOUT_ORDER
    .filter(stage => map.has(stage))
    .map(stage => ({
      stage,
      label: STAGE_LABELS[stage] ?? stage,
      fixtures: map.get(stage)!.sort((a, b) => (b.match_date ?? '').localeCompare(a.match_date ?? '')),
    }));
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
  const { finished, newIds, isLoading, syncStatus } = useResults();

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

  // Knockout results group by round (R32 → Final); group-stage results by date.
  const knockoutFiltered = useMemo(() => filtered.filter(f => f.stage !== 'group'), [filtered]);
  const groupFiltered = useMemo(() => filtered.filter(f => f.stage === 'group'), [filtered]);

  const rounds = useMemo(() => groupByRound(knockoutFiltered), [knockoutFiltered]);
  const groups = useMemo(() => groupByDateDesc(groupFiltered, offsetMin), [groupFiltered, offsetMin]);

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
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <motion.div variants={staggerHeader} initial="initial" animate="animate">
            <motion.h1 variants={riseItem}
              className="font-display text-4xl lg:text-5xl min-[1440px]:text-6xl tracking-[0.01em] uppercase"
              style={{ color: 'var(--text-primary)' }}>
              Results
            </motion.h1>
            <motion.p variants={riseItem} className="text-sm font-medium mt-2" style={{ color: 'var(--text-muted)' }}>
              {hasFilters
                ? `${filtered.length} of ${finished.length} results`
                : `${finished.length} of ${TOTAL_MATCHES} matches played`}
              {selectedGroup ? ` · Group ${selectedGroup}` : ''}
              {search ? ` · "${search}"` : ''}
            </motion.p>
          </motion.div>
          {!isLoading && finished.length > 0 && (
            <div className="flex items-center gap-3 pb-1">
              <span
                className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wide uppercase px-2.5 py-1 rounded-full"
                style={{
                  background: syncStatus === 'fresh'
                    ? 'rgba(34,197,94,0.1)'
                    : syncStatus === 'cached'
                      ? 'var(--accent-gold-soft)'
                      : 'rgba(239,68,68,0.1)',
                  color: syncStatus === 'fresh'
                    ? 'rgb(34,197,94)'
                    : syncStatus === 'cached'
                      ? 'var(--accent-gold)'
                      : 'rgb(239,68,68)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{
                    background: syncStatus === 'fresh'
                      ? 'rgb(34,197,94)'
                      : syncStatus === 'cached'
                        ? 'var(--accent-gold)'
                        : 'rgb(239,68,68)',
                  }} />
                {syncStatus === 'fresh' ? 'Live' : syncStatus === 'cached' ? 'Cached' : 'Offline'}
              </span>
            </div>
          )}
        </div>

        {/* Tournament progress bar */}
        {!isLoading && finished.length > 0 && (
          <div className="mt-4">
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--border-glass)' }}>
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, var(--accent-gold), var(--accent-gold-glow))' }}
                initial={{ width: 0 }}
                animate={{ width: `${(finished.length / TOTAL_MATCHES) * 100}%` }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        )}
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
        <div className="flex flex-wrap gap-2">
          {GROUPS.map(g => (
            <button
              key={g}
              onClick={() => setSelectedGroup(selectedGroup === g ? undefined : g)}
              aria-pressed={selectedGroup === g}
              aria-label={`Group ${g}`}
              className="tap-pad w-8 h-8 rounded-lg text-xs font-bold
                transition-[background-color,border-color,color] duration-150 active:scale-[0.96]"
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
              transition-colors active:scale-[0.96]"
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
            <MatchCardSkeleton key={i} />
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
            className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold
              transition-[background-color,transform] active:scale-[0.96]"
            style={{
              background: 'var(--accent-gold-soft)',
              border: '1px solid var(--border-gold)',
              color: 'var(--accent-gold)',
            }}
          >
            View Fixtures
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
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
            className="mt-2 px-5 py-2 rounded-xl text-sm font-bold transition-[background-color,transform] active:scale-[0.96]"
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
        <div className="space-y-12">

          {/* Knockout Stage — grouped by round, distinct playoff cards */}
          {rounds.length > 0 && (
            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <Trophy size={18} className="shrink-0" style={{ color: 'var(--accent-gold)' }} />
                <h2 className="font-display text-xl tracking-[0.02em] uppercase"
                  style={{ color: 'var(--text-primary)' }}>
                  Knockout Stage
                </h2>
                <div className="flex-1 h-px" style={{ background: 'var(--border-gold)' }} />
              </div>

              {rounds.map(round => (
                <section key={round.stage}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-[11px] font-bold tracking-[0.14em] uppercase"
                      style={{ color: 'var(--accent-gold)' }}>
                      {round.label}
                    </span>
                    <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                      {round.fixtures.length} {round.fixtures.length === 1 ? 'match' : 'matches'}
                    </span>
                    <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-4">
                    {round.fixtures.map(f => (
                      <KnockoutResultCard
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

          {/* Group Stage — grouped by date */}
          {groups.length > 0 && (
            <div className="space-y-10">
              {rounds.length > 0 && (
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--text-muted)' }} />
                  <h2 className="text-[11px] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: 'var(--text-muted)' }}>
                    Group Stage
                  </h2>
                  <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
                </div>
              )}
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
        </div>
      )}
    </motion.div>
  );
}
