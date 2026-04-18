import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { TimeEntry } from '../types';

export function useTimeEntries() {
  const entries = useLiveQuery(() => db.timeEntries.toArray()) ?? [];

  // Get the currently active entry (endTime is null)
  const activeEntry = entries.find(e => e.endTime === null) ?? null;

  return {
    entries,
    activeEntry,
    getByProject: (projectId: string) => entries.filter(e => e.projectId === projectId),
    getByDate: (date: string) => entries.filter(e => e.startTime.startsWith(date)),
    getByDateRange: (start: string, end: string) => entries.filter(e => {
      const day = e.startTime.slice(0, 10);
      return day >= start && day <= end;
    }),
    startEntry: async (projectId: string) => {
      // Stop any active entry first
      if (activeEntry) {
        const now = new Date().toISOString();
        const duration = Math.floor((Date.now() - new Date(activeEntry.startTime).getTime()) / 1000);
        await db.timeEntries.update(activeEntry.id, { endTime: now, duration });
      }
      // Create new entry
      const entry: TimeEntry = {
        id: crypto.randomUUID(),
        projectId,
        startTime: new Date().toISOString(),
        endTime: null,
        duration: 0,
        note: '',
        manual: false,
        createdAt: new Date().toISOString(),
      };
      await db.timeEntries.add(entry);
    },
    stopActiveEntry: async () => {
      if (!activeEntry) return;
      const now = new Date().toISOString();
      const duration = Math.floor((Date.now() - new Date(activeEntry.startTime).getTime()) / 1000);
      await db.timeEntries.update(activeEntry.id, { endTime: now, duration });
    },
    createManualEntry: async (data: { projectId: string; date: string; startTime: string; endTime: string; note: string }) => {
      const start = new Date(`${data.date}T${data.startTime}`);
      const end = new Date(`${data.date}T${data.endTime}`);
      const entry: TimeEntry = {
        id: crypto.randomUUID(),
        projectId: data.projectId,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        duration: Math.floor((end.getTime() - start.getTime()) / 1000),
        note: data.note,
        manual: true,
        createdAt: new Date().toISOString(),
      };
      await db.timeEntries.add(entry);
    },
    deleteEntry: async (id: string) => {
      await db.timeEntries.delete(id);
    },
  };
}
