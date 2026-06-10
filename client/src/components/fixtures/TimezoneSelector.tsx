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
      <Globe size={13} className="shrink-0" style={{ color: 'var(--text-muted)' }} />
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="glass-input text-xs rounded px-2 py-1.5 cursor-pointer"
        style={{ color: 'var(--text-secondary)' }}
        aria-label="Select timezone"
      >
        {TIMEZONE_OPTIONS.map(tz => (
          <option key={tz.value} value={tz.value}>
            {tz.label}
          </option>
        ))}
      </select>
      {current && (
        <span className="font-mono text-[10px] hidden sm:inline"
          style={{ color: 'var(--accent-gold)', opacity: 0.7 }}>
          {current.offset}
        </span>
      )}
    </div>
  );
}
