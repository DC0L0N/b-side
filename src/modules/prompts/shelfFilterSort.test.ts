import { describe, expect, it } from 'vitest';
import type { PromptItem } from '../../core/storage/types';
import {
  computeTagCounts,
  filterPromptsByTags,
  isValidSortOption,
  sortPrompts,
} from './shelfFilterSort';

function makePrompt(overrides: Partial<PromptItem> & { id: string; title: string }): PromptItem {
  return {
    content: 'Hello {{name}}',
    categoryId: 'cat-coding',
    tags: [],
    models: ['claude'],
    variables: [],
    isFavorite: false,
    useCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('shelfFilterSort', () => {
  const sample = [
    makePrompt({
      id: 'p1',
      title: 'Zeta Debug',
      tags: ['react', 'perf'],
      useCount: 2,
      updatedAt: '2026-01-03T00:00:00.000Z',
      lastUsedAt: '2026-02-01T00:00:00.000Z',
    }),
    makePrompt({
      id: 'p2',
      title: 'Alpha Review',
      tags: ['React', 'review'],
      useCount: 10,
      updatedAt: '2026-01-01T00:00:00.000Z',
    }),
    makePrompt({
      id: 'p3',
      title: 'Beta Security',
      tags: ['security', 'security'],
      useCount: 10,
      updatedAt: '2026-01-05T00:00:00.000Z',
      lastUsedAt: '2026-02-10T00:00:00.000Z',
    }),
  ];

  it('validates sort options strictly', () => {
    expect(isValidSortOption('updated')).toBe(true);
    expect(isValidSortOption('most_used')).toBe(true);
    expect(isValidSortOption('last_used')).toBe(true);
    expect(isValidSortOption('title_asc')).toBe(true);
    expect(isValidSortOption('random')).toBe(false);
  });

  it('computes deduplicated tag counts and retains selected zero-count tags', () => {
    const counts = computeTagCounts(sample, ['missing-tag']);
    expect(counts).toEqual([
      { tag: 'react', count: 2 },
      { tag: 'perf', count: 1 },
      { tag: 'review', count: 1 },
      { tag: 'security', count: 1 },
      { tag: 'missing-tag', count: 0 },
    ]);
  });

  it('filters prompts using case-insensitive OR semantics across selected tags', () => {
    expect(filterPromptsByTags(sample, []).map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(filterPromptsByTags(sample, ['PERF', 'security']).map((p) => p.id)).toEqual([
      'p1',
      'p3',
    ]);
    expect(filterPromptsByTags(sample, ['react']).map((p) => p.id)).toEqual(['p1', 'p2']);
  });

  it('sorts immutably by updated, most_used, last_used, and title_asc', () => {
    expect(sortPrompts(sample, 'updated', 'en').map((p) => p.id)).toEqual(['p3', 'p1', 'p2']);
    // Tie on useCount=10 breaks by newer updatedAt (p3 before p2)
    expect(sortPrompts(sample, 'most_used', 'en').map((p) => p.id)).toEqual(['p3', 'p2', 'p1']);
    // Never-used prompt (p2) sinks to the bottom
    expect(sortPrompts(sample, 'last_used', 'en').map((p) => p.id)).toEqual(['p3', 'p1', 'p2']);
    expect(sortPrompts(sample, 'title_asc', 'en').map((p) => p.id)).toEqual(['p2', 'p3', 'p1']);
    // Input untouched
    expect(sample.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
  });
});
