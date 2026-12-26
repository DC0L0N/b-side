import type { VaultSettings } from '../../core/storage/types';

export const REMINDER_EDIT_THRESHOLD = 25;
export const REMINDER_DAYS = 7;
export const SNOOZE_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

export type BackupReminderReason = 'edits' | 'days';

/**
 * Hybrid reminder: show after 25 unbacked edits, or 7 days after the first unbacked edit,
 * whichever comes first — unless snoozed ("Later" hides it for 3 days).
 */
export function getBackupReminderReason(
  settings: VaultSettings,
  promptCount: number,
  nowMs: number = Date.now(),
): BackupReminderReason | null {
  if (promptCount === 0) return null;
  const edits = settings.editsSinceBackup ?? 0;
  if (edits === 0) return null;

  if (settings.backupSnoozedUntil) {
    const until = Date.parse(settings.backupSnoozedUntil);
    if (Number.isFinite(until) && nowMs < until) return null;
  }

  if (edits >= REMINDER_EDIT_THRESHOLD) return 'edits';

  if (settings.pendingEditsSince) {
    const since = Date.parse(settings.pendingEditsSince);
    if (Number.isFinite(since) && nowMs - since >= REMINDER_DAYS * DAY_MS) return 'days';
  }
  return null;
}

export function withRecordedEdit(settings: VaultSettings, nowIso: string): VaultSettings {
  return {
    ...settings,
    editsSinceBackup: (settings.editsSinceBackup ?? 0) + 1,
    pendingEditsSince: settings.pendingEditsSince ?? nowIso,
  };
}

export function withBackupCompleted(settings: VaultSettings, nowIso: string): VaultSettings {
  return {
    ...settings,
    hasExportedBackup: true,
    lastBackupAt: nowIso,
    editsSinceBackup: 0,
    pendingEditsSince: undefined,
    backupSnoozedUntil: undefined,
  };
}

export function withReminderSnoozed(settings: VaultSettings, nowMs: number = Date.now()): VaultSettings {
  return {
    ...settings,
    backupSnoozedUntil: new Date(nowMs + SNOOZE_DAYS * DAY_MS).toISOString(),
  };
}

/** Whole days elapsed since an ISO timestamp (floored), or null. */
export function daysSince(iso: string | undefined, nowMs: number = Date.now()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((nowMs - t) / DAY_MS));
}
