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
          <h1 className="text-4xl font-black text-white tracking-tight">Wall Chart</h1>
          <p className="text-[#6b6b7b] text-sm mt-1 font-medium">
            Group stage standings · 12 groups · 48 teams
          </p>
        </div>
        <div className="flex-1 h-px bg-white/5" />
        <span className="text-[10px] font-semibold text-[#6b6b7b] tracking-[0.15em] uppercase hidden sm:block">
          Group Stage
        </span>
      </div>

      {/* Group grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-14">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-52 rounded-glass bg-white/3 border border-white/6 animate-pulse" />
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
          <Trophy size={40} className="mx-auto mb-4 text-[rgba(212,175,55,0.3)]" />
          <p className="text-white font-bold text-lg">Group data loads once tournament begins</p>
          <p className="text-[#6b6b7b] text-sm mt-1">Standings sync automatically on June 11</p>
        </div>
      )}

      {/* Knockout Stage header */}
      <div className="flex items-center gap-4 mb-8">
        <Award size={22} className="text-[#d4af37] shrink-0" />
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">Knockout Stage</h2>
          <p className="text-[#6b6b7b] text-sm font-medium">R32 → R16 → QF → SF → Final</p>
        </div>
        <div className="flex-1 h-px bg-white/5" />
      </div>

      {/* Bracket */}
      <div className="glass-panel p-6 overflow-x-auto">
        {wallchart?.knockout ? (
          <KnockoutBracket knockout={wallchart.knockout} />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            {/* Champion slot */}
            <div className="champion-slot w-40 h-16 flex flex-col items-center justify-center mb-6">
              <Trophy size={20} className="text-[#d4af37] mb-1" />
              <span className="text-xs font-semibold text-[#6b6b7b] tracking-widest uppercase">
                Champion
              </span>
            </div>
            <p className="text-white font-bold">Bracket fills as teams advance</p>
            <p className="text-[#6b6b7b] text-sm mt-1">Check back after the group stage</p>
          </div>
        )}
      </div>

    </motion.div>
  );
}
