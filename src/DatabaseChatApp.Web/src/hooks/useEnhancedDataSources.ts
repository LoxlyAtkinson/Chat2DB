import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useFilteredScans, DataFileDescriptor } from '../api/data-sources';
import { useDebounce } from './useDebounce';
import { useUrlSync, UrlSyncState } from './useUrlSync';
import { useLocalStorage } from './useLocalStorage';

export interface DataSourceFilters extends UrlSyncState {
  tags?: string[];
  healthStatus?: string;
  fileType?: string;
  search?: string;
  activeTab?: 'scans' | 'selected';
}

export interface DataSourcePreferences {
  recentPaths: string[];
  favoriteFilters: DataSourceFilters[];
  selectedFiles: Record<string, {
    id: string;
    name: string;
    fullPath: string;
    description: string;
    selectedAt: string;
  }>;
}

/**
 * Enhanced hook for data source management with debouncing, URL sync, and persistence
 */
export function useEnhancedDataSources() {
  // URL synchronization for filters and active tab
  const [urlState, setUrlState] = useUrlSync<DataSourceFilters>({
    tags: [],
    healthStatus: '',
    fileType: '',
    search: '',
    activeTab: 'scans'
  });

  // Local storage for user preferences and selections
  const [preferences, setPreferences] = useLocalStorage<DataSourcePreferences>('dataSourcePreferences', {
    recentPaths: [],
    favoriteFilters: [],
    selectedFiles: {}
  });

  // Debounced search term
  const debouncedSearch = useDebounce(urlState.search || '', 500);

  // Enhanced filtered scans with search
  const filteredScansQuery = useFilteredScans(
    urlState.tags?.length ? urlState.tags : undefined,
    urlState.healthStatus || undefined,
    urlState.fileType || undefined
  );

  // Client-side search filtering for debounced search
  const searchFilteredFiles = useMemo(() => {
    if (!filteredScansQuery.data?.Files || !debouncedSearch) {
      return filteredScansQuery.data?.Files || [];
    }

    const searchLower = debouncedSearch.toLowerCase();
    return filteredScansQuery.data.Files.filter(file => 
      file.name.toLowerCase().includes(searchLower) ||
      file.fullPath.toLowerCase().includes(searchLower) ||
      file.fileType.toLowerCase().includes(searchLower) ||
      file.tags?.some(tag => tag.toLowerCase().includes(searchLower)) ||
      file.description?.toLowerCase().includes(searchLower)
    );
  }, [filteredScansQuery.data?.Files, debouncedSearch]);

  // Filter management functions
  const updateFilters = (newFilters: Partial<DataSourceFilters>) => {
    setUrlState(newFilters);
  };

  const clearFilters = () => {
    setUrlState({
      tags: [],
      healthStatus: '',
      fileType: '',
      search: '',
      activeTab: urlState.activeTab // Preserve active tab
    });
  };

  const saveFilterAsPreset = (name: string) => {
    const newPreset: DataSourceFilters & { name: string } = {
      ...urlState,
      name
    } as any;
    
    setPreferences(prev => ({
      ...prev,
      favoriteFilters: [...prev.favoriteFilters.slice(-9), newPreset] // Keep last 10
    }));
  };

  const loadFilterPreset = (preset: DataSourceFilters) => {
    setUrlState(preset);
  };

  // Path management
  const addRecentPath = (path: string) => {
    setPreferences(prev => ({
      ...prev,
      recentPaths: [path, ...prev.recentPaths.filter(p => p !== path)].slice(0, 10) // Keep last 10
    }));
  };

  // Selected files management with persistence
  const selectedFiles = preferences.selectedFiles;

  const toggleFileSelection = (file: DataFileDescriptor) => {
    setPreferences(prev => {
      const newSelected = { ...prev.selectedFiles };
      if (newSelected[file.id]) {
        delete newSelected[file.id];
      } else {
        newSelected[file.id] = {
          id: file.id,
          name: file.name,
          fullPath: file.fullPath,
          description: '',
          selectedAt: new Date().toISOString()
        };
      }
      return {
        ...prev,
        selectedFiles: newSelected
      };
    });
  };

  const updateFileDescription = (fileId: string, description: string) => {
    setPreferences(prev => ({
      ...prev,
      selectedFiles: {
        ...prev.selectedFiles,
        [fileId]: {
          ...prev.selectedFiles[fileId],
          description
        }
      }
    }));
  };

  const clearAllSelections = () => {
    setPreferences(prev => ({
      ...prev,
      selectedFiles: {}
    }));
  };

  // Tab management
  const setActiveTab = (tab: 'scans' | 'selected') => {
    setUrlState({ activeTab: tab });
  };

  // Analytics and insights
  const analytics = useMemo(() => {
    const totalFiles = filteredScansQuery.data?.TotalFiles || 0;
    const searchResults = searchFilteredFiles.length;
    const selectedCount = Object.keys(selectedFiles).length;
    
    const healthDistribution = searchFilteredFiles.reduce((acc, file) => {
      acc[file.healthStatus] = (acc[file.healthStatus] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const fileTypeDistribution = searchFilteredFiles.reduce((acc, file) => {
      acc[file.fileType] = (acc[file.fileType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalFiles,
      searchResults,
      selectedCount,
      healthDistribution,
      fileTypeDistribution,
      hasFilters: !!(urlState.tags?.length || urlState.healthStatus || urlState.fileType || debouncedSearch)
    };
  }, [filteredScansQuery.data, searchFilteredFiles, selectedFiles, urlState, debouncedSearch]);

  return {
    // Current state
    filters: urlState,
    files: searchFilteredFiles,
    selectedFiles,
    preferences,
    activeTab: urlState.activeTab || 'scans',
    
    // Data fetching
    isLoading: filteredScansQuery.isLoading,
    error: filteredScansQuery.error,
    refetch: filteredScansQuery.refetch,
    
    // Filter management
    updateFilters,
    clearFilters,
    saveFilterAsPreset,
    loadFilterPreset,
    
    // Path management
    recentPaths: preferences.recentPaths,
    addRecentPath,
    
    // Selection management
    toggleFileSelection,
    updateFileDescription,
    clearAllSelections,
    
    // Navigation
    setActiveTab,
    
    // Analytics
    analytics,
    
    // Debounced values
    debouncedSearch
  };
}