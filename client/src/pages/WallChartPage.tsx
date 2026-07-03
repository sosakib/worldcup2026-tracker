import { useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Network, AlignLeft } from 'lucide-react';
import { useWallChart } from '../hooks/useStandings';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import GroupCard from '../components/wallchart/GroupCard';
import GroupCardSkeleton from '../components/wallchart/GroupCardSkeleton';
import KnockoutBracket from '../components/wallchart/KnockoutBracket';
import HourglassBracket from '../components/wallchart/HourglassBracket';
import { staggerHeader, riseItem } from '../utils/motion';

type BracketView = 'flowchart' | 'bracket';

const TABS: { key: BracketView; label: string; Icon: typeof Network }[] = [
  { key: 'flowchart', label: 'Flowchart', Icon: Network },
  { key: 'bracket',   label: 'Traditional Bracket', Icon: AlignLeft },
];

export default function WallChartPage() {
  useDocumentTitle('Wall Chart');
  const { data, isLoading } = useWallChart();
  const wallchart = data?.data;
  const champion: string | undefined = wallchart?.knockout?.champion ?? undefined;

  const [bracketView, setBracketView] = useState<BracketView>('flowchart');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-10"
    >
      {/* Page title — staggered (§5) */}
      <div className="flex items-center gap-4 mb-10">
        <motion.div variants={staggerHeader} initial="initial" animate="animate">
          <motion.h1 variants={riseItem}
            className="font-display text-4xl lg:text-5xl tracking-[0.01em] uppercase"
            style={{ color: 'var(--text-primary)' }}>
            Wall Chart
          </motion.h1>
          <motion.p variants={riseItem} className="text-sm mt-1 font-medium"
            style={{ color: 'var(--text-muted)' }}>
            Live bracket &amp; group standings · 48 teams · 104 matches
          </motion.p>
        </motion.div>
        <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
      </div>

      {/* ───────── KNOCKOUT STAGE — hero ───────── */}
      <section className="knockout-hero relative overflow-hidden rounded-3xl mb-16">
        {/* Layered gold glow backdrop */}
        <span aria-hidden="true" className="absolute inset-0 pointer-events-none"
          style={{ background:
            'radial-gradient(120% 80% at 50% -10%, var(--accent-gold-soft), transparent 60%)' }} />
        <span aria-hidden="true" className="absolute -top-24 left-1/2 -translate-x-1/2 w-[36rem] h-[36rem]
          rounded-full pointer-events-none blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--accent-gold-soft), transparent 70%)' }} />

        <div className="relative z-10 p-6 sm:p-10">
          {/* Hero header */}
          <div className="flex flex-col items-center text-center mb-8">
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: 'var(--accent-gold-soft)', border: '1px solid var(--border-gold)',
                boxShadow: 'var(--shadow-gold)' }}>
              <Trophy size={30} style={{ color: 'var(--accent-gold)' }} />
            </motion.div>

            <h2 className="font-display text-3xl sm:text-5xl tracking-[0.02em] uppercase"
              style={{ color: 'var(--text-primary)' }}>
              Knockout Stage
            </h2>

            {/* Stage flow ribbon */}
            <div className="flex items-center gap-2 mt-4 flex-wrap justify-center">
              {['Round of 32', 'Round of 16', 'Quarter-Finals', 'Semi-Finals', 'Final'].map((s, i, arr) => (
                <span key={s} className="flex items-center gap-2">
                  <span className="text-[11px] sm:text-xs font-bold tracking-wide uppercase"
                    style={{ color: 'var(--accent-gold)' }}>
                    {s}
                  </span>
                  {i < arr.length - 1 && (
                    <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>→</span>
                  )}
                </span>
              ))}
            </div>

            {/* Champion spotlight */}
            <div className="mt-8 flex flex-col items-center gap-2">
              <span className="text-[10px] font-semibold tracking-[0.22em] uppercase"
                style={{ color: 'var(--text-muted)' }}>
                Champion
              </span>
              <span className={`font-display text-2xl sm:text-3xl tracking-[0.03em] uppercase
                ${champion ? 'winner-shimmer' : ''}`}
                style={!champion ? { color: 'var(--text-muted)' } : undefined}>
                {champion || 'To be decided'}
              </span>
            </div>
          </div>

          {/* View toggle tabs */}
          <div className="flex justify-center mb-6">
            <div className="glass-card inline-flex p-1 gap-1 rounded-xl"
              role="tablist" aria-label="Bracket view">
              {TABS.map(({ key, label, Icon }) => (
                <button
                  key={key}
                  role="tab"
                  aria-selected={bracketView === key}
                  onClick={() => setBracketView(key)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold
                    transition-[background-color,color] duration-150 active:scale-[0.96]"
                  style={{
                    background: bracketView === key ? 'var(--accent-gold-soft)' : 'transparent',
                    color: bracketView === key ? 'var(--accent-gold)' : 'var(--text-muted)',
                    border: bracketView === key ? '1px solid var(--border-gold)' : '1px solid transparent',
                  }}
                >
                  <Icon size={13} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Bracket panel */}
          <div className="glass-panel p-4 sm:p-6 rounded-2xl"
            style={{ borderColor: 'var(--border-gold)' }}
            role="tabpanel">
            {bracketView === 'flowchart' ? (
              <HourglassBracket />
            ) : isLoading ? (
              <div className="flex gap-6 overflow-hidden">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-3 min-w-[168px]">
                    {Array.from({ length: Math.max(1, 4 - i) }).map((_, j) => (
                      <div key={j} className="h-16 rounded-lg animate-pulse"
                        style={{ background: 'var(--bg-glass-strong)', border: '1px solid var(--border-glass)' }} />
                    ))}
                  </div>
                ))}
              </div>
            ) : wallchart?.knockout ? (
              <KnockoutBracket knockout={wallchart.knockout} />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="font-bold" style={{ color: 'var(--text-primary)' }}>
                  Bracket fills as teams advance
                </p>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Check back after the group stage
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ───────── GROUP STAGE ───────── */}
      <div className="flex items-center gap-4 mb-8">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: 'var(--text-muted)' }} />
        <div>
          <h2 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Group Stage
          </h2>
          <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
            12 groups · 48 teams · standings update live
          </p>
        </div>
        <div className="flex-1 h-px" style={{ background: 'var(--border-glass)' }} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <GroupCardSkeleton key={i} />
          ))}
        </div>
      ) : wallchart?.groups && wallchart.groups.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {wallchart.groups.map((group: any, i: number) => (
            <GroupCard key={group.group_name} group={group} index={i} />
          ))}
        </div>
      ) : (
        <div className="glass-card p-10 text-center">
          <Trophy size={40} className="mx-auto mb-4" style={{ color: 'var(--accent-gold-glow)' }} />
          <p className="font-bold text-lg" style={{ color: 'var(--text-primary)' }}>
            Group data loads once tournament begins
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Standings sync automatically on June 11
          </p>
        </div>
      )}

    </motion.div>
  );
}
