import { motion } from 'framer-motion';
import { Trophy, Award } from 'lucide-react';
import { useWallChart } from '../hooks/useStandings';
import GroupCard from '../components/wallchart/GroupCard';
import KnockoutBracket from '../components/wallchart/KnockoutBracket';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

export default function WallChartPage() {
  const { data, isLoading } = useWallChart();
  const wallchart = data?.data;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-10"
    >

      {/* Group Stage header */}
      <div className="flex items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Wall Chart
          </h1>
          <p className="text-sm mt-1 font-medium" style={{ color: 'var(--text-muted)' }}>
            Group stage standings · 12 groups · 48 teams
          </p>
        </div>
        <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
        <span className="text-[10px] font-semibold tracking-[0.15em] uppercase hidden sm:block"
          style={{ color: 'var(--text-muted)' }}>
          Group Stage
        </span>
      </div>

      {/* Group grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-14">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-52 rounded-2xl animate-pulse"
              style={{ background: 'var(--bg-glass-strong)', border: '1px solid var(--border-glass)' }} />
          ))}
        </div>
      ) : wallchart?.groups && wallchart.groups.length > 0 ? (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-14"
        >
          {wallchart.groups.map((group: any, i: number) => (
            <GroupCard key={group.group_name} group={group} index={i} />
          ))}
        </motion.div>
      ) : (
        <div className="glass-card p-10 text-center mb-14">
          <Trophy size={40} className="mx-auto mb-4" style={{ color: 'var(--accent-gold-glow)' }} />
          <p className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
            Group data loads once tournament begins
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Standings sync automatically on June 11
          </p>
        </div>
      )}

      {/* Knockout Stage header */}
      <div className="flex items-center gap-4 mb-8">
        <Award size={22} className="shrink-0" style={{ color: 'var(--accent-gold)' }} />
        <div>
          <h2 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Knockout Stage
          </h2>
          <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
            R32 → R16 → QF → SF → Final
          </p>
        </div>
        <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
      </div>

      {/* Bracket */}
      <div className="glass-panel p-6 overflow-x-auto">
        {wallchart?.knockout ? (
          <KnockoutBracket knockout={wallchart.knockout} />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {/* Champion slot */}
            <div className="champion-slot w-40 h-16 flex flex-col items-center justify-center mb-6">
              <Trophy size={20} className="mb-1" style={{ color: 'var(--accent-gold)' }} />
              <span className="text-xs font-semibold tracking-widest uppercase"
                style={{ color: 'var(--text-muted)' }}>
                Champion
              </span>
            </div>
            <p className="font-bold" style={{ color: 'var(--text-primary)' }}>
              Bracket fills as teams advance
            </p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              Check back after the group stage
            </p>
          </div>
        )}
      </div>

    </motion.div>
  );
}
