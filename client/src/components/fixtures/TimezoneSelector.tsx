import { Globe } from 'lucide-react';
import { useTimezoneContext } from '../../context/TimezoneContext';
import { TIMEZONE_OFFSETS, detectLocalTimezone, formatOffsetLabel } from '../../lib/timezone';

/**
 * UTC-offset timezone picker — every real-world offset, no city names.
 * "Auto" follows the device offset; any explicit choice is a persistent
 * manual override. Writes TimezoneContext, so all match times update live.
 */
export default function TimezoneSelector({ compact }: { compact?: boolean }) {
  const { offsetMin, isAuto, setTimezone, resetToAuto } = useTimezoneContext();
  const detected = detectLocalTimezone();

  return (
    <div className="flex items-center gap-2">
      <Globe size={13} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
      <select
        value={isAuto ? 'auto' : String(offsetMin)}
        onChange={e => {
          if (e.target.value === 'auto') return resetToAuto();
          const entry = TIMEZONE_OFFSETS.find(t => t.offset === Number(e.target.value));
          if (entry) setTimezone(entry);
        }}
        className="glass-input text-xs rounded px-2 py-1.5 cursor-pointer max-w-[170px] truncate"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Select timezone (UTC offset)"
      >
        <option value="auto">Auto ({detected.label})</option>
        {TIMEZONE_OFFSETS.map(tz => (
          <option key={tz.offset} value={tz.offset}>
            {tz.label}
          </option>
        ))}
      </select>
      <span className={`font-mono text-[10px] ${compact ? 'hidden sm:inline' : ''}`}
        style={{ color: 'var(--accent-gold)', opacity: 0.7 }}
        aria-label={`Times shown in ${formatOffsetLabel(offsetMin)}`}>
        {formatOffsetLabel(offsetMin)}
      </span>
    </div>
  );
}
