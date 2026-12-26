import { useCallback, useRef, useState } from 'react';
import type { PromptItem } from '../../core/storage/types';

/**
 * Manages Multi-Select state (`Select` mode, Shift+Click range selection,
 * select-all visible toggle, and Escape/clear cleanup).
 */
export function useBulkSelection(visiblePrompts: PromptItem[]) {
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const lastClickedSelectIdRef = useRef<string | null>(null);

  const exitSelectionMode = useCallback(() => {
    setSelectionMode(false);
    setSelectedIds(new Set());
    lastClickedSelectIdRef.current = null;
  }, []);

  const clearSelectedIds = useCallback(() => {
    setSelectedIds(new Set());
    lastClickedSelectIdRef.current = null;
  }, []);

  const handleToggleSelect = useCallback(
    (promptId: string, shiftKey: boolean) => {
      setSelectionMode(true);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (shiftKey && lastClickedSelectIdRef.current) {
          const startIdx = visiblePrompts.findIndex((p) => p.id === lastClickedSelectIdRef.current);
          const endIdx = visiblePrompts.findIndex((p) => p.id === promptId);
          if (startIdx >= 0 && endIdx >= 0) {
            const [lo, hi] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
            for (let i = lo; i <= hi; i++) {
              next.add(visiblePrompts[i].id);
            }
            return next;
          }
        }
        if (next.has(promptId)) next.delete(promptId);
        else next.add(promptId);
        return next;
      });
      lastClickedSelectIdRef.current = promptId;
    },
    [visiblePrompts],
  );

  const handleStartSelectWith = useCallback((promptId: string) => {
    setSelectionMode(true);
    setSelectedIds(new Set([promptId]));
    lastClickedSelectIdRef.current = promptId;
  }, []);

  const allVisibleSelected =
    visiblePrompts.length > 0 && visiblePrompts.every((p) => selectedIds.has(p.id));

  const handleToggleSelectAllVisible = useCallback(() => {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visiblePrompts.map((p) => p.id)));
    }
  }, [allVisibleSelected, visiblePrompts]);

  return {
    selectionMode,
    setSelectionMode,
    selectedIds,
    confirmBulkDelete,
    setConfirmBulkDelete,
    allVisibleSelected,
    exitSelectionMode,
    clearSelectedIds,
    handleToggleSelect,
    handleStartSelectWith,
    handleToggleSelectAllVisible,
  };
}
