import { useState, useCallback } from 'react';
import { getStoredTimezone, saveTimezone } from '../utils/timeUtils';

export function useTimezone() {
  const [timezone, setTimezoneState] = useState<string>(getStoredTimezone);

  const setTimezone = useCallback((tz: string) => {
    saveTimezone(tz);
    setTimezoneState(tz);
  }, []);

  return { timezone, setTimezone };
}
