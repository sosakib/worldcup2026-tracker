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
      <span className="font-mono text-[10px] text-[#6b6b7b] tabular tracking-wide">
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
    <div className="flex items-center gap-1.5">
      {units.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center gap-0.5">
          <span className="font-black text-sm tabular text-[#d4af37] w-8 text-center
            bg-[rgba(212,175,55,0.08)] border border-[rgba(212,175,55,0.2)] rounded-lg px-1.5 py-1">
            {String(value).padStart(2, '0')}
          </span>
          <span className="text-[8px] font-semibold text-[#4a4a5a] tracking-widest">{label}</span>
        </div>
      ))}
    </div>
  );
}
