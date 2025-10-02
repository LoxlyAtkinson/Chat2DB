import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { DataFileDescriptor } from "../api/data-sources";

export type FilterOptions = {
  searchTerm: string;
  selectedTags: string[];
  healthStatus: string[];
  fileTypes: string[];
};

export type UseDataSourceFiltersEnhancedProps = {
  files: DataFileDescriptor[];
  initialFilters?: Partial<FilterOptions>;
  enableUrlSync?: boolean;
  debounceMs?: number;
};

export type UseDataSourceFiltersEnhancedReturn = {
  filters: FilterOptions;
  debouncedFilters: FilterOptions;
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
  isSearching: boolean;
};

const defaultFilters: FilterOptions = {
  searchTerm: "",
  selectedTags: [],
  healthStatus: [],
  fileTypes: [],
};

// Parse query params to filters
const parseQueryParams = (searchParams: URLSearchParams): Partial<FilterOptions> => {
  const filters: Partial<FilterOptions> = {};
  
  const search = searchParams.get("search");
  if (search) filters.searchTerm = search;
  
  const tags = searchParams.getAll("tags");
  if (tags.length > 0) filters.selectedTags = tags;
  
  const health = searchParams.getAll("health");
  if (health.length > 0) filters.healthStatus = health;
  
  const types = searchParams.getAll("types");
  if (types.length > 0) filters.fileTypes = types;
  
  return filters;
};

// Convert filters to query params
const filtersToQueryParams = (filters: FilterOptions): URLSearchParams => {
  const params = new URLSearchParams();
  
  if (filters.searchTerm) {
    params.set("search", filters.searchTerm);
  }
  
  filters.selectedTags.forEach(tag => {
    params.append("tags", tag);
  });
  
  filters.healthStatus.forEach(status => {
    params.append("health", status);
  });
  
  filters.fileTypes.forEach(type => {
    params.append("types", type);
  });
  
  return params;
};

export const useDataSourceFiltersEnhanced = ({
  files,
  initialFilters = {},
  enableUrlSync = true,
  debounceMs = 300,
}: UseDataSourceFiltersEnhancedProps): UseDataSourceFiltersEnhancedReturn => {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Initialize filters from URL params if enabled, otherwise use initial filters
  const getInitialFilters = (): FilterOptions => {
    if (enableUrlSync) {
      const urlFilters = parseQueryParams(searchParams);
      return { ...defaultFilters, ...urlFilters, ...initialFilters };
    }
    return { ...defaultFilters, ...initialFilters };
  };

  const [filters, setFilters] = useState<FilterOptions>(getInitialFilters);
  const [debouncedFilters, setDebouncedFilters] = useState<FilterOptions>(filters);
  const [isSearching, setIsSearching] = useState(false);
  
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();

  // Debounce filter updates
  useEffect(() => {
    setIsSearching(true);
    
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      setDebouncedFilters(filters);
      setIsSearching(false);
    }, debounceMs);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [filters, debounceMs]);

  // Sync filters to URL params
  useEffect(() => {
    if (enableUrlSync) {
      const params = filtersToQueryParams(debouncedFilters);
      setSearchParams(params, { replace: true });
    }
  }, [debouncedFilters, enableUrlSync, setSearchParams]);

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

  // Filter files based on debounced filter state
  const filteredFiles = useMemo(() => {
    return files.filter((file) => {
      // Search term filter (name and path)
      if (debouncedFilters.searchTerm) {
        const searchLower = debouncedFilters.searchTerm.toLowerCase();
        const nameMatch = file.name.toLowerCase().includes(searchLower);
        const pathMatch = file.fullPath.toLowerCase().includes(searchLower);
        if (!nameMatch && !pathMatch) return false;
      }

      // Tags filter
      if (debouncedFilters.selectedTags.length > 0) {
        const fileTags = file.tags || [];
        const hasMatchingTag = debouncedFilters.selectedTags.some((tag) =>
          fileTags.includes(tag)
        );
        if (!hasMatchingTag) return false;
      }

      // Health status filter
      if (debouncedFilters.healthStatus.length > 0) {
        if (!debouncedFilters.healthStatus.includes(file.healthStatus)) return false;
      }

      // File type filter
      if (debouncedFilters.fileTypes.length > 0) {
        if (!debouncedFilters.fileTypes.includes(file.fileType)) return false;
      }

      return true;
    });
  }, [files, debouncedFilters]);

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
      debouncedFilters.searchTerm !== "" ||
      debouncedFilters.selectedTags.length > 0 ||
      debouncedFilters.healthStatus.length > 0 ||
      debouncedFilters.fileTypes.length > 0
    );
  }, [debouncedFilters]);

  return {
    filters,
    debouncedFilters,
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
    isSearching,
  };
};