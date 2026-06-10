import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import duration from 'dayjs/plugin/duration';

dayjs.extend(utc);
dayjs.extend(duration);

export { dayjs };

/**
 * All formatting is offset-based: dayjs.utc(date).utcOffset(minutes).
 * The offset comes from TimezoneContext (auto-detected or user-selected).
 */

/** "ddd DD MMM • HH:mm" in the given UTC offset */
export function formatMatchDateTime(utcDate: string, offsetMin: number): string {
  return dayjs.utc(utcDate).utcOffset(offsetMin).format('ddd DD MMM • HH:mm');
}

/** 24-hour kickoff time, e.g. "01:00" — small corner display */
export function format24h(utcDate: string, offsetMin: number): string {
  return dayjs.utc(utcDate).utcOffset(offsetMin).format('HH:mm');
}

/** 12-hour kickoff time with meridiem, e.g. { time: "1:00", meridiem: "AM" } */
export function format12h(utcDate: string, offsetMin: number): { time: string; meridiem: string } {
  const d = dayjs.utc(utcDate).utcOffset(offsetMin);
  return { time: d.format('h:mm'), meridiem: d.format('A') };
}

/** Stable per-day key for grouping, e.g. "2026-06-12" (in the given offset) */
export function localDateKey(utcDate: string, offsetMin: number): string {
  return dayjs.utc(utcDate).utcOffset(offsetMin).format('YYYY-MM-DD');
}

/** "FRIDAY, JUNE 12, 2026"-style header label */
export function localDateLabel(utcDate: string, offsetMin: number): string {
  return dayjs.utc(utcDate).utcOffset(offsetMin).format('dddd, D MMMM YYYY').toUpperCase();
}

/** "Sun, Jun 14" — story export date line */
export function shortDate(utcDate: string, offsetMin: number): string {
  return dayjs.utc(utcDate).utcOffset(offsetMin).format('ddd, MMM D');
}

export function getCountdown(targetDate: string | Date): {
  days: number; hours: number; minutes: number; seconds: number; total: number;
} {
  const diff = new Date(targetDate).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 };
  const d = dayjs.duration(diff, 'ms');
  return {
    days: Math.floor(d.asDays()),
    hours: d.hours(),
    minutes: d.minutes(),
    seconds: d.seconds(),
    total: diff,
  };
}
