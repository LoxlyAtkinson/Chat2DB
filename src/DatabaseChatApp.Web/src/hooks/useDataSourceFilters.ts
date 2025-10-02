import { useState, useMemo, useCallback } from "react";
import { DataFileDescriptor } from "../api/data-sources";

export type FilterOptions = {
  searchTerm: string;
  selectedTags: string[];
  healthStatus: string[];
  fileTypes: string[];
};

export type UseDataSourceFiltersProps = {
  files: DataFileDescriptor[];
  initialFilters?: Partial<FilterOptions>;
};

export type UseDataSourceFiltersReturn = {
  filters: FilterOptions;
  filteredFiles: DataFileDescriptor[];
  availableTags: string[];
  availableHealthStatuses: string[];
  availableFileTypes: string[];
  updateFilters: (updates: Partial<FilterOptions>) => void;
  clearFilters: () => void;
  setSearchTerm: (term: string) => void;
  toggleTag: (tag: string) => void;
  toggleHealthStatus: (status: string) => void;
  toggleFileType: (type: string) => void;
  hasActiveFilters: boolean;
  resultCount: number;
};

const defaultFilters: FilterOptions = {
  searchTerm: "",
  selectedTags: [],
  healthStatus: [],
  fileTypes: [],
};

export const useDataSourceFilters = ({
  files,
  initialFilters = {},
}: UseDataSourceFiltersProps): UseDataSourceFiltersReturn => {
  const [filters, setFilters] = useState<FilterOptions>({
    ...defaultFilters,
    ...initialFilters,
  });

  // Extract available filter options from files
  const { availableTags, availableHealthStatuses, availableFileTypes } = useMemo(() => {
    const tags = new Set<string>();
    const healthStatuses = new Set<string>();
    const fileTypes = new Set<string>();

    files.forEach((file) => {
      // Collect tags
      file.tags?.forEach((tag) => tags.add(tag));
      
      // Collect health statuses
      if (file.healthStatus) {
        healthStatuses.add(file.healthStatus);
      }
      
      // Collect file types
      if (file.fileType) {
        fileTypes.add(file.fileType);
      }
    });

    return {
      availableTags: Array.from(tags).sort(),
      availableHealthStatuses: Array.from(healthStatuses).sort(),
      availableFileTypes: Array.from(fileTypes).sort(),
    };
  }, [files]);

  // Filter files based on current filter state
  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      // Search term filter (name and path)
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase();
        const nameMatch = file.name.toLowerCase().includes(searchLower);
        const pathMatch = file.fullPath.toLowerCase().includes(searchLower);
        if (!nameMatch && !pathMatch) return false;
      }

      // Tags filter
      if (filters.selectedTags.length > 0) {
        const fileTags = file.tags || [];
        const hasMatchingTag = filters.selectedTags.some((tag) =>
          fileTags.includes(tag)
        );
        if (!hasMatchingTag) return false;
      }

      // Health status filter
      if (filters.healthStatus.length > 0) {
        if (!filters.healthStatus.includes(file.healthStatus)) return false;
      }

      // File type filter
      if (filters.fileTypes.length > 0) {
        if (!filters.fileTypes.includes(file.fileType)) return false;
      }

      return true;
    });
  }, [files, filters]);

  // Update filters
  const updateFilters = useCallback((updates: Partial<FilterOptions>) => {
    setFilters((prev) => ({ ...prev, ...updates }));
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  // Specific filter actions
  const setSearchTerm = useCallback((searchTerm: string) => {
    updateFilters({ searchTerm });
  }, [updateFilters]);

  const toggleTag = useCallback((tag: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tag)
        ? prev.selectedTags.filter((t) => t !== tag)
        : [...prev.selectedTags, tag],
    }));
  }, []);

  const toggleHealthStatus = useCallback((status: string) => {
    setFilters((prev) => ({
      ...prev,
      healthStatus: prev.healthStatus.includes(status)
        ? prev.healthStatus.filter((s) => s !== status)
        : [...prev.healthStatus, status],
    }));
  }, []);

  const toggleFileType = useCallback((type: string) => {
    setFilters((prev) => ({
      ...prev,
      fileTypes: prev.fileTypes.includes(type)
        ? prev.fileTypes.filter((t) => t !== type)
        : [...prev.fileTypes, type],
    }));
  }, []);

  // Check if any filters are active
  const hasActiveFilters = useMemo(() => {
    return (
      filters.searchTerm !== "" ||
      filters.selectedTags.length > 0 ||
      filters.healthStatus.length > 0 ||
      filters.fileTypes.length > 0
    );
  }, [filters]);

  return {
    filters,
    filteredFiles,
    availableTags,
    availableHealthStatuses,
    availableFileTypes,
    updateFilters,
    clearFilters,
    setSearchTerm,
    toggleTag,
    toggleHealthStatus,
    toggleFileType,
    hasActiveFilters,
    resultCount: filteredFiles.length,
  };
};