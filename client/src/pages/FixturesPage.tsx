import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useFixtures, useTeams } from '../hooks/useFixtures';
import { useTimezone } from '../hooks/useTimezone';
import FixtureList from '../components/fixtures/FixtureList';
import { GROUPS, STAGES } from '../utils/constants';

export default function FixturesPage() {
  const { timezone } = useTimezone();
  const [selectedGroup, setSelectedGroup] = useState<string>();
  const [selectedTeamId, setSelectedTeamId] = useState<number>();
  const [selectedStage, setSelectedStage] = useState<string>();
  const [selectedDate, setSelectedDate] = useState<string>();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useFixtures({
    group: selectedGroup,
    team_id: selectedTeamId,
    date: selectedDate,
    stage: selectedStage,
  });
  const { data: teamsData } = useTeams();

  const allFixtures = data?.data || [];
  const teams = teamsData?.data || [];

  // Client-side name search
  const fixtures = search
    ? allFixtures.filter(f =>
        f.home_team_name.toLowerCase().includes(search.toLowerCase()) ||
        f.away_team_name.toLowerCase().includes(search.toLowerCase())
      )
    : allFixtures;

  const hasFilters = !!(selectedGroup || selectedTeamId || selectedStage || selectedDate || search);

  const clearFilters = () => {
    setSelectedGroup(undefined);
    setSelectedTeamId(undefined);
    setSelectedStage(undefined);
    setSelectedDate(undefined);
    setSearch('');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-10"
    >
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-black text-white tracking-tight">Fixtures</h1>
        <p className="text-[#6b6b7b] text-sm mt-1 font-medium">
          {fixtures.length} match{fixtures.length !== 1 ? 'es' : ''}
          {selectedGroup ? ` · Group ${selectedGroup}` : ''}
          {search ? ` · "${search}"` : ''}
        </p>
      </div>

      {/* Filter bar */}
      <div className="glass-card p-4 mb-8 flex flex-wrap gap-3 items-center">

        {/* Search */}
        <div className="relative flex-1 min-w-[160px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6b6b7b]" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search teams…"
            className="glass-input w-full pl-9 pr-3 py-2 text-sm font-medium placeholder:text-[#6b6b7b]"
          />
        </div>

        {/* Group pills */}
        <div className="flex flex-wrap gap-1.5">
          {GROUPS.map(g => (
            <button
              key={g}
              onClick={() => setSelectedGroup(selectedGroup === g ? undefined : g)}
              className={`w-8 h-8 rounded-lg text-xs font-bold transition-all duration-150
                ${selectedGroup === g
                  ? 'bg-[rgba(212,175,55,0.2)] border border-[rgba(212,175,55,0.5)] text-[#d4af37]'
                  : 'bg-white/5 border border-white/8 text-[#6b6b7b] hover:text-white hover:bg-white/10'}`}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Stage dropdown */}
        <select
          value={selectedStage || ''}
          onChange={e => setSelectedStage(e.target.value || undefined)}
          className="glass-input text-sm font-medium px-3 py-2 cursor-pointer [color-scheme:dark]"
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
          className="glass-input text-sm font-medium px-3 py-2 cursor-pointer [color-scheme:dark]"
          min="2026-06-11"
          max="2026-07-19"
        />

        {/* Clear all */}
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 text-xs font-medium text-[#6b6b7b]
              hover:text-[#ff2e63] transition-colors px-2 py-2"
          >
            <X size={14} />
            Clear
          </button>
        )}
      </div>

      {/* Fixture list */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 rounded-glass bg-white/3 border border-white/6 animate-pulse" />
          ))}
        </div>
      ) : (
        <FixtureList fixtures={fixtures} timezone={timezone} />
      )}
    </motion.div>
  );
}
