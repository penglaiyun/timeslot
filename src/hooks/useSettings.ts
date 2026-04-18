import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Settings } from '../types';

const DEFAULT_SETTINGS: Settings = {
  id: 'default',
  workDays: [1, 2, 3, 4, 5],
  dailyGoalHours: 6,
  timerReminder: true,
  lastBackupAt: null,
};

export function useSettings() {
  const settings = useLiveQuery(async () => {
    const s = await db.settings.get('default');
    return s ?? DEFAULT_SETTINGS;
  }) ?? DEFAULT_SETTINGS;

  return {
    settings,
    updateSettings: async (data: Partial<Settings>) => {
      const existing = await db.settings.get('default');
      if (existing) {
        await db.settings.update('default', data);
      } else {
        await db.settings.add({ ...DEFAULT_SETTINGS, ...data });
      }
    },
    updateLastBackup: async () => {
      const existing = await db.settings.get('default');
      if (existing) {
        await db.settings.update('default', { lastBackupAt: new Date().toISOString() });
      }
    },
  };
}
