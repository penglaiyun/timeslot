import { useState, useEffect, useCallback, useRef } from 'react';
import { useTimeEntries } from './useTimeEntries';
import { formatTimerDisplay, getElapsedSeconds } from '../utils/time';

export function useTimer() {
  const { activeEntry, startEntry, stopActiveEntry } = useTimeEntries();
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const intervalRef = useRef<number | null>(null);

  // Start the ticking interval whenever there's an active entry
  useEffect(() => {
    if (activeEntry) {
      // Calculate initial elapsed time
      setElapsedSeconds(getElapsedSeconds(activeEntry.startTime));

      // Start interval - update every second
      intervalRef.current = window.setInterval(() => {
        setElapsedSeconds(getElapsedSeconds(activeEntry.startTime));
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [activeEntry?.id]); // Re-run when active entry changes (new one started)

  // Format for display
  const displayTime = formatTimerDisplay(elapsedSeconds);

  const start = useCallback(async (projectId: string) => {
    await startEntry(projectId);
  }, [startEntry]);

  const pause = useCallback(async () => {
    await stopActiveEntry();
  }, [stopActiveEntry]);

  const isRunning = activeEntry !== null;
  const activeProjectId = activeEntry?.projectId ?? null;

  return {
    isRunning,
    activeEntry,
    activeProjectId,
    elapsedSeconds,
    displayTime,
    start,
    pause,
  };
}
