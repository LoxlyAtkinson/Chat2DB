import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./client";

// TypeScript interfaces for learning mode operations
export interface GraphVisualizationData {
  databaseContext: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
  layoutHints: GraphLayoutHints;
  totalNodes: number;
  totalRelationships: number;
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  properties: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: string;
  properties: Record<string, any>;
}

export interface GraphLayoutHints {
  suggestedLayout: string;
  parameters: Record<string, any>;
}

export interface NodeNeighborhood {
  centerNodeId: string;
  depth: number;
  nodes: GraphNode[];
  relationships: GraphRelationship[];
  totalConnections: number;
}

export interface GraphRelationship {
  id: string;
  type: string;
  sourceNodeId: string;
  targetNodeId: string;
  properties: Record<string, any>;
}

export interface RelationshipCreateRequest {
  sourceNodeId: string;
  targetNodeId: string;
  relationshipType: string;
  properties?: Record<string, any>;
  confidenceScore?: number;
  businessDescription?: string;
}

export interface RelationshipConfirmRequest {
  confidenceScore?: number;
}

export interface RelationshipResponse {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  type: string;
  properties: Record<string, any>;
  confidenceScore: number;
  createdAt: string;
}

export interface SchemaKnowledgeUpdate {
  databaseContext: string;
  tableName: string;
  businessDescription?: string;
  columnDescriptions?: Record<string, string>;
  businessRules?: string[];
}

export interface QueryFeedback {
  queryId: string;
  originalQuery: string;
  rating: number;
  feedbackType: "helpful" | "incorrect" | "incomplete";
  comments?: string;
  correctedSql?: string;
}

export interface QuerySuggestion {
  text: string;
  relevance: number;
  context: string;
}

export interface QuerySuggestionsResponse {
  databaseContext: string;
  query?: string;
  suggestions: QuerySuggestion[];
  count: number;
}

export interface VectorSearchRequest {
  query: string;
  topK?: number;
  filters?: Record<string, any>;
}

export interface VectorSearchResult {
  id: string;
  score: number;
  metadata: Record<string, any>;
  distance: number;
  rank: number;
}

export interface VectorSearchResponse {
  query: string;
  results: VectorSearchResult[];
  count: number;
}

export interface SynonymTeaching {
  canonicalTerm: string;
  synonyms: string[];
  context: string;
}

export interface BusinessRuleTeaching {
  ruleName: string;
  description: string;
  ruleType: "validation" | "calculation" | "constraint";
  appliesTo: string;
}

// Query hooks for fetching data
export const useGraphVisualization = (
  databaseContext: string,
  maxNodes: number = 100,
  relationshipTypes?: string
) =>
  useQuery({
    queryKey: ["knowledge", "graph", "visualization", databaseContext, maxNodes, relationshipTypes],
    queryFn: async (): Promise<GraphVisualizationData> => {
      const params = new URLSearchParams({ maxNodes: maxNodes.toString() });
      if (relationshipTypes) {
        params.set("relationshipTypes", relationshipTypes);
      }
      
      const response = await api.get<GraphVisualizationData>(
        `/Learning/graph/visualization/${databaseContext}?${params}`
      );
      return response.data;
    },
    enabled: !!databaseContext,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
  });

