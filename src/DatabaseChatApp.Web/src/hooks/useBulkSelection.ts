import { useState, useCallback, useEffect } from "react";

export type UseBulkSelectionProps<T> = {
  items: T[];
  getItemId: (item: T) => string;
  initialSelection?: Set<string>;
  maxSelection?: number;
};

export type UseBulkSelectionReturn = {
  selectedIds: Set<string>;
  selectedCount: number;
  isSelected: (id: string) => boolean;
  isAllSelected: boolean;
  isPartiallySelected: boolean;
  canSelectMore: boolean;
  selectItem: (id: string) => void;
  deselectItem: (id: string) => void;
  toggleItem: (id: string) => void;
  selectAll: () => void;
  deselectAll: () => void;
  toggleAll: () => void;
  selectMultiple: (ids: string[]) => void;
  deselectMultiple: (ids: string[]) => void;
  selectRange: (startId: string, endId: string) => void;
  setSelection: (ids: Set<string>) => void;
};

export const useBulkSelection = <T>({
  items,
  getItemId,
  initialSelection = new Set(),
  maxSelection,
}: UseBulkSelectionProps<T>): UseBulkSelectionReturn => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(initialSelection);

  // Get current item IDs
  const currentItemIds = items.map(getItemId);
  const currentItemIdsSet = new Set(currentItemIds);

  // Clean up selection to remove items that are no longer in the list
  useEffect(() => {
    setSelectedIds(prev => {
      const filtered = new Set([...prev].filter(id => currentItemIdsSet.has(id)));
      return filtered.size !== prev.size ? filtered : prev;
    });
  }, [currentItemIdsSet]);

  const selectedCount = selectedIds.size;
  const totalCount = items.length;
  const isAllSelected = totalCount > 0 && selectedCount === totalCount;
  const isPartiallySelected = selectedCount > 0 && selectedCount < totalCount;
  const canSelectMore = !maxSelection || selectedCount < maxSelection;

  const isSelected = useCallback((id: string): boolean => {
    return selectedIds.has(id);
  }, [selectedIds]);

  const selectItem = useCallback((id: string) => {
    if (!currentItemIdsSet.has(id)) return;
    if (maxSelection && selectedIds.size >= maxSelection && !selectedIds.has(id)) return;

    setSelectedIds(prev => new Set([...prev, id]));
  }, [currentItemIdsSet, maxSelection, selectedIds]);

  const deselectItem = useCallback((id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      newSet.delete(id);
      return newSet;
    });
  }, []);

  const toggleItem = useCallback((id: string) => {
    if (isSelected(id)) {
      deselectItem(id);
    } else {
      selectItem(id);
    }
  }, [isSelected, deselectItem, selectItem]);

  const selectAll = useCallback(() => {
    const idsToSelect = maxSelection 
      ? currentItemIds.slice(0, maxSelection)
      : currentItemIds;
    setSelectedIds(new Set(idsToSelect));
  }, [currentItemIds, maxSelection]);

  const deselectAll = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const toggleAll = useCallback(() => {
    if (isAllSelected) {
      deselectAll();
    } else {
      selectAll();
    }
  }, [isAllSelected, deselectAll, selectAll]);

  const selectMultiple = useCallback((ids: string[]) => {
    const validIds = ids.filter(id => currentItemIdsSet.has(id));
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      const remainingCapacity = maxSelection ? maxSelection - newSet.size : Infinity;
      
      validIds.slice(0, remainingCapacity).forEach(id => newSet.add(id));
      return newSet;
    });
  }, [currentItemIdsSet, maxSelection]);

  const deselectMultiple = useCallback((ids: string[]) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      ids.forEach(id => newSet.delete(id));
      return newSet;
    });
  }, []);

  const selectRange = useCallback((startId: string, endId: string) => {
    if (!currentItemIdsSet.has(startId) || !currentItemIdsSet.has(endId)) return;

    const startIndex = currentItemIds.indexOf(startId);
    const endIndex = currentItemIds.indexOf(endId);
    
    if (startIndex === -1 || endIndex === -1) return;

    const [minIndex, maxIndex] = [Math.min(startIndex, endIndex), Math.max(startIndex, endIndex)];
    const rangeIds = currentItemIds.slice(minIndex, maxIndex + 1);
    
    selectMultiple(rangeIds);
  }, [currentItemIds, currentItemIdsSet, selectMultiple]);

  const setSelection = useCallback((ids: Set<string>) => {
    const validIds = [...ids].filter(id => currentItemIdsSet.has(id));
    const finalIds = maxSelection 
      ? validIds.slice(0, maxSelection)
      : validIds;
    setSelectedIds(new Set(finalIds));
  }, [currentItemIdsSet, maxSelection]);

  // Keyboard shortcuts support (to be used with event listeners)
  const handleKeyboardShortcuts = useCallback((event: KeyboardEvent, lastClickedId?: string) => {
    if (!lastClickedId) return;

    if (event.ctrlKey || event.metaKey) {
      // Ctrl+A: Select all
      if (event.key === 'a') {
        event.preventDefault();
        selectAll();
      }
    } else if (event.shiftKey) {
      // Shift+Click: Select range (needs to be handled in click handler with lastClickedId)
      // This is just a helper that can be used by components
    }
  }, [selectAll]);

  return {
    selectedIds,
    selectedCount,
    isSelected,
    isAllSelected,
    isPartiallySelected,
    canSelectMore,
    selectItem,
    deselectItem,
    toggleItem,
    selectAll,
    deselectAll,
    toggleAll,
    selectMultiple,
    deselectMultiple,
    selectRange,
    setSelection,
  };
};