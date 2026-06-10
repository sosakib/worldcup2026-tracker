import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  TimezoneEntry,
  detectLocalTimezone,
  TIMEZONE_OFFSETS,
  TIMEZONE_STORAGE_KEY,
  TIMEZONE_MANUAL_KEY,
} from '../lib/timezone';

interface TimezoneContextType {
  /** Active UTC offset in minutes — all match times render in this */
  offsetMin: number;
  /** Active entry label, e.g. "UTC+06:00" */
  label: string;
  /** True when following the device's offset (no manual override) */
  isAuto: boolean;
  /** Manual override from the dropdown — persists and stops auto-updates */
  setTimezone: (entry: TimezoneEntry) => void;
  /** Clear the override and re-detect from the device */
  resetToAuto: () => void;
}

const TimezoneContext = createContext<TimezoneContextType | null>(null);

function initialEntry(): TimezoneEntry {
  const saved = localStorage.getItem(TIMEZONE_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (typeof parsed?.offset === 'number' && typeof parsed?.label === 'string') {
        return parsed as TimezoneEntry;
      }
    } catch {
      // Legacy value (IANA string) or corrupted — fall through to auto-detect
    }
  }
  localStorage.removeItem(TIMEZONE_MANUAL_KEY);
  const detected = detectLocalTimezone();
  localStorage.setItem(TIMEZONE_STORAGE_KEY, JSON.stringify(detected));
  return detected;
}

export function TimezoneProvider({ children }: { children: ReactNode }) {
  const [entry, setEntry] = useState<TimezoneEntry>(initialEntry);
  const [isAuto, setIsAuto] = useState<boolean>(
    () => !localStorage.getItem(TIMEZONE_MANUAL_KEY)
  );

  const setTimezone = useCallback((next: TimezoneEntry) => {
    if (!TIMEZONE_OFFSETS.some(t => t.offset === next.offset)) return;
    localStorage.setItem(TIMEZONE_STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(TIMEZONE_MANUAL_KEY, 'true');
    setEntry(next);
    setIsAuto(false);
  }, []);

  const resetToAuto = useCallback(() => {
    localStorage.removeItem(TIMEZONE_MANUAL_KEY);
    const detected = detectLocalTimezone();
    localStorage.setItem(TIMEZONE_STORAGE_KEY, JSON.stringify(detected));
    setEntry(detected);
    setIsAuto(true);
  }, []);

  // Travelers: while in auto mode, re-check the device offset every 5 minutes
  useEffect(() => {
    if (!isAuto) return;
    const id = setInterval(() => {
      const current = detectLocalTimezone();
      setEntry(prev => {
        if (current.offset === prev.offset) return prev;
        localStorage.setItem(TIMEZONE_STORAGE_KEY, JSON.stringify(current));
        return current;
      });
    }, 300_000);
    return () => clearInterval(id);
  }, [isAuto]);

  return (
    <TimezoneContext.Provider
      value={{
        offsetMin: entry.offset,
        label: entry.label,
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
