import { describe, expect, it } from 'vitest';
import type { PromptItem, PromptRevision, VaultSettings } from '../../core/storage/types';
import {
  HISTORY_LIMIT,
  createRevisionFromPrompt,
  hasMeaningfulChange,
  mergeHistoryMaps,
  pruneHistoryToPrompts,
  pushRevision,
} from './historyModel';
import { diffStats, diffWords } from './wordDiff';
import {
  getBackupReminderReason,
  withBackupCompleted,
  withRecordedEdit,
  withReminderSnoozed,
} from '../backup/backupReminder';
import { parseAndValidateBackupJson, serializeVaultToJson } from '../../core/export/vaultExporter';
import {
  DEFAULT_ONBOARDING_CATEGORY_IDS,
  createCuratedVaultSnapshot,
  createSampleVaultSnapshot,
} from '../../core/sampleData';

const basePrompt: PromptItem = {
  id: 'p-1',
  title: 'Code Reviewer',
  description: 'Review code',
  content: 'Review {{code}} carefully',
  categoryId: null,
  tags: ['dev'],
  models: ['claude'],
  variables: [{ name: 'code', type: 'textarea', required: true }],
  isFavorite: false,
  useCount: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
};

function rev(id: string, savedAt: string): PromptRevision {
  return { id, promptId: 'p-1', savedAt, title: 't', content: 'c', variables: [] };
}

describe('prompt history model', () => {
  it('ignores non-content changes and detects title/text/variable changes', () => {
    expect(hasMeaningfulChange(basePrompt, { ...basePrompt })).toBe(false);
    expect(hasMeaningfulChange(basePrompt, { ...basePrompt, title: 'New' })).toBe(true);
    expect(hasMeaningfulChange(basePrompt, { ...basePrompt, content: 'x' })).toBe(true);
    expect(
      hasMeaningfulChange(basePrompt, {
        ...basePrompt,
        variables: [{ name: 'code', type: 'text', required: true }],
      }),
    ).toBe(true);
  });

  it('keeps newest first and caps at the history limit', () => {
    let list: PromptRevision[] = [];
    for (let i = 0; i < 14; i++) {
      list = pushRevision(list, rev(`r${i}`, `2026-01-${String(i + 1).padStart(2, '0')}`));
    }
    expect(list).toHaveLength(HISTORY_LIMIT);
    expect(list[0].id).toBe('r13');
    const snap = createRevisionFromPrompt(basePrompt);
    expect(snap.savedAt).toBe(basePrompt.updatedAt);
    expect(snap.content).toBe(basePrompt.content);
  });

  it('merges maps without duplicates and prunes deleted prompts', () => {
    const merged = mergeHistoryMaps(
      { 'p-1': [rev('a', '2026-01-01'), rev('b', '2026-01-02')] },
      { 'p-1': [rev('b', '2026-01-02'), rev('c', '2026-01-03')], 'p-2': [rev('d', '2026-01-01')] },
    );
    expect(merged['p-1'].map((r) => r.id)).toEqual(['c', 'b', 'a']);
    expect(Object.keys(pruneHistoryToPrompts(merged, ['p-1']))).toEqual(['p-1']);
  });
});

describe('word diff', () => {
  it('marks removed and added words (Latin and Arabic)', () => {
    const segs = diffWords('Review the code carefully', 'Review the React code');
    expect(segs.filter((s) => s.type === 'del').map((s) => s.text.trim())).toContain('carefully');
    expect(segs.filter((s) => s.type === 'add').map((s) => s.text.trim())).toContain('React');
    expect(diffStats(diffWords('راجع الكود بعناية', 'راجع الكود بسرعة'))).toEqual({ added: 1, removed: 1 });
    expect(diffWords('same text', 'same text')).toEqual([{ type: 'same', text: 'same text' }]);
  });
});

describe('backup reminder', () => {
  const settings: VaultSettings = {
    language: 'en',
    themePreference: 'light',
    viewMode: 'cards',
    hasExportedBackup: false,
    usedModelIds: [],
  };
  const t0 = Date.parse('2026-03-01T00:00:00.000Z');
  const day = 86_400_000;

  it('triggers after 25 edits or 7 days, respects snooze, resets on backup', () => {
    expect(getBackupReminderReason(settings, 3, t0)).toBeNull();

    let s = withRecordedEdit(settings, new Date(t0).toISOString());
    expect(getBackupReminderReason(s, 3, t0 + day)).toBeNull();
    expect(getBackupReminderReason(s, 3, t0 + 7 * day)).toBe('days');
    expect(getBackupReminderReason(s, 0, t0 + 7 * day)).toBeNull();

    for (let i = 0; i < 24; i++) s = withRecordedEdit(s, new Date(t0).toISOString());
    expect(getBackupReminderReason(s, 3, t0 + day)).toBe('edits');

    const snoozed = withReminderSnoozed(s, t0 + day);
    expect(getBackupReminderReason(snoozed, 3, t0 + 2 * day)).toBeNull();
    expect(getBackupReminderReason(snoozed, 3, t0 + 4.5 * day)).toBe('edits');

    const backed = withBackupCompleted(s, new Date(t0 + day).toISOString());
    expect(backed.editsSinceBackup).toBe(0);
    expect(getBackupReminderReason(backed, 3, t0 + 30 * day)).toBeNull();
  });
});

describe('backup file with history', () => {
  it('round-trips history and stays compatible with history-less backups', () => {
    const vault = createSampleVaultSnapshot('en', 'light');
    const pid = vault.prompts[0].id;
    const history = { [pid]: [{ ...rev('r1', '2026-01-01'), promptId: pid }], 'ghost-id': [rev('g', '2026-01-01')] };

    const parsed = parseAndValidateBackupJson(serializeVaultToJson(vault, history), vault);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(Object.keys(parsed.history ?? {})).toEqual([pid]);
      expect(parsed.stats.revisions).toBe(1);
      expect('history' in parsed.snapshot).toBe(false);
    }

    const legacy = parseAndValidateBackupJson(serializeVaultToJson(vault), vault);
    expect(legacy.ok).toBe(true);
    if (legacy.ok) expect(legacy.history).toBeUndefined();
  });

  it('creates curated onboarding snapshot for default 3 discs and empty start', () => {
    const curated = createCuratedVaultSnapshot(DEFAULT_ONBOARDING_CATEGORY_IDS, 'ar', 'light');
    expect(curated.categories.map((c) => c.name)).toEqual(['Coding', 'Writing', 'Design']);
    expect(curated.categories.map((c) => c.order)).toEqual([0, 1, 2]);
    expect(
      curated.prompts.every((p) =>
        ['cat-coding', 'cat-writing', 'cat-design'].includes(p.categoryId ?? ''),
      ),
    ).toBe(true);

    const empty = createCuratedVaultSnapshot([], 'en', 'light');
    expect(empty.categories).toHaveLength(0);
    expect(empty.prompts).toHaveLength(0);
  });
});
