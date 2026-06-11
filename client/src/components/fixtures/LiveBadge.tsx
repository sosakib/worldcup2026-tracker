/**
 * LIVE indicator: pulsing red dot + label + optional match clock.
 * The dot's pulse is the app's single sanctioned looping animation
 * (real semantic state); it stops under prefers-reduced-motion via CSS.
 */
export default function LiveBadge({ clock, compact }: { clock?: string; compact?: boolean }) {
  return (
    <span className="live-badge" role="status" aria-label={`Live${clock ? `, ${clock}` : ''}`}>
      <span className="live-dot" aria-hidden="true" />
      {!compact && 'LIVE'}
      {clock && <span className="tabular font-bold">{clock}</span>}
    </span>
  );
}
