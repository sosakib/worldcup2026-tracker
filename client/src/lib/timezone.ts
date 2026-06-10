/**
 * Timezone detection and labeling utilities.
 * Detection uses the browser's Intl API; every helper degrades gracefully
 * on old engines or corrupted localStorage values.
 */

export const TIMEZONE_STORAGE_KEY = 'wc2026_timezone';
export const TIMEZONE_MANUAL_KEY = 'wc2026_timezone_manual';

/** Browser's IANA timezone, e.g. "America/New_York". Falls back to UTC. */
export function detectUserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz && isValidTimezone(tz) ? tz : 'UTC';
  } catch {
    return 'UTC';
  }
}

/** True if the runtime accepts the IANA name (guards hand-edited storage). */
export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Short UTC offset for a zone, e.g. "GMT+6" / "GMT-5". */
export function getTimezoneOffset(timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'shortOffset',
    }).formatToParts(new Date());
    return parts.find(p => p.type === 'timeZoneName')?.value || 'GMT';
  } catch {
    // Legacy fallback: derive from Date for the *local* zone only
    const min = -new Date().getTimezoneOffset();
    const sign = min >= 0 ? '+' : '-';
    return `GMT${sign}${Math.floor(Math.abs(min) / 60)}`;
  }
}

/** "America/New_York" → "New York (GMT-5)" */
export function formatTimezoneLabel(timezone: string): string {
  const city = timezone.split('/').pop()?.replace(/_/g, ' ') || timezone;
  return `${city} (${getTimezoneOffset(timezone)})`;
}

/** Curated list for the dropdown; detected zone is merged in dynamically. */
export const COMMON_TIMEZONES: { label: string; value: string }[] = [
  { label: 'UTC', value: 'UTC' },
  { label: 'London', value: 'Europe/London' },
  { label: 'Paris', value: 'Europe/Paris' },
  { label: 'New York', value: 'America/New_York' },
  { label: 'Chicago', value: 'America/Chicago' },
  { label: 'Denver', value: 'America/Denver' },
  { label: 'Los Angeles', value: 'America/Los_Angeles' },
  { label: 'Toronto', value: 'America/Toronto' },
  { label: 'Mexico City', value: 'America/Mexico_City' },
  { label: 'São Paulo', value: 'America/Sao_Paulo' },
  { label: 'Dubai', value: 'Asia/Dubai' },
  { label: 'Mumbai', value: 'Asia/Kolkata' },
  { label: 'Dhaka', value: 'Asia/Dhaka' },
  { label: 'Singapore', value: 'Asia/Singapore' },
  { label: 'Tokyo', value: 'Asia/Tokyo' },
  { label: 'Seoul', value: 'Asia/Seoul' },
  { label: 'Sydney', value: 'Australia/Sydney' },
  { label: 'Auckland', value: 'Pacific/Auckland' },
];
