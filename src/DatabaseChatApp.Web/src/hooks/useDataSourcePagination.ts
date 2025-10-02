import { useState, useMemo, useCallback } from "react";

export type UseDataSourcePaginationProps<T> = {
  items: T[];
  pageSize?: number;
  initialPage?: number;
};

export type UseDataSourcePaginationReturn<T> = {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  paginatedItems: T[];
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  goToFirstPage: () => void;
  goToLastPage: () => void;
  setPageSize: (size: number) => void;
  pageInfo: {
    startIndex: number;
    endIndex: number;
    displayStart: number;
    displayEnd: number;
  };
};

const DEFAULT_PAGE_SIZE = 20;

export function useDataSourcePagination<T>({
  items,
  pageSize: initialPageSize = DEFAULT_PAGE_SIZE,
  initialPage = 1,
}: UseDataSourcePaginationProps<T>): UseDataSourcePaginationReturn<T> {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  // Calculate pagination values
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  
  // Ensure current page is valid
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  
  // Calculate indices
  const startIndex = (validCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  
  // Get items for current page
  const paginatedItems = useMemo(() => {
    return items.slice(startIndex, endIndex);
  }, [items, startIndex, endIndex]);

  // Navigation helpers
  const hasNextPage = validCurrentPage < totalPages;
  const hasPreviousPage = validCurrentPage > 1;

  // Navigation functions
  const goToPage = useCallback((page: number) => {
    const newPage = Math.min(Math.max(1, page), totalPages);
    setCurrentPage(newPage);
  }, [totalPages]);

  const nextPage = useCallback(() => {
    if (hasNextPage) {
      goToPage(validCurrentPage + 1);
    }
  }, [hasNextPage, goToPage, validCurrentPage]);

  const previousPage = useCallback(() => {
    if (hasPreviousPage) {
      goToPage(validCurrentPage - 1);
    }
  }, [hasPreviousPage, goToPage, validCurrentPage]);

  const goToFirstPage = useCallback(() => {
    goToPage(1);
  }, [goToPage]);

  const goToLastPage = useCallback(() => {
    goToPage(totalPages);
  }, [goToPage, totalPages]);

  const setPageSize = useCallback((size: number) => {
    const newSize = Math.max(1, size);
    setPageSizeState(newSize);
    
    // Adjust current page if necessary to maintain position
    const currentFirstItem = (validCurrentPage - 1) * pageSize;
    const newPage = Math.floor(currentFirstItem / newSize) + 1;
    setCurrentPage(newPage);
  }, [pageSize, validCurrentPage]);

  // Update current page if it becomes invalid due to items changing
  if (validCurrentPage !== currentPage) {
    setCurrentPage(validCurrentPage);
  }

  const pageInfo = {
    startIndex,
    endIndex,
    displayStart: totalItems === 0 ? 0 : startIndex + 1,
    displayEnd: endIndex,
  };

  return {
    currentPage: validCurrentPage,
    pageSize,
    totalPages,
    totalItems,
    hasNextPage,
    hasPreviousPage,
    paginatedItems,
    goToPage,
    nextPage,
    previousPage,
    goToFirstPage,
    goToLastPage,
    setPageSize,
    pageInfo,
  };
}