import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  useUpdateTags, 
  useUpdateDescription, 
  useGetAvailableTags 
} from "../api/data-sources";

export type UseDataSourceTagsReturn = {
  updateTags: (fileId: string, tags: string[]) => Promise<void>;
  updateDescription: (fileId: string, description: string) => Promise<void>;
  updatingTags: Set<string>;
  updatingDescriptions: Set<string>;
  isUpdatingTags: (fileId: string) => boolean;
  isUpdatingDescription: (fileId: string) => boolean;
  isAnyUpdating: boolean;
  availableTags: string[];
  availableTagsLoading: boolean;
  availableTagsError: Error | null;
  refetchAvailableTags: () => void;
  addLocalTag: (tag: string) => void;
  removeLocalTag: (tag: string) => void;
  localTags: string[];
};

export const useDataSourceTags = (): UseDataSourceTagsReturn => {
  const [updatingTags, setUpdatingTags] = useState<Set<string>>(new Set());
  const [updatingDescriptions, setUpdatingDescriptions] = useState<Set<string>>(new Set());
  const [localTags, setLocalTags] = useState<string[]>([]);
  
  const queryClient = useQueryClient();
  
  const updateTagsMutation = useUpdateTags();
  const updateDescriptionMutation = useUpdateDescription();
  
  const {
    data: availableTags = [],
    isLoading: availableTagsLoading,
    error: availableTagsError,
    refetch: refetchAvailableTags,
  } = useGetAvailableTags();

  // Update file tags
  const updateTags = useCallback(async (fileId: string, tags: string[]): Promise<void> => {
    setUpdatingTags(prev => new Set([...prev, fileId]));
    
    try {
      await updateTagsMutation.mutateAsync({ fileId, tags });
      
      // Add any new tags to local tags for autocomplete
      const newTags = tags.filter(tag => !availableTags.includes(tag) && !localTags.includes(tag));
      if (newTags.length > 0) {
        setLocalTags(prev => [...prev, ...newTags]);
      }
      
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["datasources"] });
      queryClient.invalidateQueries({ queryKey: ["datasources", "tags"] });
    } finally {
      setUpdatingTags(prev => {
        const newSet = new Set(prev);
        newSet.delete(fileId);
        return newSet;
      });
    }
  }, [updateTagsMutation, queryClient, availableTags, localTags]);

  // Update file description
  const updateDescription = useCallback(async (fileId: string, description: string): Promise<void> => {
    setUpdatingDescriptions(prev => new Set([...prev, fileId]));
    
    try {
      await updateDescriptionMutation.mutateAsync({ fileId, description });
      
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["datasources"] });
    } finally {
      setUpdatingDescriptions(prev => {
        const newSet = new Set(prev);
        newSet.delete(fileId);
        return newSet;
      });
    }
  }, [updateDescriptionMutation, queryClient]);

  // Helper functions
  const isUpdatingTags = useCallback((fileId: string): boolean => {
    return updatingTags.has(fileId);
  }, [updatingTags]);

  const isUpdatingDescription = useCallback((fileId: string): boolean => {
    return updatingDescriptions.has(fileId);
  }, [updatingDescriptions]);

  const isAnyUpdating = updatingTags.size > 0 || updatingDescriptions.size > 0;

  // Local tag management for autocomplete
  const addLocalTag = useCallback((tag: string) => {
    if (!availableTags.includes(tag) && !localTags.includes(tag)) {
      setLocalTags(prev => [...prev, tag]);
    }
  }, [availableTags, localTags]);

  const removeLocalTag = useCallback((tag: string) => {
    setLocalTags(prev => prev.filter(t => t !== tag));
  }, []);

  // Combine available tags with local tags for autocomplete
  const allAvailableTags = [...availableTags, ...localTags].sort();

  return {
    updateTags,
    updateDescription,
    updatingTags,
    updatingDescriptions,
    isUpdatingTags,
    isUpdatingDescription,
    isAnyUpdating,
    availableTags: allAvailableTags,
    availableTagsLoading,
    availableTagsError,
    refetchAvailableTags,
    addLocalTag,
    removeLocalTag,
    localTags,
  };
};