export const useGraphNeighborhood = (
  nodeId: string,
  depth: number = 2,
  relationshipTypes?: string
) =>
  useQuery({
    queryKey: ["knowledge", "graph", "neighborhood", nodeId, depth, relationshipTypes],
    queryFn: async (): Promise<NodeNeighborhood> => {
      const params = new URLSearchParams({ depth: depth.toString() });
      if (relationshipTypes) {
        params.set("relationshipTypes", relationshipTypes);
      }
      
      const response = await api.get<NodeNeighborhood>(
        `/Learning/graph/neighborhood/${nodeId}?${params}`
      );
      return response.data;
    },
    enabled: !!nodeId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

export const useQuerySuggestions = (
  databaseContext: string,
  query?: string,
  limit: number = 10
) =>
  useQuery({
    queryKey: ["knowledge", "suggestions", databaseContext, query, limit],
    queryFn: async (): Promise<QuerySuggestionsResponse> => {
      const params = new URLSearchParams({ limit: limit.toString() });
      if (query) {
        params.set("query", query);
      }
      
      const response = await api.get<QuerySuggestionsResponse>(
        `/Learning/suggestions/${databaseContext}?${params}`
      );
      return response.data;
    },
    enabled: !!databaseContext,
    staleTime: 1 * 60 * 1000, // 1 minute for fresh suggestions
  });

// Mutation hooks for data modifications
export const useCreateRelationship = () =>
  useMutation({
    mutationFn: async (request: RelationshipCreateRequest): Promise<RelationshipResponse> => {
      const response = await api.post<RelationshipResponse>("/Learning/relationships", request);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate related queries to refresh data
      // QueryClient invalidation would typically happen in a higher-level component
    },
    onError: (error) => {
      console.error("Failed to create relationship:", error);
    },
  });

export const useConfirmRelationship = () =>
  useMutation({
    mutationFn: async ({ id, request }: { id: string; request: RelationshipConfirmRequest }) => {
      const response = await api.put(`/Learning/relationships/${id}/confirm`, request);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate graph queries to refresh visualization
    },
    onError: (error) => {
      console.error("Failed to confirm relationship:", error);
    },
  });

export const useUpdateSchemaKnowledge = () =>
  useMutation({
    mutationFn: async (request: SchemaKnowledgeUpdate) => {
      const response = await api.post("/Learning/schema-knowledge", request);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate schema-related queries
    },
    onError: (error) => {
      console.error("Failed to update schema knowledge:", error);
    },
  });

export const useQueryFeedback = () =>
  useMutation({
    mutationFn: async (request: QueryFeedback) => {
      const response = await api.post("/Learning/feedback/query", request);
      return response.data;
    },
    onSuccess: () => {
      // Show success notification
    },
    onError: (error) => {
      console.error("Failed to submit query feedback:", error);
    },
  });

export const useVectorSearch = () =>
  useMutation({
    mutationFn: async (request: VectorSearchRequest): Promise<VectorSearchResponse> => {
      const response = await api.post<VectorSearchResponse>("/Learning/vector-search", request);
      return response.data;
    },
    onError: (error) => {
      console.error("Failed to perform vector search:", error);
    },
  });

export const useTeachSynonym = () =>
  useMutation({
    mutationFn: async (request: SynonymTeaching) => {
      const response = await api.post("/Learning/teaching/synonym", request);
      return response.data;
    },
    onSuccess: () => {
      // Show success notification
    },
    onError: (error) => {
      console.error("Failed to teach synonym:", error);
    },
  });

export const useTeachBusinessRule = () =>
  useMutation({
    mutationFn: async (request: BusinessRuleTeaching) => {
      const response = await api.post("/Learning/teaching/business-rule", request);
      return response.data;
    },
    onSuccess: () => {
      // Show success notification
    },
    onError: (error) => {
      console.error("Failed to teach business rule:", error);
    },
  });

// Custom hook for debounced vector search
export const useDebouncedVectorSearch = (delay: number = 500) => {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [searchQuery, delay]);

  const vectorSearchMutation = useVectorSearch();

  const search = React.useCallback(
    (query: string, options?: Omit<VectorSearchRequest, "query">) => {
      if (query.trim()) {
        vectorSearchMutation.mutate({ query, ...options });
      }
    },
    [vectorSearchMutation]
  );

  return {
    searchQuery,
    setSearchQuery,
    debouncedQuery,
    search,
    isLoading: vectorSearchMutation.isLoading,
    data: vectorSearchMutation.data,
    error: vectorSearchMutation.error,
  };
};

// Custom hook for managing relationship operations with optimistic updates
export const useRelationshipManager = () => {
  const createMutation = useCreateRelationship();
  const confirmMutation = useConfirmRelationship();

  const createWithOptimisticUpdate = React.useCallback(
    async (request: RelationshipCreateRequest) => {
      try {
        const result = await createMutation.mutateAsync(request);
        return result;
      } catch (error) {
        // Handle error and possibly revert optimistic update
        throw error;
      }
    },
    [createMutation]
  );

  const confirmWithOptimisticUpdate = React.useCallback(
    async (id: string, request: RelationshipConfirmRequest) => {
      try {
        const result = await confirmMutation.mutateAsync({ id, request });
        return result;
      } catch (error) {
        // Handle error and possibly revert optimistic update
        throw error;
      }
    },
    [confirmMutation]
  );

  return {
    createRelationship: createWithOptimisticUpdate,
    confirmRelationship: confirmWithOptimisticUpdate,
    isCreating: createMutation.isLoading,
    isConfirming: confirmMutation.isLoading,
    createError: createMutation.error,
    confirmError: confirmMutation.error,
  };
};

// Request cancellation support
export const createCancellableRequest = () => {
  const abortController = new AbortController();
  
  return {
    signal: abortController.signal,
    cancel: () => abortController.abort(),
  };
};

// Helper for batch operations
export const useBatchOperations = () => {
  const [operations, setOperations] = React.useState<Array<() => Promise<any>>>([]);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [results, setResults] = React.useState<any[]>([]);
  const [errors, setErrors] = React.useState<Error[]>([]);

  const addOperation = React.useCallback((operation: () => Promise<any>) => {
    setOperations(prev => [...prev, operation]);
  }, []);

  const executeBatch = React.useCallback(async () => {
    if (operations.length === 0) return;

    setIsProcessing(true);
    setResults([]);
    setErrors([]);

    const batchResults: any[] = [];
    const batchErrors: Error[] = [];

    for (const operation of operations) {
      try {
        const result = await operation();
        batchResults.push(result);
      } catch (error) {
        batchErrors.push(error as Error);
      }
    }

    setResults(batchResults);
    setErrors(batchErrors);
    setIsProcessing(false);
    setOperations([]); // Clear operations after execution
  }, [operations]);

  const clearBatch = React.useCallback(() => {
    setOperations([]);
    setResults([]);
    setErrors([]);
  }, []);

  return {
    addOperation,
    executeBatch,
    clearBatch,
    operationsCount: operations.length,
    isProcessing,
    results,
    errors,
  };
};

// Import React for hooks
import React from "react";