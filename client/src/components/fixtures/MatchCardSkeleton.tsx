/**
 * Loading placeholder shaped like a real match card (FixtureCard / ResultCard):
 * badge row, two flag+name columns flanking a center score block, and a footer
 * divider. Matching the final layout means the grid doesn't reflow when data
 * lands (Getting Real three-state: design the loading state, not just the happy
 * path).
 */
export default function MatchCardSkeleton() {
  return (
    <div className="glass-card relative overflow-hidden h-full min-h-[180px]" aria-hidden="true">
      <div className="relative z-10 p-4 sm:p-5 lg:p-6 flex flex-col h-full">

        {/* Top row: group/stage badge + meta */}
        <div className="flex items-center justify-between mb-5">
          <div className="skeleton-block h-4 w-16 rounded-full" />
          <div className="skeleton-block h-3 w-10 rounded-full" />
        </div>

        {/* Teams + score */}
        <div className="flex items-start gap-2 sm:gap-4">
          <div className="flex-1 flex flex-col items-center gap-2">
            <div className="skeleton-block w-10 h-7 sm:w-12 sm:h-8 rounded-md" />
            <div className="skeleton-block h-3.5 w-14 rounded" />
          </div>

          <div className="flex flex-col items-center px-1 sm:px-2 shrink-0 sm:min-w-[88px]">
            <div className="skeleton-block h-9 w-16 rounded-lg" />
          </div>

          <div className="flex-1 flex flex-col items-center gap-2">
            <div className="skeleton-block w-10 h-7 sm:w-12 sm:h-8 rounded-md" />
            <div className="skeleton-block h-3.5 w-14 rounded" />
          </div>
        </div>

        {/* Footer divider */}
        <div className="flex items-center justify-between mt-auto pt-4"
          style={{ borderTop: '1px solid var(--border-glass)' }}>
          <div className="skeleton-block h-3 w-24 rounded" />
          <div className="skeleton-block h-3 w-14 rounded" />
        </div>
      </div>
    </div>
  );
}
