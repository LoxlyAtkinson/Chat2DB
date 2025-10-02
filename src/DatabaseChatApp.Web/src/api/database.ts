import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./client";

export type DatabaseInfoDto = {
  provider: string;
  database: string;
  connectionString: string;
};

export type TestConnectionDto = {
  success: boolean;
};

export type ExecuteQueryRequest = {
  query: string;
  connectionString?: string;
};

export type QueryResultDto = {
  columns: string[];
  rows: unknown[][];
};

export type SampleQueryDefinition = {
  id: string;
  title: string;
  prompt: string;
  description: string;
  sql: string;
  previewRowLimit?: number;
};

export type SampleQueryExecutionResult = {
  query: SampleQueryDefinition;
  result: QueryResultDto;
  errorMessage?: string | null;
};

export const useDatabaseInfo = () =>
  useQuery({
    queryKey: ["database", "info"],
    queryFn: async () => {
      const response = await api.get<DatabaseInfoDto>("/Database/info");
      return response.data;
    }
  });

export const useTestConnection = () =>
  useMutation({
    mutationFn: async (payload: { connectionString: string; provider?: string }) => {
      const response = await api.post<TestConnectionDto>("/Database/test-connection", {
        connectionString: payload.connectionString,
        provider: payload.provider
      });
      return response.data;
    }
  });

export const useExecuteQuery = () =>
  useMutation({
    mutationFn: async (payload: ExecuteQueryRequest) => {
      const response = await api.post<QueryResultDto>("/Database/query", {
        query: payload.query,
        connectionString: payload.connectionString
      });
      return response.data;
    }
  });

export const useSampleQueryResults = () =>
  useQuery({
    queryKey: ["database", "sample-queries", "run"],
    queryFn: async () => {
      const response = await api.post<SampleQueryExecutionResult[]>("/Database/sample-queries/run", {});
      return response.data;
    }
  });

export const useRunSampleQueries = () =>
  useMutation({
    mutationFn: async (ids?: string[]) => {
      const response = await api.post<SampleQueryExecutionResult[]>("/Database/sample-queries/run", {
        ids
      });
      return response.data;
    }
  });
