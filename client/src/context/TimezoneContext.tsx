import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  detectUserTimezone,
  isValidTimezone,
  formatTimezoneLabel,
  TIMEZONE_STORAGE_KEY,
  TIMEZONE_MANUAL_KEY,
} from '../lib/timezone';

interface TimezoneContextType {
  /** Active IANA timezone all match times render in */
  timezone: string;
  /** Human label, e.g. "New York (GMT-5)" */
  timezoneLabel: string;
  /** True when following the browser's detected zone (no manual override) */
  isAuto: boolean;
  /** Manual override from the dropdown — persists and stops auto-updates */
  setTimezone: (tz: string) => void;
  /** Clear the override and re-detect from the browser */
  resetToAuto: () => void;
}

const TimezoneContext = createContext<TimezoneContextType | null>(null);

function initialTimezone(): string {
  const saved = localStorage.getItem(TIMEZONE_STORAGE_KEY);
  if (saved && isValidTimezone(saved)) return saved;
  // First visit (or corrupted value) — auto-detect
  localStorage.removeItem(TIMEZONE_MANUAL_KEY);
  const detected = detectUserTimezone();
  localStorage.setItem(TIMEZONE_STORAGE_KEY, detected);
  return detected;
}

export function TimezoneProvider({ children }: { children: ReactNode }) {
  const [timezone, setTimezoneState] = useState<string>(initialTimezone);
  const [isAuto, setIsAuto] = useState<boolean>(
    () => !localStorage.getItem(TIMEZONE_MANUAL_KEY)
  );

  const setTimezone = useCallback((tz: string) => {
    if (!isValidTimezone(tz)) return;
    localStorage.setItem(TIMEZONE_STORAGE_KEY, tz);
    localStorage.setItem(TIMEZONE_MANUAL_KEY, 'true');
    setTimezoneState(tz);
    setIsAuto(false);
  }, []);

  const resetToAuto = useCallback(() => {
    localStorage.removeItem(TIMEZONE_MANUAL_KEY);
    const detected = detectUserTimezone();
    localStorage.setItem(TIMEZONE_STORAGE_KEY, detected);
    setTimezoneState(detected);
    setIsAuto(true);
  }, []);

  // Travelers: while in auto mode, re-check the device zone every 5 minutes
  useEffect(() => {
    if (!isAuto) return;
    const id = setInterval(() => {
      const current = detectUserTimezone();
      setTimezoneState(prev => {
        if (current === prev) return prev;
        localStorage.setItem(TIMEZONE_STORAGE_KEY, current);
        return current;
      });
    }, 300_000);
    return () => clearInterval(id);
  }, [isAuto]);

  return (
    <TimezoneContext.Provider
      value={{
        timezone,
        timezoneLabel: formatTimezoneLabel(timezone),
        isAuto,
        setTimezone,
        resetToAuto,
      }}
    >
      {children}
    </TimezoneContext.Provider>
  );
}

export function useTimezoneContext(): TimezoneContextType {
  const ctx = useContext(TimezoneContext);
  if (!ctx) throw new Error('useTimezoneContext must be used within TimezoneProvider');
  return ctx;
}
