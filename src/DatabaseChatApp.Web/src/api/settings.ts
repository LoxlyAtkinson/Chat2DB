import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./client";

export type AiProviderSettings = {
  provider?: string;
  ollama?: {
    baseUrl: string;
    model: string;
  };
  openAI?: {
    apiKey: string;
    model: string;
  };
  azure?: {
    apiKey: string;
    endpoint: string;
    model: string;
  };
};

export type OllamaConnectionTest = {
  baseUrl: string;
  model?: string;
};

export type ConnectionTestResult = {
  status: 'connected' | 'disconnected' | 'error';
  message: string;
};

export type DbisamConnectionTest = {
  connectionString: string;
};

export type DbisamConnectionTestResult = {
  status: 'connected' | 'disconnected' | 'error';
  message: string;
  driverInstalled: boolean;
  tableCount?: number;
  databaseName?: string;
  category?: string;
  troubleshooting?: string[];
};

export const useAiProviderSettings = () =>
  useQuery({
    queryKey: ['ai-provider-settings'],
    queryFn: async () => {
      const response = await api.get<AiProviderSettings>('/Settings/ai-providers');
      return response.data;
    }
  });

export const useSaveAiProviderSettings = () =>
  useMutation({
    mutationFn: async (settings: AiProviderSettings) => {
      const response = await api.post('/Settings/ai-providers', settings);
      return response.data;
    }
  });

export const useTestOllamaConnection = () =>
  useMutation({
    mutationFn: async (settings: OllamaConnectionTest) => {
      const response = await api.post<ConnectionTestResult>('/Settings/test-ollama', settings);
      return response.data;
    }
  });

export const useTestDbisamConnection = () =>
  useMutation({
    mutationFn: async (settings: DbisamConnectionTest) => {
      const response = await api.post<DbisamConnectionTestResult>('/Settings/test-dbisam', settings);
      return response.data;
    }
  });