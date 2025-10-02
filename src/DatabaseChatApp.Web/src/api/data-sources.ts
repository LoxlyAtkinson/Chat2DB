import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./client";

export type DataFileDescriptor = {
  id: string;
  name: string;
  fullPath: string;
  extension: string;
  fileType: string;
  sizeBytes: number;
  lastModified: string;
  tags?: string[];
  mimeType?: string;
  rowCount?: number;
  healthStatus: string;
  validationMessage?: string;
  description?: string;
  lastValidated?: string;
};

export type DataSourceScan = {
  id: string;
  rootPath: string;
  completedAt: string;
  fileCount: number;
  files: DataFileDescriptor[];
};

export type DataSourceValidationResult = {
  isHealthy: boolean;
  healthStatus: string;
  validationMessage: string;
  validationErrors: string[];
  validationWarnings: string[];
  validatedAt: string;
  validationDuration: string;
};

export type UpdateTagsRequest = {
  tags: string[];
};

export type UpdateDescriptionRequest = {
  description: string;
};

export type ValidateFilesBatchRequest = {
  fileIds: string[];
};

export const useScanDataSources = () =>
  useMutation({
    mutationFn: async (rootPath: string) => {
      const response = await api.post<DataSourceScan>("/DataSources/scan", { RootPath: rootPath });
      return response.data;
    }
  });

export const useListScans = () =>
  useQuery({
    queryKey: ["datasources", "scans"],
    queryFn: async () => {
      const response = await api.get<DataSourceScan[]>("/DataSources/scans");
      return response.data;
    },
    refetchInterval: 1000 * 60
  });

// Tag management hooks
export const useUpdateTags = () =>
  useMutation({
    mutationFn: async ({ fileId, tags }: { fileId: string; tags: string[] }) => {
      const response = await api.patch(`/DataSources/files/${fileId}/tags`, { tags });
      return response.data;
    }
  });

export const useUpdateDescription = () =>
  useMutation({
    mutationFn: async ({ fileId, description }: { fileId: string; description: string }) => {
      const response = await api.patch(`/DataSources/files/${fileId}/description`, { description });
      return response.data;
    }
  });

export const useGetFilesByTags = (tags: string[]) =>
  useQuery({
    queryKey: ["datasources", "files", "by-tags", tags],
    queryFn: async () => {
      const params = new URLSearchParams();
      tags.forEach(tag => params.append('tags', tag));
      const response = await api.get<DataFileDescriptor[]>(`/DataSources/files/by-tags?${params}`);
      return response.data;
    },
    enabled: tags.length > 0
  });

export const useGetFilesByHealthStatus = (healthStatus: string) =>
  useQuery({
    queryKey: ["datasources", "files", "by-health", healthStatus],
    queryFn: async () => {
      const response = await api.get<DataFileDescriptor[]>(`/DataSources/files/by-health/${healthStatus}`);
      return response.data;
    },
    enabled: !!healthStatus
  });

export const useGetAvailableTags = () =>
  useQuery({
    queryKey: ["datasources", "tags"],
    queryFn: async () => {
      const response = await api.get<string[]>("/DataSources/tags");
      return response.data;
    }
  });

export const useListTags = useGetAvailableTags; // Alias for compatibility

// Validation hooks
export const useValidateFile = () =>
  useMutation({
    mutationFn: async (fileId: string) => {
      const response = await api.post<DataSourceValidationResult>(`/DataSources/files/${fileId}/validate`);
      return response.data;
    }
  });

export const useValidateFiles = () =>
  useMutation({
    mutationFn: async (fileIds: string[]) => {
      const response = await api.post<DataSourceValidationResult[]>("/DataSources/files/validate", { fileIds });
      return response.data;
    }
  });

export const useValidateFilesBatch = () =>
  useMutation({
    mutationFn: async (fileIds: string[]) => {
      const response = await api.post<DataSourceValidationResult[]>("/DataSources/files/validate-batch", { fileIds });
      return response.data;
    }
  });

export const useFilteredScans = (tags?: string[], healthStatus?: string, fileType?: string) =>
  useQuery({
    queryKey: ["datasources", "scans", "filter", tags, healthStatus, fileType],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (tags && tags.length > 0) {
        tags.forEach(tag => params.append('tags', tag));
      }
      if (healthStatus) {
        params.append('healthStatus', healthStatus);
      }
      if (fileType) {
        params.append('fileType', fileType);
      }
      const response = await api.get<{TotalFiles: number, Files: DataFileDescriptor[]}>(`/DataSources/scans/filter?${params}`);
      return response.data;
    },
    enabled: !!(tags?.length || healthStatus || fileType)
  });

// DBISAM database schema scan types
export type DbisamColumnSchema = {
  name: string;
  dataType: string;
  isNullable: boolean;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  maxLength?: number;
  defaultValue?: string;
  isUnique: boolean;
  isIndexed: boolean;
};

export type DbisamForeignKeySchema = {
  constraintName: string;
  columnName: string;
  referencedTableName: string;
  referencedColumnName: string;
};

export type DbisamTableSchema = {
  name: string;
  schema: string;
  columnCount: number;
  primaryKeys: string[];
  foreignKeys: DbisamForeignKeySchema[];
  columns: DbisamColumnSchema[];
};

export type DbisamSchemaResult = {
  databaseName: string;
  databaseType: string;
  version: string;
  tableCount: number;
  tables: DbisamTableSchema[];
};

export const useScanDbisamDatabase = () =>
  useMutation({
    mutationFn: async (connectionString: string) => {
      const response = await api.post<DbisamSchemaResult>("/DataSources/scan-dbisam", {
        ConnectionString: connectionString
      });
      return response.data;
    }
  });
