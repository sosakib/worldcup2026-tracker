import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { getFlag } from '../../utils/flagUtils';

interface Props {
  teams: Array<{ id: number; name: string }>;
  selectedTeamId?: number;
  onChange: (id?: number) => void;
}

export default function TeamFilter({ teams, selectedTeamId, onChange }: Props) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const selected = teams.find(t => t.id === selectedTeamId);
  const filtered = teams.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 20);

  return (
    <div className="relative">
      <div
        className="flex items-center gap-2 bg-bg-elevated border border-border rounded px-2.5 py-1.5
          cursor-pointer hover:border-border-bright min-w-[140px]"
        onClick={() => setOpen(!open)}
      >
        <Search size={13} className="text-text-dim shrink-0" />
        {selected ? (
          <span className="flex items-center gap-1.5 text-xs text-text-primary flex-1">
            <span>{getFlag(selected.name)}</span>
            <span className="font-medium truncate">{selected.name}</span>
          </span>
        ) : (
          <span className="text-xs text-text-dim flex-1">All teams</span>
        )}
        {selectedTeamId && (
          <button
            onClick={e => { e.stopPropagation(); onChange(undefined); }}
            className="text-text-dim hover:text-text-primary"
            aria-label="Clear team filter"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-56 bg-bg-elevated border border-border
          rounded-lg shadow-card z-30 overflow-hidden">
          <div className="p-2 border-b border-border">
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search team..."
              className="w-full bg-bg-surface border border-border rounded px-2.5 py-1.5 text-xs
                text-text-primary placeholder-text-dim focus:outline-none focus:border-accent-gold/40"
            />
          </div>
          <div className="max-h-52 overflow-y-auto">
            <button
              className="w-full text-left px-3 py-2 text-xs text-text-muted hover:bg-bg-surface
                hover:text-text-primary transition-colors"
              onClick={() => { onChange(undefined); setOpen(false); setSearch(''); }}
            >
              All teams
            </button>
            {filtered.map(team => (
              <button
                key={team.id}
                className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2
                  hover:bg-bg-surface transition-colors
                  ${team.id === selectedTeamId ? 'text-accent-gold bg-bg-surface' : 'text-text-muted hover:text-text-primary'}`}
                onClick={() => { onChange(team.id); setOpen(false); setSearch(''); }}
              >
                <span>{getFlag(team.name)}</span>
                <span>{team.name}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="px-3 py-3 text-xs text-text-dim text-center">No teams found</p>
            )}
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
      )}
    </div>
  );
}
