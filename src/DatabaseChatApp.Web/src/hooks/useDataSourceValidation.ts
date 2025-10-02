import { useState, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useValidateFile, useValidateFilesBatch, DataSourceValidationResult } from "../api/data-sources";

export type UseDataSourceValidationReturn = {
  validateFile: (fileId: string) => Promise<DataSourceValidationResult>;
  validateFilesBatch: (fileIds: string[]) => Promise<DataSourceValidationResult[]>;
  validatingFiles: Set<string>;
  isValidating: (fileId: string) => boolean;
  isAnyValidating: boolean;
  validationResults: Map<string, DataSourceValidationResult>;
  getValidationResult: (fileId: string) => DataSourceValidationResult | undefined;
  clearValidationResult: (fileId: string) => void;
  clearAllValidationResults: () => void;
};

export const useDataSourceValidation = (): UseDataSourceValidationReturn => {
  const [validatingFiles, setValidatingFiles] = useState<Set<string>>(new Set());
  const [validationResults, setValidationResults] = useState<Map<string, DataSourceValidationResult>>(new Map());
  
  const queryClient = useQueryClient();
  
  const validateFileMutation = useValidateFile();
  const validateFilesBatchMutation = useValidateFilesBatch();

  // Single file validation
  const validateFile = useCallback(async (fileId: string): Promise<DataSourceValidationResult> => {
    setValidatingFiles(prev => new Set([...prev, fileId]));
    
    try {
      const result = await validateFileMutation.mutateAsync(fileId);
      
      // Store result in local state
      setValidationResults(prev => new Map([...prev, [fileId, result]]));
      
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["datasources"] });
      
      return result;
    } catch (error) {
      // Create error result for consistency
      const errorResult: DataSourceValidationResult = {
        isHealthy: false,
        healthStatus: "Error",
        validationMessage: error instanceof Error ? error.message : "Validation failed",
        validationErrors: [error instanceof Error ? error.message : "Unknown error"],
        validationWarnings: [],
        validatedAt: new Date().toISOString(),
        validationDuration: "0",
      };
      
      setValidationResults(prev => new Map([...prev, [fileId, errorResult]]));
      throw error;
    } finally {
      setValidatingFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(fileId);
        return newSet;
      });
    }
  }, [validateFileMutation, queryClient]);

  // Batch file validation
  const validateFilesBatch = useCallback(async (fileIds: string[]): Promise<DataSourceValidationResult[]> => {
    // Mark all files as validating
    setValidatingFiles(prev => new Set([...prev, ...fileIds]));
    
    try {
      const results = await validateFilesBatchMutation.mutateAsync(fileIds);
      
      // Store results in local state
      setValidationResults(prev => {
        const newMap = new Map(prev);
        fileIds.forEach((fileId, index) => {
          if (results[index]) {
            newMap.set(fileId, results[index]);
          }
        });
        return newMap;
      });
      
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["datasources"] });
      
      return results;
    } catch (error) {
      // Create error results for all files
      const errorResults: DataSourceValidationResult[] = fileIds.map(() => ({
        isHealthy: false,
        healthStatus: "Error",
        validationMessage: error instanceof Error ? error.message : "Validation failed",
        validationErrors: [error instanceof Error ? error.message : "Unknown error"],
        validationWarnings: [],
        validatedAt: new Date().toISOString(),
        validationDuration: "0",
      }));
      
      setValidationResults(prev => {
        const newMap = new Map(prev);
        fileIds.forEach((fileId, index) => {
          newMap.set(fileId, errorResults[index]);
        });
        return newMap;
      });
      
      throw error;
    } finally {
      setValidatingFiles(prev => {
        const newSet = new Set(prev);
        fileIds.forEach(fileId => newSet.delete(fileId));
        return newSet;
      });
    }
  }, [validateFilesBatchMutation, queryClient]);

  // Helper functions
  const isValidating = useCallback((fileId: string): boolean => {
    return validatingFiles.has(fileId);
  }, [validatingFiles]);

  const isAnyValidating = validatingFiles.size > 0;

  const getValidationResult = useCallback((fileId: string): DataSourceValidationResult | undefined => {
    return validationResults.get(fileId);
  }, [validationResults]);

  const clearValidationResult = useCallback((fileId: string) => {
    setValidationResults(prev => {
      const newMap = new Map(prev);
      newMap.delete(fileId);
      return newMap;
    });
  }, []);

  const clearAllValidationResults = useCallback(() => {
    setValidationResults(new Map());
  }, []);

  return {
    validateFile,
    validateFilesBatch,
    validatingFiles,
    isValidating,
    isAnyValidating,
    validationResults,
    getValidationResult,
    clearValidationResult,
    clearAllValidationResults,
  };
};