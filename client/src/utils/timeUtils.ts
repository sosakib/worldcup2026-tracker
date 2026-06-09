import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import duration from 'dayjs/plugin/duration';

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(duration);

export { dayjs };

export const DEFAULT_TIMEZONE = 'Asia/Dhaka';
export const TIMEZONE_STORAGE_KEY = 'wc2026_timezone';

export function getStoredTimezone(): string {
  return localStorage.getItem(TIMEZONE_STORAGE_KEY) || DEFAULT_TIMEZONE;
}

export function saveTimezone(tz: string) {
  localStorage.setItem(TIMEZONE_STORAGE_KEY, tz);
}

export function formatMatchTime(utcDate: string, tz: string): string {
  return dayjs.utc(utcDate).tz(tz).format('HH:mm');
}

export function formatMatchDate(utcDate: string, tz: string): string {
  return dayjs.utc(utcDate).tz(tz).format('ddd, DD MMM YYYY');
}

export function formatMatchDateTime(utcDate: string, tz: string): string {
  return dayjs.utc(utcDate).tz(tz).format('ddd DD MMM • HH:mm');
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
