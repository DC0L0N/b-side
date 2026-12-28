import type { Language, PromptItem } from '../../core/storage/types';

export type PromptSortOption = 'updated' | 'most_used' | 'last_used' | 'title_asc';

export interface SortOptionDefinition {
  id: PromptSortOption;
  labelEn: string;
  labelAr: string;
  shortLabelEn: string;
  shortLabelAr: string;
}

export interface TagCountItem {
  tag: string;
  count: number;
}

export const SHELF_SORT_STORAGE_KEY = 'bside_shelf_sort_v1';

export const PROMPT_SORT_OPTIONS: readonly SortOptionDefinition[] = [
  {
    id: 'updated',
    labelEn: 'Recently updated',
    labelAr: 'آخر تعديل',
    shortLabelEn: 'Updated',
    shortLabelAr: 'آخر تعديل',
  },
  {
    id: 'most_used',
    labelEn: 'Most used',
    labelAr: 'الأكثر استخداماً',
    shortLabelEn: 'Most used',
    shortLabelAr: 'الأكثر استخداماً',
  },
  {
    id: 'last_used',
    labelEn: 'Last used',
    labelAr: 'آخر استخدام',
    shortLabelEn: 'Last used',
    shortLabelAr: 'آخر استخدام',
  },
  {
    id: 'title_asc',
    labelEn: 'Title (A–Z)',
    labelAr: 'أبجدياً (أ–ي)',
    shortLabelEn: 'A–Z',
    shortLabelAr: 'أبجدياً',
  },
];

export function isValidSortOption(value: unknown): value is PromptSortOption {
  return (
    value === 'updated' ||
    value === 'most_used' ||
    value === 'last_used' ||
    value === 'title_asc'
  );
}

export function getSavedShelfSort(): PromptSortOption {
  try {
    if (typeof window === 'undefined') return 'updated';
    const raw = window.localStorage.getItem(SHELF_SORT_STORAGE_KEY);
    return isValidSortOption(raw) ? raw : 'updated';
  } catch {
    return 'updated';
  }
}

export function saveShelfSort(option: PromptSortOption): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SHELF_SORT_STORAGE_KEY, option);
  } catch {
    // Ignore storage restrictions
  }
}

export function getSortOptionMeta(option: PromptSortOption): SortOptionDefinition {
  return PROMPT_SORT_OPTIONS.find((item) => item.id === option) ?? PROMPT_SORT_OPTIONS[0];
}

/**
 * Counts tags across the current filtered scope (prior to tag selection) so users
 * see accurate per-tag counts. Preserves already-selected tags even if count is 0
 * so they can always be deselected cleanly.
 */
export function computeTagCounts(
  prompts: readonly PromptItem[],
  selectedTags: readonly string[] = [],
): TagCountItem[] {
  const counts = new Map<string, { label: string; count: number }>();

  for (const prompt of prompts) {
    // Deduplicate tags within a single prompt so each prompt counts once per tag
    const seenInPrompt = new Set<string>();
    for (const raw of prompt.tags) {
      const clean = raw.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seenInPrompt.has(key)) continue;
      seenInPrompt.add(key);

      const existing = counts.get(key);
      if (existing) existing.count += 1;
      else counts.set(key, { label: clean, count: 1 });
    }
  }

  for (const raw of selectedTags) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!counts.has(key)) {
      counts.set(key, { label: clean, count: 0 });
    }
  }

  return Array.from(counts.values())
    .map(({ label, count }) => ({ tag: label, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * Filters prompts using OR (ANY) semantics across selected tags:
 * a prompt matches when it carries at least one of the selected tags.
 */
export function filterPromptsByTags(
  prompts: readonly PromptItem[],
  selectedTags: readonly string[],
): PromptItem[] {
  if (selectedTags.length === 0) return [...prompts];
  const wanted = new Set(selectedTags.map((t) => t.trim().toLowerCase()).filter(Boolean));
  if (wanted.size === 0) return [...prompts];

  return prompts.filter((prompt) =>
    prompt.tags.some((tag) => wanted.has(tag.trim().toLowerCase())),
  );
}

/**
 * Returns a new sorted array of prompts without mutating the input.
 * Supports Arabic & English locale-aware alphabetical ordering.
 */
export function sortPrompts(
  prompts: readonly PromptItem[],
  sortOption: PromptSortOption,
  language: Language,
): PromptItem[] {
  const list = [...prompts];
  const locale = language === 'ar' ? 'ar' : 'en';

  const compareUpdatedDesc = (a: PromptItem, b: PromptItem) =>
    b.updatedAt.localeCompare(a.updatedAt);

  switch (sortOption) {
    case 'most_used':
      return list.sort(
        (a, b) => b.useCount - a.useCount || compareUpdatedDesc(a, b),
      );
    case 'last_used':
      return list.sort((a, b) => {
        const aUsed = a.lastUsedAt ?? '';
        const bUsed = b.lastUsedAt ?? '';
        if (aUsed && !bUsed) return -1;
        if (!aUsed && bUsed) return 1;
        return bUsed.localeCompare(aUsed) || compareUpdatedDesc(a, b);
      });
    case 'title_asc':
      return list.sort((a, b) =>
        a.title.localeCompare(b.title, locale, { sensitivity: 'base', numeric: true }),
      );
    case 'updated':
    default:
      return list.sort(compareUpdatedDesc);
  }
}
