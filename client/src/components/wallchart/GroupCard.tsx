import { motion } from 'framer-motion';
import { GroupData } from '@shared/types';
import { getFlagUrl } from '../../utils/flagUtils';

interface Props {
  group: GroupData;
  index?: number;
}

export default function GroupCard({ group, index = 0 }: Props) {
  const standings = group.standings || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.04, duration: 0.3, ease: 'easeOut' }}
      className="glass-card overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--border-glass)' }}>
        <span className="text-xs font-black tracking-[0.15em] uppercase text-gradient-gold">
          Group {group.group_name}
        </span>
        <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
          {standings.length} teams
        </span>
      </div>

      {/* Standings table */}
      <div className="px-3 py-2">
        {standings.length > 0 ? (
          <>
            {/* Column headers */}
            <div className="grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-x-2 text-[9px]
              font-semibold uppercase tracking-wider px-1 pb-1.5 mb-0.5"
              style={{ color: 'var(--text-muted)' }}>
              <span>Team</span>
              <span className="w-5 text-center">P</span>
              <span className="w-5 text-center">W</span>
              <span className="w-5 text-center">D</span>
              <span className="w-5 text-center">L</span>
              <span className="w-6 text-center">Pts</span>
            </div>

            {standings.map((row, i) => (
              <div
                key={row.team_name}
                className={`grid grid-cols-[1fr_auto_auto_auto_auto_auto] gap-x-2 items-center
                  px-1 py-2 rounded-lg transition-colors
                  ${i < 2 ? 'bg-[rgba(212,175,55,0.05)]' : ''}
                  ${i === 0 ? 'border-l-2 border-[rgba(212,175,55,0.4)]' : ''}`}
              >
                {/* Team name + flag */}
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-4 h-4 rounded-full flex items-center justify-center
                    text-[8px] font-black shrink-0"
                    style={i < 2
                      ? { background: 'var(--accent-gold-soft)', color: 'var(--accent-gold)',
                          border: '1px solid var(--border-gold)' }
                      : { background: 'var(--bg-glass-strong)', color: 'var(--text-muted)',
                          border: '1px solid var(--border-glass)' }}>
                    {row.position || i + 1}
                  </span>
                  <img
                    src={getFlagUrl(row.team_name, 'w20')}
                    alt=""
                    aria-hidden="true"
                    className="w-5 h-3.5 rounded-[2px] object-cover shrink-0 border border-white/10"
                    onError={e => { (e.target as HTMLImageElement).style.opacity = '0'; }}
                  />
                  <span className="text-[11px] font-semibold truncate"
                    style={{ color: i < 2 ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
                    {row.team_name}
                  </span>
                </div>

                <span className="font-mono text-center w-5 text-[11px]" style={{ color: 'var(--text-muted)' }}>{row.played}</span>
                <span className="font-mono text-center w-5 text-[11px]" style={{ color: 'var(--text-muted)' }}>{row.won}</span>
                <span className="font-mono text-center w-5 text-[11px]" style={{ color: 'var(--text-muted)' }}>{row.drawn}</span>
                <span className="font-mono text-center w-5 text-[11px]" style={{ color: 'var(--text-muted)' }}>{row.lost}</span>
                <span className="font-mono font-black text-center w-6 text-[11px]"
                  style={{ color: i < 2 ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
                  {row.points}
                </span>
              </div>
            ))}
          </>
        ) : (
          /* Pre-tournament placeholder rows */
          <div className="py-1">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className={`flex items-center gap-2 px-1 py-2 rounded-lg
                ${i < 2 ? 'bg-[rgba(212,175,55,0.04)]' : ''}`}>
                <span className="w-4 h-4 rounded-full flex items-center justify-center
                  text-[8px] font-bold shrink-0"
                  style={{ background: 'var(--bg-glass-strong)', color: 'var(--text-muted)',
                    border: '1px solid var(--border-glass)' }}>
                  {i + 1}
                </span>
                <div className="w-5 h-3.5 rounded-[2px] shrink-0" style={{ background: 'var(--bg-glass-strong)' }} />
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>TBD</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
