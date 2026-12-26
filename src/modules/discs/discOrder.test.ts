import { describe, expect, it } from 'vitest';
import type { Category } from '../../core/storage/types';
import {
  computeSiblingShiftX,
  findClosestSlotIndex,
  reorderCategoriesList,
} from './discOrder';

function makeCat(id: string, order: number): Category {
  return {
    id,
    name: id.toUpperCase(),
    order,
    discConfig: {
      mode: 'artwork',
      presetId: 'art-koi',
      zoom: 1,
      rotation: 0,
      panX: 0,
      panY: 0,
      scratches: 15,
      silkscreenMatte: 18,
      sheen: 28,
      showRetroMetadata: true,
      catalogTitle: id.toUpperCase(),
      catalogNo: `BS-0${order + 1}`,
    },
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('discOrder helpers', () => {
  it('reorders categories forward and backward and re-indexes order 0..N-1', () => {
    const initial = [makeCat('a', 0), makeCat('b', 1), makeCat('c', 2), makeCat('d', 3)];

    const forward = reorderCategoriesList(initial, 0, 2, '2026-02-01T00:00:00.000Z');
    expect(forward.map((c) => c.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(forward.map((c) => c.order)).toEqual([0, 1, 2, 3]);
    expect(forward[2].updatedAt).toBe('2026-02-01T00:00:00.000Z');
    // Original list stays untouched
    expect(initial.map((c) => c.id)).toEqual(['a', 'b', 'c', 'd']);

    const backward = reorderCategoriesList(forward, 3, 1);
    expect(backward.map((c) => c.id)).toEqual(['b', 'd', 'c', 'a']);
    expect(backward.map((c) => c.order)).toEqual([0, 1, 2, 3]);
  });

  it('returns the exact same reference on no-op or out-of-bounds moves', () => {
    const list = [makeCat('a', 0), makeCat('b', 1)];
    expect(reorderCategoriesList(list, 1, 1)).toBe(list);
    expect(reorderCategoriesList(list, -1, 1)).toBe(list);
    expect(reorderCategoriesList(list, 0, 5)).toBe(list);
    expect(reorderCategoriesList([makeCat('only', 0)], 0, 0)).toHaveLength(1);
  });

  it('finds closest slot and sibling shift identically in LTR and RTL', () => {
    // LTR resting centers (200px spacing)
    const ltr = [100, 300, 500, 700];
    expect(findClosestSlotIndex(480, ltr)).toBe(2);
    expect(findClosestSlotIndex(80, ltr)).toBe(0);
    // Dragging index 1 -> 3 shifts indices 2 and 3 left by 200px
    expect(computeSiblingShiftX(0, 1, 3, ltr)).toBe(0);
    expect(computeSiblingShiftX(2, 1, 3, ltr)).toBe(-200);
    expect(computeSiblingShiftX(3, 1, 3, ltr)).toBe(-200);

    // RTL resting centers (descending 200px spacing)
    const rtl = [700, 500, 300, 100];
    expect(findClosestSlotIndex(320, rtl)).toBe(2);
    expect(findClosestSlotIndex(720, rtl)).toBe(0);
    // Dragging index 1 -> 3 shifts indices 2 and 3 RIGHT (+200px) in RTL
    expect(computeSiblingShiftX(0, 1, 3, rtl)).toBe(0);
    expect(computeSiblingShiftX(2, 1, 3, rtl)).toBe(200);
    expect(computeSiblingShiftX(3, 1, 3, rtl)).toBe(200);
    // Dragging index 3 -> 1 shifts indices 1 and 2 LEFT (-200px) in RTL
    expect(computeSiblingShiftX(1, 3, 1, rtl)).toBe(-200);
    expect(computeSiblingShiftX(2, 3, 1, rtl)).toBe(-200);
  });
});
