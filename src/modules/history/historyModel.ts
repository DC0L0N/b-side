import type {
  PromptHistoryMap,
  PromptItem,
  PromptRevision,
  PromptVariable,
} from '../../core/storage/types';

export const HISTORY_LIMIT = 10;

export interface RevisionComparable {
  title: string;
  description?: string;
  content: string;
  variables: PromptVariable[];
}

function variablesSignature(vars: PromptVariable[]): string {
  return JSON.stringify(
    vars.map((v) => [
      v.name,
      v.label ?? '',
      v.type,
      v.defaultValue ?? '',
      v.required,
      v.description ?? '',
      v.options ?? [],
    ]),
  );
}

/**
 * Only title, description, template text, or variable definitions count as a new revision.
 * Favorites, use counts, tags, disc, and model links never create history entries.
 */
export function hasMeaningfulChange(prev: RevisionComparable, next: RevisionComparable): boolean {
  return (
    prev.title !== next.title ||
    (prev.description ?? '') !== (next.description ?? '') ||
    prev.content !== next.content ||
    variablesSignature(prev.variables) !== variablesSignature(next.variables)
  );
}

let revisionCounter = 0;

export function createRevisionFromPrompt(prompt: PromptItem): PromptRevision {
  revisionCounter += 1;
  return {
    id: `r-${Date.now().toString(36)}-${revisionCounter}-${Math.random().toString(36).slice(2, 7)}`,
    promptId: prompt.id,
    savedAt: prompt.updatedAt,
    title: prompt.title,
    description: prompt.description,
    content: prompt.content,
    variables: prompt.variables,
  };
}

function normalizeList(list: PromptRevision[]): PromptRevision[] {
  const seen = new Set<string>();
  return list
    .filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    })
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    .slice(0, HISTORY_LIMIT);
}

/** Newest first, de-duplicated, capped at HISTORY_LIMIT. */
export function pushRevision(list: PromptRevision[], revision: PromptRevision): PromptRevision[] {
  return normalizeList([revision, ...list]);
}

export function mergeHistoryMaps(
  current: PromptHistoryMap,
  incoming: PromptHistoryMap,
): PromptHistoryMap {
  const out: PromptHistoryMap = { ...current };
  for (const [promptId, list] of Object.entries(incoming)) {
    out[promptId] = normalizeList([...(out[promptId] ?? []), ...list]);
  }
  return out;
}

/** Keeps only history for prompts that still exist (used when exporting). */
export function pruneHistoryToPrompts(
  history: PromptHistoryMap,
  promptIds: Iterable<string>,
): PromptHistoryMap {
  const keep = new Set(promptIds);
  const out: PromptHistoryMap = {};
  for (const [promptId, list] of Object.entries(history)) {
    if (keep.has(promptId) && list.length > 0) out[promptId] = normalizeList(list);
  }
  return out;
}
