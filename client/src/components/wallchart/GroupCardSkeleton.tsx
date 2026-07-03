/**
 * Loading placeholder shaped like a GroupCard: a header strip plus four
 * standings rows (rank dot · flag · team name · stat cells). Mirroring the real
 * table keeps the grid from jumping when standings load.
 */
export default function GroupCardSkeleton() {
  return (
    <div className="glass-card overflow-hidden" aria-hidden="true">
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--border-glass)' }}>
        <div className="skeleton-block h-3.5 w-16 rounded-full" />
        <div className="skeleton-block h-2.5 w-10 rounded-full" />
      </div>

      {/* Rows */}
      <div className="px-3 py-2 space-y-1">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="flex items-center gap-2 px-1 py-2">
            <div className="skeleton-block w-4 h-4 rounded-full shrink-0" />
            <div className="skeleton-block w-5 h-3.5 rounded-[2px] shrink-0" />
            <div className="skeleton-block h-3 flex-1 rounded" style={{ maxWidth: `${70 - i * 8}%` }} />
            <div className="skeleton-block h-3 w-5 rounded shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
