import { useQuery } from "@tanstack/react-query";
import { api } from "./client";

export type OllamaHealthDto = {
  status: string;
  timestamp: string;
  duration: number;
  baseUrl: string;
  responseSize?: number;
  error?: string;
};

export const useOllamaHealth = () =>
  useQuery({
    queryKey: ["ollama", "health"],
    queryFn: async () => {
      const response = await api.get<OllamaHealthDto>("/health/ollama");
      return response.data;
    },
    refetchInterval: 30000
  });
