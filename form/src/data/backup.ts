// FORM backups. Same versioned format as earlier builds, readable in both directions.
import type {Dataset} from './types';
import {isDataset} from './types';
import type {Log} from './storage';

export interface Backup { training: Dataset; preferences: Record<string, unknown> | null; theme: string | null; exported_at: string | null }

export const buildBackup = (data: Dataset, log: Log, preferences: unknown, theme: string | null, now = Date.now()) => ({
  format: 'form-backup', version: 1, exported_at: new Date(now).toISOString(), mode: log === 'personal' ? 'personal' : 'demo',
  counts: {workouts: data.workouts.length, routines: data.routines.length}, training: data, preferences, theme
});

export function backupName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `form-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

/** A FORM backup or a bare dataset. A workout that was in progress is never imported. */
export function readBackup(value: any): Backup | null {
  const wrapped = value?.format === 'form-backup';
  if (wrapped && (!Number.isSafeInteger(value.version) || value.version > 1)) throw Error('This backup was made by a newer version of FORM.');
  const training = wrapped ? value.training : value;
  if (!isDataset(training)) { if (wrapped) throw Error('This backup doesn’t contain a valid training log.'); return null; }
  const {formSession: _, ...clean} = training;
  const p = wrapped ? value.preferences : null;
  return {training: clean as Dataset, preferences: p && typeof p === 'object' && !Array.isArray(p) ? p : null, theme: wrapped && typeof value.theme === 'string' ? value.theme : null, exported_at: wrapped ? value.exported_at ?? null : null};
}
