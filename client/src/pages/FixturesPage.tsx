import { useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Globe, Download } from 'lucide-react';
import { toPng } from 'html-to-image';
import { useFixtures, useTeams } from '../hooks/useFixtures';
import { useTimezone } from '../hooks/useTimezone';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useLiveMatches } from '../hooks/useLiveMatches';
import { isInPlay, hasMatchEnded } from '../lib/liveMatch';
import FixtureCard from '../components/fixtures/FixtureCard';
import MatchCardSkeleton from '../components/fixtures/MatchCardSkeleton';
import LiveBadge from '../components/fixtures/LiveBadge';
import FixtureList from '../components/fixtures/FixtureList';
import MatchHistory from '../components/fixtures/MatchHistory';
import StoryDownload from '../components/fixtures/StoryDownload';
import { GROUPS, STAGES } from '../utils/constants';
import { getIsoCode, getFlagUrl } from '../utils/flagUtils';
import { buildTeamGradient } from '../lib/teamColors';
import { staggerHeader, riseItem } from '../utils/motion';

const PAGE_SIZE = 24;

export default function FixturesPage() {
  useDocumentTitle('Fixtures');
  const { offsetMin } = useTimezone();
  const [selectedGroup, setSelectedGroup] = useState<string>();
  const [selectedTeamId, setSelectedTeamId] = useState<number>();
  const [selectedTeamName, setSelectedTeamName] = useState<string>('');
  const [selectedStage, setSelectedStage] = useState<string>();
  const [selectedDate, setSelectedDate] = useState<string>();
  const [search, setSearch] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const storyRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useFixtures({
    group: selectedGroup,
    team_id: selectedTeamId,
    date: selectedDate,
    stage: selectedStage,
  });
  // Unfiltered query for the tournament total (cached, dedupes with default view)
  const { data: allData } = useFixtures({});
  const { data: teamsData } = useTeams();

  const allFixtures = data?.data || [];
  const totalFixtures = allData?.count ?? 0;
  const teams = (teamsData?.data || [])
    .slice()
    .sort((a: any, b: any) => a.name.localeCompare(b.name));

  // Client-side name search on top of server filter
  const fixtures = search
    ? allFixtures.filter(f =>
        f.home_team_name.toLowerCase().includes(search.toLowerCase()) ||
        f.away_team_name.toLowerCase().includes(search.toLowerCase())
      )
    : allFixtures;

  // Live status (time-based, no score); in-play matches are lifted into
  // the Live Now rail and excluded from the date-grouped list.
  const liveMap = useLiveMatches(fixtures);
  const liveNow = fixtures.filter(f => isInPlay(liveMap.get(f.id)));

  // Concluded matches (data-flagged finished, or playing time elapsed)
  // move to the Match History archive; scores show once data has them.
  const finished = fixtures.filter(f => hasMatchEnded(f));

  const scheduled = fixtures.filter(f =>
    !isInPlay(liveMap.get(f.id)) && !hasMatchEnded(f)
  );

  // Chunked rendering keeps initial paint fast with 104 cards
  const visibleFixtures = scheduled.slice(0, visibleCount);
  const hasMore = scheduled.length > visibleCount;

  // Reset pagination when the filter combination changes. Per React's
  // "adjusting state when a prop changes" pattern: compare against the
  // previous filter identity during render and setState directly, rather
  // than in a useEffect — an effect here would cause an extra render pass
  // (filters change → render with stale pagination → effect fires → reset →
  // re-render) for something render can resolve in one pass.
  const filterKey = `${selectedGroup ?? ''}|${selectedTeamId ?? ''}|${selectedStage ?? ''}|${selectedDate ?? ''}|${search}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setVisibleCount(PAGE_SIZE);
  }

  const hasFilters = !!(selectedGroup || selectedTeamId || selectedStage || selectedDate || search);
  const selectedIso = selectedTeamName ? getIsoCode(selectedTeamName) : '';
  const teamBg = selectedIso ? buildTeamGradient(selectedIso) : null;

  const clearFilters = () => {
    setSelectedGroup(undefined);
    setSelectedTeamId(undefined);
    setSelectedTeamName('');
    setSelectedStage(undefined);
    setSelectedDate(undefined);
    setSearch('');
  };

  const selectTeam = (teamId: number, teamName: string) => {
    setSelectedTeamId(teamId || undefined);
    setSelectedTeamName(teamName);
    setSelectedGroup(undefined);
    setSearch('');
  };

  // Export a 1080x1920 (9:16) story image of the selected team's fixtures
  const downloadSchedule = useCallback(async () => {
    setDownloading(true);
    try {
      // Let React mount the off-screen story container before snapshotting
      await new Promise(resolve => setTimeout(resolve, 200));
      if (!storyRef.current) return;
      const dataUrl = await toPng(storyRef.current, {
        width: 1080,
        height: 1920,
        pixelRatio: 1,
        backgroundColor: '#0a0a0f',
      });
      const link = document.createElement('a');
      link.download = `${selectedTeamName.replace(/\s+/g, '_')}_WorldCup2026_Story.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  }, [selectedTeamName]);

  return (
    <>
      {/* Dynamic team-color background overlay.
          Outer motion.div fades in/out; inner layer carries the gradient so
          light mode can dial opacity/blur via .team-themed-bg without
          fighting the framer-motion inline opacity. */}
      <AnimatePresence>
        {teamBg && (
          <motion.div
            key={selectedIso}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="fixed inset-0 z-[-1] pointer-events-none"
          >
            <div className="team-themed-bg" style={{ background: teamBg }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trophy watermark — desktop only, behind everything */}
      <img src="/assets/logo/fifa_trophy_dark.png" alt="" aria-hidden="true"
        className="trophy-watermark" />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-5xl xl:max-w-6xl min-[1920px]:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      >
        {/* Header — title and subtitle cascade in (§5 split & stagger) */}
        <motion.div className="mb-8" variants={staggerHeader} initial="initial" animate="animate">
          <motion.h1 variants={riseItem}
            className="font-display text-4xl lg:text-5xl min-[1440px]:text-6xl tracking-[0.01em] uppercase"
            style={{ color: 'var(--text-primary)' }}>
            Fixtures
          </motion.h1>
          <motion.p variants={riseItem} className="text-sm mt-2 font-medium" style={{ color: 'var(--text-muted)' }}>
            {hasFilters
              ? `${fixtures.length} of ${totalFixtures} matches`
              : `${fixtures.length} matches · June 11 to July 19, 2026`}
            {selectedTeamName ? ` · ${selectedTeamName}` : ''}
            {selectedGroup ? ` · Group ${selectedGroup}` : ''}
            {search ? ` · "${search}"` : ''}
          </motion.p>
        </motion.div>

        {/* Filter bar */}
        <div className="glass-card p-4 mb-6 flex flex-wrap gap-3 items-center">

          {/* Country dropdown */}
          <div className="relative min-w-[200px] flex-1 sm:flex-none">
            <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10"
              style={{ color: 'var(--text-muted)' }} />
            <select
              value={selectedTeamId ?? ''}
              onChange={e => {
                const id = Number(e.target.value);
                const team = teams.find((t: any) => t.id === id);
                if (id && team) selectTeam(id, team.name);
                else { setSelectedTeamId(undefined); setSelectedTeamName(''); }
              }}
              className="glass-input w-full appearance-none pl-9 pr-8 py-2 text-sm font-medium
                cursor-pointer truncate"
              style={{ color: selectedTeamId ? 'var(--accent-gold)' : 'var(--text-secondary)',
                borderColor: selectedTeamId ? 'var(--border-gold)' : undefined }}
            >
              <option value="">All Countries</option>
              {teams.map((team: any) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-xs"
              style={{ color: 'var(--text-muted)' }}>▾</span>
          </div>

          {/* Text search */}
          <div className="relative flex-1 min-w-[140px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search teams…"
              className="glass-input w-full pl-9 pr-3 py-2 text-sm font-medium
                placeholder:opacity-50"
              style={{ color: 'var(--text-primary)' } as React.CSSProperties}
            />
          </div>

          {/* Group pills */}
          <div className="flex flex-wrap gap-2">
            {GROUPS.map(g => (
              <button
                key={g}
                onClick={() => { setSelectedGroup(selectedGroup === g ? undefined : g); setSelectedTeamId(undefined); setSelectedTeamName(''); }}
                aria-pressed={selectedGroup === g}
                aria-label={`Group ${g}`}
                className={`tap-pad w-8 h-8 rounded-lg text-xs font-bold
                  transition-[background-color,border-color,color] duration-150 active:scale-[0.96]`}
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

          {/* Download — only when team selected */}
          {selectedTeamId && (
            <button
              onClick={downloadSchedule}
              disabled={downloading}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold
                transition-[opacity,transform] duration-200 active:scale-[0.96] disabled:opacity-60"
              style={{
                background: 'var(--accent-gold-soft)',
                border: '1px solid var(--border-gold)',
                color: 'var(--accent-gold)',
              }}
            >
              <Download size={13} />
              {downloading ? 'Saving…' : 'Download'}
            </button>
          )}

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

        {/* Team context banner */}
        <AnimatePresence>
          {selectedTeamName && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="flex items-center gap-3 mb-6 p-4 rounded-2xl"
              style={{ background: 'var(--accent-gold-soft)', border: '1px solid var(--border-gold)' }}
            >
              <img
                src={getFlagUrl(selectedTeamName, 'w40')}
                alt={selectedTeamName}
                className="w-10 h-7 rounded object-cover img-outline"
              />
              <div>
                <p className="font-black text-sm" style={{ color: 'var(--accent-gold)' }}>
                  {selectedTeamName}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {fixtures.length} fixture{fixtures.length !== 1 ? 's' : ''} found
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Now rail - in-play matches sorted to the top */}
        {liveNow.length > 0 && (
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-4">
              <LiveBadge />
              <h2 className="text-[11px] font-semibold tracking-[0.12em] uppercase"
                style={{ color: 'var(--text-muted)' }}>
                Live Now
              </h2>
              <div className="flex-1 h-px" style={{ background: 'var(--live-red-glow)' }} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-4">
              {liveNow.map((f, i) => (
                <FixtureCard key={f.id} fixture={f} offsetMin={offsetMin} index={i}
                  live={liveMap.get(f.id)} />
              ))}
            </div>
          </div>
        )}

        {/* Fixture list */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-4 min-[1440px]:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <MatchCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <FixtureList fixtures={visibleFixtures} offsetMin={offsetMin} liveMap={liveMap} />
        )}

        {/* Load more */}
        {hasMore && (
          <div className="flex justify-center mt-10">
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setVisibleCount(c => c + PAGE_SIZE)}
              className="glass-card px-8 py-3 text-sm font-bold tracking-wide cursor-pointer"
              style={{ color: 'var(--accent-gold)' }}
            >
              Load More · {scheduled.length - visibleCount} remaining
            </motion.button>
          </div>
        )}

        {/* Match History — collapsed archive of finished fixtures */}
        <MatchHistory fixtures={finished} offsetMin={offsetMin} />
      </motion.div>

      {/* Off-screen 1080x1920 story canvas, mounted only while capturing */}
      {downloading && selectedTeamName && (
        <StoryDownload
          ref={storyRef}
          teamName={selectedTeamName}
          fixtures={fixtures}
          offsetMin={offsetMin}
        />
      )}
    </>
  );
}
