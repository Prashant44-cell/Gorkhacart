"use client";

import { useState, useCallback, useMemo, useRef } from "react";

export interface UseListSelectionProps<T> {
  items: T[];
  getItemId: (item: T) => string;
  initialSelectedIds?: string[] | Set<string>;
}

export interface UseListSelectionReturn<T> {
  selectedIds: Set<string>;
  selectedCount: number;
  isAllSelected: boolean;
  isIndeterminate: boolean;
  isSelected: (id: string) => boolean;
  toggleSelect: (id: string, index?: number, shiftKey?: boolean) => void;
  selectOne: (id: string) => void;
  deselectOne: (id: string) => void;
  selectAll: () => void;
  deselectAll: () => void;
  toggleSelectAll: () => void;
  setSelectedIds: (ids: Set<string> | string[]) => void;
  selectedItems: T[];
}

/**
 * Universal list and table row selection hook supporting tri-state checkboxes and Shift+Click range selection.
 */
export function useListSelection<T>({
  items,
  getItemId,
  initialSelectedIds,
}: UseListSelectionProps<T>): UseListSelectionReturn<T> {
  const [selectedIds, setSelectedIdsState] = useState<Set<string>>(() => {
    if (!initialSelectedIds) return new Set<string>();
    return initialSelectedIds instanceof Set
      ? new Set(initialSelectedIds)
      : new Set(initialSelectedIds);
  });

  const lastSelectedIndexRef = useRef<number | null>(null);

  const isSelected = useCallback(
    (id: string) => selectedIds.has(id),
    [selectedIds]
  );

  const selectOne = useCallback((id: string) => {
    setSelectedIdsState((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const deselectOne = useCallback((id: string) => {
    setSelectedIdsState((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const toggleSelect = useCallback(
    (id: string, index?: number, shiftKey?: boolean) => {
      setSelectedIdsState((prev) => {
        const next = new Set(prev);
        const currentIndex = index !== undefined ? index : items.findIndex((it) => getItemId(it) === id);

        // Shift+Click range selection
        if (shiftKey && lastSelectedIndexRef.current !== null && currentIndex !== -1) {
          const start = Math.min(lastSelectedIndexRef.current, currentIndex);
          const end = Math.max(lastSelectedIndexRef.current, currentIndex);
          for (let i = start; i <= end; i++) {
            const item = items[i];
            if (item) {
              next.add(getItemId(item));
            }
          }
        } else {
          if (next.has(id)) {
            next.delete(id);
          } else {
            next.add(id);
          }
        }

        lastSelectedIndexRef.current = currentIndex !== -1 ? currentIndex : null;
        return next;
      });
    },
    [items, getItemId]
  );

  const selectAll = useCallback(() => {
    const allIds = new Set(items.map(getItemId));
    setSelectedIdsState(allIds);
  }, [items, getItemId]);

  const deselectAll = useCallback(() => {
    setSelectedIdsState(new Set());
    lastSelectedIndexRef.current = null;
  }, []);

  const isAllSelected = useMemo(() => {
    if (items.length === 0) return false;
    return items.every((item) => selectedIds.has(getItemId(item)));
  }, [items, selectedIds, getItemId]);

  const selectedCount = selectedIds.size;

  const isIndeterminate = useMemo(() => {
    if (items.length === 0 || selectedCount === 0) return false;
    const currentItemsSelected = items.filter((item) => selectedIds.has(getItemId(item))).length;
    return currentItemsSelected > 0 && currentItemsSelected < items.length;
  }, [items, selectedIds, selectedCount, getItemId]);

  const toggleSelectAll = useCallback(() => {
    if (isAllSelected) {
      deselectAll();
    } else {
      selectAll();
    }
  }, [isAllSelected, deselectAll, selectAll]);

  const setSelectedIds = useCallback((ids: Set<string> | string[]) => {
    setSelectedIdsState(ids instanceof Set ? new Set(ids) : new Set(ids));
  }, []);

  const selectedItems = useMemo(() => {
    return items.filter((item) => selectedIds.has(getItemId(item)));
  }, [items, selectedIds, getItemId]);

  return {
    selectedIds: new Set(selectedIds),
    selectedCount,
    isAllSelected,
    isIndeterminate,
    isSelected,
    toggleSelect,
    selectOne,
    deselectOne,
    selectAll,
    deselectAll,
    toggleSelectAll,
    setSelectedIds,
    selectedItems,
  };
}
