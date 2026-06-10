/**
 * Offset-based timezone model.
 *
 * The picker offers pure UTC offsets (every real-world offset, 40 entries) —
 * no city names, so nothing is missing or ambiguous. "Auto" follows the
 * device's current offset. All match-time math downstream is
 * dayjs.utc(date).utcOffset(minutes).
 */

export const TIMEZONE_STORAGE_KEY = 'wc2026_timezone';
export const TIMEZONE_MANUAL_KEY = 'wc2026_timezone_manual';

export interface TimezoneEntry {
  label: string;   // "UTC+06:00"
  offset: number;  // minutes east of UTC
}

export const TIMEZONE_OFFSETS: TimezoneEntry[] = [
  { label: 'UTC-12:00', offset: -720 },
  { label: 'UTC-11:00', offset: -660 },
  { label: 'UTC-10:30', offset: -630 },
  { label: 'UTC-10:00', offset: -600 },
  { label: 'UTC-09:30', offset: -570 },
  { label: 'UTC-09:00', offset: -540 },
  { label: 'UTC-08:00', offset: -480 },
  { label: 'UTC-07:00', offset: -420 },
  { label: 'UTC-06:00', offset: -360 },
  { label: 'UTC-05:00', offset: -300 },
  { label: 'UTC-04:30', offset: -270 },
  { label: 'UTC-04:00', offset: -240 },
  { label: 'UTC-03:30', offset: -210 },
  { label: 'UTC-03:00', offset: -180 },
  { label: 'UTC-02:00', offset: -120 },
  { label: 'UTC-01:00', offset: -60 },
  { label: 'UTC+00:00', offset: 0 },
  { label: 'UTC+01:00', offset: 60 },
  { label: 'UTC+02:00', offset: 120 },
  { label: 'UTC+03:00', offset: 180 },
  { label: 'UTC+03:30', offset: 210 },
  { label: 'UTC+04:00', offset: 240 },
  { label: 'UTC+04:30', offset: 270 },
  { label: 'UTC+05:00', offset: 300 },
  { label: 'UTC+05:30', offset: 330 },
  { label: 'UTC+05:45', offset: 345 },
  { label: 'UTC+06:00', offset: 360 },
  { label: 'UTC+06:30', offset: 390 },
  { label: 'UTC+07:00', offset: 420 },
  { label: 'UTC+08:00', offset: 480 },
  { label: 'UTC+08:45', offset: 525 },
  { label: 'UTC+09:00', offset: 540 },
  { label: 'UTC+09:30', offset: 570 },
  { label: 'UTC+10:00', offset: 600 },
  { label: 'UTC+10:30', offset: 630 },
  { label: 'UTC+11:00', offset: 660 },
  { label: 'UTC+12:00', offset: 720 },
  { label: 'UTC+12:45', offset: 765 },
  { label: 'UTC+13:00', offset: 780 },
  { label: 'UTC+14:00', offset: 840 },
];

/** "+06:00" — padded, for labels */
export function formatOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const h = String(Math.floor(abs / 60)).padStart(2, '0');
  const m = String(abs % 60).padStart(2, '0');
  return `${sign}${h}:${m}`;
}

/** "UTC+6" / "UTC-4:30" — compact, for inline chips */
export function formatOffsetLabel(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return m === 0 ? `UTC${sign}${h}` : `UTC${sign}${h}:${String(m).padStart(2, '0')}`;
}

/**
 * Device's current UTC offset as a TimezoneEntry. Snaps to the nearest
 * 30 minutes when the exact offset isn't in the list (it always should be).
 */
export function detectLocalTimezone(): TimezoneEntry {
  let offset = -new Date().getTimezoneOffset(); // JS sign is inverted
  let match = TIMEZONE_OFFSETS.find(t => t.offset === offset);
  if (!match) {
    offset = Math.round(offset / 30) * 30;
    match = TIMEZONE_OFFSETS.find(t => t.offset === offset);
  }
  return match || { label: `UTC${formatOffset(offset)}`, offset };
}

/**
 * 2026 host-stadium offsets by venue city, June–July (DST in the US/Canada;
 * Mexico abolished DST in 2022, so its cities stay at UTC-6).
 */
export const CITY_OFFSETS: Record<string, number> = {
  // Eastern (EDT)
  'Atlanta': -240, 'Boston': -240, 'Foxborough': -240, 'Miami Gardens': -240,
  'East Rutherford': -240, 'New York': -240, 'Philadelphia': -240, 'Toronto': -240,
  // Central (CDT)
  'Arlington': -300, 'Dallas': -300, 'Houston': -300, 'Kansas City': -300,
  // Mexico (no DST) — Guadalupe is Estadio BBVA's municipality in Monterrey
  'Mexico City': -360, 'Zapopan': -360, 'Guadalajara': -360, 'Monterrey': -360,
  'Guadalupe': -360,
  // Pacific (PDT)
  'Inglewood': -420, 'Los Angeles': -420, 'Santa Clara': -420,
  'San Francisco': -420, 'Seattle': -420, 'Vancouver': -420,
};

/** Stadium offset for a fixture's city, or null when unknown */
export function getStadiumOffset(city?: string | null): number | null {
  if (!city) return null;
  return CITY_OFFSETS[city] ?? null;
}

/** Host country per venue city (2026: USA / Mexico / Canada) */
export const CITY_COUNTRY: Record<string, string> = {
  // USA
  'Arlington': 'USA', 'Atlanta': 'USA', 'Boston': 'USA', 'Dallas': 'USA',
  'East Rutherford': 'USA', 'Foxborough': 'USA', 'Houston': 'USA',
  'Inglewood': 'USA', 'Kansas City': 'USA', 'Los Angeles': 'USA',
  'Miami Gardens': 'USA', 'New York': 'USA', 'Philadelphia': 'USA',
  'San Francisco': 'USA', 'Santa Clara': 'USA', 'Seattle': 'USA',
  // Mexico
  'Guadalajara': 'Mexico', 'Guadalupe': 'Mexico', 'Mexico City': 'Mexico',
  'Monterrey': 'Mexico', 'Zapopan': 'Mexico',
  // Canada
  'Toronto': 'Canada', 'Vancouver': 'Canada',
};

/** "Mexico City, Mexico" — city with its host country appended */
export function cityWithCountry(city?: string | null): string {
  if (!city) return '';
  const country = CITY_COUNTRY[city];
  return country ? `${city}, ${country}` : city;
}
