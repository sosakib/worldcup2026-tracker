import { Globe } from 'lucide-react';
import { TIMEZONE_OPTIONS } from '@shared/types';

interface Props {
  value: string;
  onChange: (tz: string) => void;
  compact?: boolean;
}

export default function TimezoneSelector({ value, onChange, compact }: Props) {
  const current = TIMEZONE_OPTIONS.find(t => t.value === value);

  return (
    <div className="flex items-center gap-2">
      <Globe size={13} className="text-text-dim shrink-0" />
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-bg-elevated border border-border text-text-muted text-xs rounded px-2 py-1.5
          focus:outline-none focus:border-accent-gold/50 cursor-pointer"
        aria-label="Select timezone"
      >
        {TIMEZONE_OPTIONS.map(tz => (
          <option key={tz.value} value={tz.value}>
            {tz.label}
          </option>
        ))}
      </select>
      {current && (
        <span className="font-mono text-[10px] text-accent-gold/70 hidden sm:inline">
          {current.offset}
        </span>
      )}
    </div>
  );
}
