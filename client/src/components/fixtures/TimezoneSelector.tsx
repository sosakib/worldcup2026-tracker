import { Globe } from 'lucide-react';
import { useTimezoneContext } from '../../context/TimezoneContext';
import {
  COMMON_TIMEZONES,
  detectUserTimezone,
  formatTimezoneLabel,
  getTimezoneOffset,
} from '../../lib/timezone';

/**
 * Timezone picker. Defaults to "Auto" (browser-detected zone); any explicit
 * choice becomes a persistent manual override. Reads/writes TimezoneContext,
 * so every match time on the page updates live.
 */
export default function TimezoneSelector({ compact }: { compact?: boolean }) {
  const { timezone, isAuto, setTimezone, resetToAuto } = useTimezoneContext();

  const detected = detectUserTimezone();
  // Ensure the active manual zone is selectable even if not in the curated list
  const options = COMMON_TIMEZONES.some(t => t.value === timezone)
    ? COMMON_TIMEZONES
    : [{ label: formatTimezoneLabel(timezone), value: timezone }, ...COMMON_TIMEZONES];

  return (
    <div className="flex items-center gap-2">
      <Globe size={13} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
      <select
        value={isAuto ? 'auto' : timezone}
        onChange={e => (e.target.value === 'auto' ? resetToAuto() : setTimezone(e.target.value))}
        className="glass-input text-xs rounded px-2 py-1.5 cursor-pointer max-w-[180px] truncate"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Select timezone"
      >
        <option value="auto">Auto · {formatTimezoneLabel(detected)}</option>
        {options.map(tz => (
          <option key={tz.value} value={tz.value}>
            {tz.label} ({getTimezoneOffset(tz.value)})
          </option>
        ))}
      </select>
      <span className={`font-mono text-[10px] ${compact ? 'hidden sm:inline' : ''}`}
        style={{ color: 'var(--accent-gold)', opacity: 0.7 }}>
        {getTimezoneOffset(timezone)}
      </span>
    </div>
  );
}
