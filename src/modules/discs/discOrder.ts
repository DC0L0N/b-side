import type { Category } from '../../core/storage/types';

/**
 * Pure immutable category reordering helper.
 * Returns the original array reference when the move is a no-op or out of bounds.
 * Re-indexes `order` sequentially (0..N-1) so exports, merges, and reloads preserve order.
 */
export function reorderCategoriesList(
  categories: Category[],
  fromIndex: number,
  toIndex: number,
  nowIso?: string,
): Category[] {
  const len = categories.length;
  if (
    len < 2 ||
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= len ||
    toIndex >= len
  ) {
    return categories;
  }

  const next = [...categories];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, nowIso ? { ...moved, updatedAt: nowIso } : moved);

  return next.map((cat, idx) => (cat.order === idx ? cat : { ...cat, order: idx }));
}

/**
 * Returns the slot index whose resting center X coordinate is closest to `pointerRelX`.
 * Because coordinates are relative to the Swiper wrapper, this is exact and flicker-free
 * in both LTR (ascending centers) and RTL (descending centers), even while auto-scrolling.
 */
export function findClosestSlotIndex(
  pointerRelX: number,
  slotRelCenters: readonly number[],
): number {
  if (slotRelCenters.length === 0) return -1;
  let bestIdx = 0;
  let bestDist = Math.abs(pointerRelX - slotRelCenters[0]);
  for (let i = 1; i < slotRelCenters.length; i++) {
    const dist = Math.abs(pointerRelX - slotRelCenters[i]);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Computes the horizontal pixel shift for a sibling disc while `fromIndex` is dragged
 * over `targetIndex`. Works identically in LTR and RTL without sign-flip branching.
 */
export function computeSiblingShiftX(
  slotIndex: number,
  fromIndex: number,
  targetIndex: number,
  slotRelCenters: readonly number[],
): number {
  if (slotIndex === fromIndex || fromIndex === targetIndex) return 0;
  if (fromIndex < targetIndex && slotIndex > fromIndex && slotIndex <= targetIndex) {
    return (slotRelCenters[slotIndex - 1] ?? 0) - (slotRelCenters[slotIndex] ?? 0);
  }
  if (fromIndex > targetIndex && slotIndex >= targetIndex && slotIndex < fromIndex) {
    return (slotRelCenters[slotIndex + 1] ?? 0) - (slotRelCenters[slotIndex] ?? 0);
  }
  return 0;
}
