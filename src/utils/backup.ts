/**
 * Data export/import utilities for Time Console backup.
 */

import { db } from '../db';
import type { Project, TimeEntry, Schedule, Settings } from '../types';

export interface BackupData {
  version: number;
  exportedAt: string;
  projects: Project[];
  timeEntries: TimeEntry[];
  schedules: Schedule[];
  settings: Settings | null;
}

const BACKUP_VERSION = 1;

/**
 * Export all data from IndexedDB into a structured BackupData object.
 */
export async function exportData(): Promise<BackupData> {
  const [projects, timeEntries, schedules, settingsList] = await Promise.all([
    db.projects.toArray(),
    db.timeEntries.toArray(),
    db.schedules.toArray(),
    db.settings.toArray(),
  ]);

  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    projects,
    timeEntries,
    schedules,
    settings: settingsList.length > 0 ? settingsList[0] : null,
  };
}

/**
 * Import data from a backup, replacing all current data.
 * Uses a transaction to ensure atomicity.
 * Returns the number of records imported per table.
 */
export async function importData(
  data: BackupData,
): Promise<{ projects: number; timeEntries: number; schedules: number }> {
  await db.transaction('rw', [db.projects, db.timeEntries, db.schedules, db.settings], async () => {
    await db.projects.clear();
    await db.timeEntries.clear();
    await db.schedules.clear();
    await db.settings.clear();

    if (data.projects.length > 0) {
      await db.projects.bulkAdd(data.projects);
    }
    if (data.timeEntries.length > 0) {
      await db.timeEntries.bulkAdd(data.timeEntries);
    }
    if (data.schedules.length > 0) {
      await db.schedules.bulkAdd(data.schedules);
    }
    if (data.settings) {
      await db.settings.add(data.settings);
    }
  });

  return {
    projects: data.projects.length,
    timeEntries: data.timeEntries.length,
    schedules: data.schedules.length,
  };
}

/**
 * Download data as a JSON file.
 * Creates a download with filename like "timeconsole-backup-2026-04-18.json".
 */
export function downloadBackup(data: BackupData): void {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `timeconsole-backup-${dateStamp}.json`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  URL.revokeObjectURL(url);
}

/**
 * Read a File object (from file input) and parse as BackupData.
 * Validates the structure before returning.
 */
export async function readBackupFile(file: File): Promise<BackupData> {
  const text = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as text'));
      }
    };

    reader.onerror = () => {
      reject(new Error(`Failed to read file: ${reader.error?.message ?? 'unknown error'}`));
    };

    reader.readAsText(file);
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('File does not contain valid JSON');
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Invalid backup file: expected an object');
  }

  const obj = parsed as Record<string, unknown>;

  if (typeof obj.version !== 'number') {
    throw new Error('Invalid backup file: missing or invalid "version" field');
  }
  if (!Array.isArray(obj.projects)) {
    throw new Error('Invalid backup file: missing or invalid "projects" field');
  }
  if (!Array.isArray(obj.timeEntries)) {
    throw new Error('Invalid backup file: missing or invalid "timeEntries" field');
  }
  if (!Array.isArray(obj.schedules)) {
    throw new Error('Invalid backup file: missing or invalid "schedules" field');
  }

  return {
    version: obj.version,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    projects: obj.projects as Project[],
    timeEntries: obj.timeEntries as TimeEntry[],
    schedules: obj.schedules as Schedule[],
    settings: (obj.settings as Settings | null) ?? null,
  };
}
