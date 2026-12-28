import type { Language, PromptItem } from '../../core/storage/types';

export type PromptSortOption = 'updated' | 'most_used' | 'last_used' | 'title_asc';

export interface SortOptionDefinition {
  id: PromptSortOption;
  labelEn: string;
  labelAr: string;
  shortLabelEn: string;
  shortLabelAr: string;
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
