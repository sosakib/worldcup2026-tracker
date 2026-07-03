import { useState, useEffect } from 'react';
import { getCountdown } from '../../utils/timeUtils';

interface Props {
  targetDate: string;
  compact?: boolean;
}

export default function CountdownTimer({ targetDate, compact = false }: Props) {
  const [countdown, setCountdown] = useState(() => getCountdown(targetDate));

  useEffect(() => {
    const id = setInterval(() => setCountdown(getCountdown(targetDate)), 1000);
    return () => clearInterval(id);
  }, [targetDate]);

  if (countdown.total <= 0) return null;

  if (compact) {
    return (
      // Decorative: the absolute kickoff time is announced elsewhere, so the
      // per-second tick is hidden from screen readers to avoid live-region spam.
      <span className="font-mono text-[10px] tabular tracking-wide" style={{ color: 'var(--text-muted)' }}
        aria-hidden="true">
        {String(countdown.days).padStart(2, '0')}d{' '}
        {String(countdown.hours).padStart(2, '0')}h{' '}
        {String(countdown.minutes).padStart(2, '0')}m{' '}
        {String(countdown.seconds).padStart(2, '0')}s
      </span>
    );
  }

  const units = [
    { label: 'D',  value: countdown.days },
    { label: 'H',  value: countdown.hours },
    { label: 'M',  value: countdown.minutes },
    { label: 'S',  value: countdown.seconds },
  ];

  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {units.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center gap-0.5">
          <span className="font-black text-sm tabular w-8 text-center rounded-lg px-1.5 py-1"
            style={{ color: 'var(--accent-gold)', background: 'var(--accent-gold-soft)',
              border: '1px solid var(--border-gold)' }}>
            {String(value).padStart(2, '0')}
          </span>
          <span className="text-[8px] font-semibold tracking-widest"
            style={{ color: 'var(--text-muted)' }}>{label}</span>
        </div>
      ))}
    </div>
  );
}
