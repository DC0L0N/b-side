import type { PromptHistoryMap, VaultSnapshot } from '../storage/types';
import { backupFileSchema } from '../validation/vaultSchema';

export interface ImportParseSuccess {
  ok: true;
  snapshot: VaultSnapshot;
  /** Optional per-prompt revision history carried by newer backups. */
  history?: PromptHistoryMap;
  stats: {
    categories: number;
    prompts: number;
    revisions: number;
    conflictingPromptIds: number;
    conflictingCategoryIds: number;
  };
}

export interface ImportParseFailure {
  ok: false;
  errors: string[];
}

export type ImportParseResult = ImportParseSuccess | ImportParseFailure;

export function serializeVaultToJson(snapshot: VaultSnapshot, history?: PromptHistoryMap): string {
  const hasHistory = history && Object.keys(history).length > 0;
  return JSON.stringify(hasHistory ? { ...snapshot, history } : snapshot, null, 2);
}

/**
 * Strictly parses and validates an uploaded JSON backup string through Zod,
 * and computes exact ID overlap counts against the current vault before any write occurs.
 */
export function parseAndValidateBackupJson(
  rawJson: string,
  currentVault: VaultSnapshot,
): ImportParseResult {
  let decoded: unknown;
  try {
    decoded = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      errors: ['Invalid JSON syntax. Please select a valid .json Prompt Vault backup file.'],
    };
  }

  const result = backupFileSchema.safeParse(decoded);
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 5)
      .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`);
    return { ok: false, errors: issues };
  }

  const { history: rawHistory, ...snapshotData } = result.data;
  const incoming = snapshotData as VaultSnapshot;
  const incomingPromptIds = new Set(incoming.prompts.map((p) => p.id));
  const history: PromptHistoryMap | undefined = rawHistory
    ? Object.fromEntries(
        Object.entries(rawHistory as PromptHistoryMap).filter(([pid]) => incomingPromptIds.has(pid)),
      )
    : undefined;
  const existingCatIds = new Set(currentVault.categories.map((c) => c.id));
  const existingPromptIds = new Set(currentVault.prompts.map((p) => p.id));

  const conflictingCategoryIds = incoming.categories.filter((c) =>
    existingCatIds.has(c.id),
  ).length;
  const conflictingPromptIds = incoming.prompts.filter((p) =>
    existingPromptIds.has(p.id),
  ).length;

  return {
    ok: true,
    snapshot: incoming,
    history,
    stats: {
      categories: incoming.categories.length,
      prompts: incoming.prompts.length,
      revisions: history
        ? Object.values(history).reduce((sum, list) => sum + list.length, 0)
        : 0,
      conflictingCategoryIds,
      conflictingPromptIds,
    },
  };
}

/**
 * Safely merges an incoming validated backup into the current vault without silent data loss.
 * - Existing items not in incoming stay untouched.
 * - Incoming items with new IDs are added; matching IDs update to the newer updatedAt timestamp.
 */
export function mergeVaultSnapshots(
  current: VaultSnapshot,
  incoming: VaultSnapshot,
): VaultSnapshot {
  const catMap = new Map(current.categories.map((c) => [c.id, c]));
  for (const cat of incoming.categories) {
    const prev = catMap.get(cat.id);
    if (!prev || cat.updatedAt >= prev.updatedAt) {
      catMap.set(cat.id, cat);
    }
  }

  const promptMap = new Map(current.prompts.map((p) => [p.id, p]));
  for (const prompt of incoming.prompts) {
    const prev = promptMap.get(prompt.id);
    if (!prev || prompt.updatedAt >= prev.updatedAt) {
      promptMap.set(prompt.id, prompt);
    }
  }

  const modelMap = new Map(current.models.map((m) => [m.id, m]));
  for (const m of incoming.models) {
    if (!modelMap.has(m.id)) modelMap.set(m.id, m);
  }

  const validCategoryIds = new Set(catMap.keys());
  const mergedPrompts = Array.from(promptMap.values()).map((p) => ({
    ...p,
    categoryId: p.categoryId && validCategoryIds.has(p.categoryId) ? p.categoryId : null,
  }));

  const mergedRecentMap = new Map(current.recent.map((r) => [r.promptId, r]));
  for (const r of incoming.recent) {
    const prev = mergedRecentMap.get(r.promptId);
    if (!prev || r.usedAt > prev.usedAt) mergedRecentMap.set(r.promptId, r);
  }

  const validPromptIds = new Set(mergedPrompts.map((p) => p.id));
  const mergedRecent = Array.from(mergedRecentMap.values())
    .filter((r) => validPromptIds.has(r.promptId))
    .sort((a, b) => b.usedAt.localeCompare(a.usedAt))
    .slice(0, 25);

  return {
    ...current,
    categories: Array.from(catMap.values()).sort((a, b) => a.order - b.order),
    prompts: mergedPrompts,
    recent: mergedRecent,
    models: Array.from(modelMap.values()),
    unlockedMilestones: {
      ...current.unlockedMilestones,
      ...incoming.unlockedMilestones,
    },
    recentVariableValues: {
      ...incoming.recentVariableValues,
      ...current.recentVariableValues,
    },
  };
}

/**
 * Generates clean, Obsidian-friendly Markdown export with frontmatter, categories,
 * variable metadata, and fenced prompt templates.
 */
export function exportVaultToMarkdown(snapshot: VaultSnapshot): string {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const catMap = new Map(snapshot.categories.map((c) => [c.id, c]));
  const modelMap = new Map(snapshot.models.map((m) => [m.id, m]));

  const lines: string[] = [
    '---',
    `title: Prompt Vault Export`,
    `exported_at: ${dateStamp}`,
    `discs: ${snapshot.categories.length}`,
    `prompts: ${snapshot.prompts.length}`,
    '---',
    '',
    `# Prompt Vault Archive (${dateStamp})`,
    '',
  ];

  for (const prompt of snapshot.prompts) {
    const cat = prompt.categoryId ? catMap.get(prompt.categoryId) : undefined;
    const pref = prompt.preferredModelId ? modelMap.get(prompt.preferredModelId) : undefined;

    lines.push(`## ${prompt.title}`);
    if (cat) lines.push(`- **Disc:** ${cat.name}`);
    if (pref) lines.push(`- **Preferred Model:** ${pref.name}`);
    if (prompt.tags.length > 0) {
      lines.push(`- **Tags:** ${prompt.tags.map((t) => `#${t}`).join(' ')}`);
    }
    if (prompt.description) lines.push(`- **Description:** ${prompt.description}`);
    if (prompt.variables.length > 0) {
      lines.push(
        `- **Variables:** ${prompt.variables
          .map((v) => `\`{{${v.name}}}\` (${v.type}${v.required ? ', required' : ''})`)
          .join(', ')}`,
      );
    }
    lines.push('', '```text', prompt.content, '```', '', '---', '');
  }

  return lines.join('\n');
}
