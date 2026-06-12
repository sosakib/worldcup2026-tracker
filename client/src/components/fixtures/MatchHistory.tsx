import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { History, ChevronDown } from 'lucide-react';
import { Fixture } from '@shared/types';
import { localDateKey, localDateLabel } from '../../utils/timeUtils';
import ResultRow from './ResultRow';

interface Props {
  fixtures: Fixture[];
  offsetMin: number;
}

interface DateGroup {
  dateKey: string;
  label: string;
  fixtures: Fixture[];
}

/** Group fixtures by their calendar date in the active UTC offset, most recent first */
function groupByDate(fixtures: Fixture[], offsetMin: number): DateGroup[] {
  const map = new Map<string, Fixture[]>();
  for (const f of fixtures) {
    if (!f.match_date) continue;
    const key = localDateKey(f.match_date, offsetMin);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(f);
  }
  return Array.from(map.entries())
    .map(([dateKey, fixtures]) => ({
      dateKey,
      label: localDateLabel(fixtures[0].match_date, offsetMin),
      fixtures,
    }))
    .reverse();
}

export default function MatchHistory({ fixtures, offsetMin }: Props) {
  const [open, setOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  if (fixtures.length === 0) return null;

  const groups = groupByDate(fixtures, offsetMin);

  return (
    <div className="mt-12 pt-8" style={{ borderTop: '1px solid var(--border-glass)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex items-center gap-3 w-full text-left"
      >
        <History size={15} style={{ color: 'var(--text-muted)' }} />
        <h2 className="text-[11px] font-semibold tracking-[0.12em] uppercase"
          style={{ color: 'var(--text-muted)' }}>
          Match History
        </h2>
        <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
          {fixtures.length} completed
        </span>
        <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
          <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-6 pt-6">
              {groups.map(group => (
                <div key={group.dateKey}>
                  <h3 className="text-[10px] font-semibold tracking-[0.12em] uppercase mb-2"
                    style={{ color: 'var(--text-muted)' }}>
                    {group.label}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 min-[1440px]:grid-cols-3 gap-2">
                    {group.fixtures.map(f => <ResultRow key={f.id} fixture={f} />)}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
