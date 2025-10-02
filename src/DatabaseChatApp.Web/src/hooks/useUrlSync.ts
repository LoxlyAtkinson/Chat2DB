import { useCallback, useEffect, useState } from 'react';

export interface UrlSyncState {
  tags?: string[];
  healthStatus?: string;
  fileType?: string;
  search?: string;
  activeTab?: string;
}

/**
 * Custom hook for synchronizing state with URL parameters
 * @param initialState - Initial state values
 * @returns [state, setState] tuple
 */
export function useUrlSync<T extends UrlSyncState>(initialState: T): [T, (newState: Partial<T>) => void] {
  const [state, setState] = useState<T>(() => {
    // Initialize from URL parameters
    if (typeof window === 'undefined') return initialState;
    
    const params = new URLSearchParams(window.location.search);
    const urlState: Partial<T> = {};
    
    // Parse tags from URL
    const tagsParam = params.get('tags');
    if (tagsParam) {
      (urlState as any).tags = tagsParam.split(',').filter(Boolean);
    }
    
    // Parse other parameters
    const healthStatus = params.get('healthStatus');
    if (healthStatus) {
      (urlState as any).healthStatus = healthStatus;
    }
    
    const fileType = params.get('fileType');
    if (fileType) {
      (urlState as any).fileType = fileType;
    }
    
    const search = params.get('search');
    if (search) {
      (urlState as any).search = search;
    }
    
    const activeTab = params.get('tab');
    if (activeTab) {
      (urlState as any).activeTab = activeTab;
    }
    
    return { ...initialState, ...urlState };
  });

  // Update URL when state changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const params = new URLSearchParams();
    
    // Add tags to URL
    if (state.tags && state.tags.length > 0) {
      params.set('tags', state.tags.join(','));
    }
    
    // Add other parameters
    if (state.healthStatus) {
      params.set('healthStatus', state.healthStatus);
    }
    
    if (state.fileType) {
      params.set('fileType', state.fileType);
    }
    
    if (state.search) {
      params.set('search', state.search);
    }
    
    if (state.activeTab) {
      params.set('tab', state.activeTab);
    }
    
    // Update URL without causing a page reload
    const newUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }, [state]);

  const updateState = useCallback((newState: Partial<T>) => {
    setState(prevState => ({ ...prevState, ...newState }));
  }, []);

  return [state, updateState];
}