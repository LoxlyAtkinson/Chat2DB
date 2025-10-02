import { useMutation } from "@tanstack/react-query";
import { api } from "./client";

export type ChatRequest = {
  message: string;
  provider?: string;
  connectionString?: string;
  userId?: string;
  abortSignal?: AbortSignal;
};

export type ChatResponse = {
  reply: string;
  sql?: string;
  columns?: string[];
  rows?: unknown[][];
};

export const postChat = async (payload: ChatRequest) => {
  const response = await api.post<ChatResponse>(
    "/Chat",
    {
      Message: payload.message,
      Provider: payload.provider,
      ConnectionString: payload.connectionString,
      UserId: payload.userId
    },
    {
      signal: payload.abortSignal
    }
  );
  return response.data;
};

export const useChat = () =>
  useMutation({
    mutationFn: postChat
  });
