import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';

export interface ServiceStatus {
  name: string;
  status: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';
  responseTime?: number;
  lastChecked: Date;
  error?: string;
}

export interface HealthCheckResult {
  overall: 'healthy' | 'degraded' | 'unhealthy';
  services: ServiceStatus[];
  lastUpdated: Date;
}

// Service health check functions
const checkApiHealth = async (): Promise<ServiceStatus> => {
  const startTime = Date.now();
  
  try {
    const response = await fetch('/api/health', {
      method: 'GET',
      timeout: 5000
    } as RequestInit);
    
    const responseTime = Date.now() - startTime;
    
    if (response.ok) {
      return {
        name: 'API Server',
        status: responseTime > 2000 ? 'degraded' : 'healthy',
        responseTime,
        lastChecked: new Date()
      };
    } else {
      return {
        name: 'API Server',
        status: 'unhealthy',
        responseTime,
        lastChecked: new Date(),
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }
  } catch (error) {
    return {
      name: 'API Server',
      status: 'unhealthy',
      lastChecked: new Date(),
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
};

const checkDatabaseHealth = async (): Promise<ServiceStatus> => {
  try {
    const response = await fetch('/api/database/info', {
      method: 'GET',
      timeout: 5000
    } as RequestInit);
    
    if (response.ok) {
      return {
        name: 'Database',
        status: 'healthy',
        lastChecked: new Date()
      };
    } else {
      return {
        name: 'Database',
        status: 'unhealthy',
        lastChecked: new Date(),
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }
  } catch (error) {
    return {
      name: 'Database',
      status: 'unhealthy',
      lastChecked: new Date(),
      error: error instanceof Error ? error.message : 'Connection failed'
    };
  }
};

const checkOllamaHealth = async (): Promise<ServiceStatus> => {
  try {
    const response = await fetch('/api/ollama/health', {
      method: 'GET',
      timeout: 10000
    } as RequestInit);
    
    if (response.ok) {
      return {
        name: 'Ollama AI',
        status: 'healthy',
        lastChecked: new Date()
      };
    } else {
      return {
        name: 'Ollama AI',
        status: 'unhealthy',
        lastChecked: new Date(),
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }
  } catch (error) {
    return {
      name: 'Ollama AI',
      status: 'unhealthy',
      lastChecked: new Date(),
      error: error instanceof Error ? error.message : 'Service unavailable'
    };
  }
};

// Network connectivity check
const checkNetworkConnectivity = async (): Promise<ServiceStatus> => {
  try {
    // Try to fetch a small resource with no-cache
    const response = await fetch('/favicon.ico', {
      method: 'HEAD',
      cache: 'no-cache',
      timeout: 3000
    } as RequestInit);
    
    return {
      name: 'Network',
      status: response.ok ? 'healthy' : 'degraded',
      lastChecked: new Date()
    };
  } catch (error) {
    return {
      name: 'Network',
      status: 'unhealthy',
      lastChecked: new Date(),
      error: 'No internet connection'
    };
  }
};

// Main health check function
const performHealthCheck = async (): Promise<HealthCheckResult> => {
  const checks = await Promise.allSettled([
    checkNetworkConnectivity(),
    checkApiHealth(),
    checkDatabaseHealth(),
    checkOllamaHealth()
  ]);

  const services: ServiceStatus[] = checks.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    } else {
      const serviceNames = ['Network', 'API Server', 'Database', 'Ollama AI'];
      return {
        name: serviceNames[index],
        status: 'unhealthy' as const,
        lastChecked: new Date(),
        error: result.reason?.message || 'Health check failed'
      };
    }
  });

  // Determine overall health
  const degradedCount = services.filter(s => s.status === 'degraded').length;
  const unhealthyCount = services.filter(s => s.status === 'unhealthy').length;

  let overall: 'healthy' | 'degraded' | 'unhealthy';
  
  if (unhealthyCount > 0) {
    overall = 'unhealthy';
  } else if (degradedCount > 0) {
    overall = 'degraded';
  } else {
    overall = 'healthy';
  }

  return {
    overall,
    services,
    lastUpdated: new Date()
  };
};

// Custom hook for service health monitoring
export const useServiceHealth = (options?: {
  enabled?: boolean;
  refetchInterval?: number;
  retryDelay?: number;
}) => {
  const {
    enabled = true,
    refetchInterval = 30000, // 30 seconds
    retryDelay = 5000 // 5 seconds
  } = options || {};

  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Monitor browser online/offline state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const {
    data: healthData,
    isLoading,
    isError,
    error: queryError,
    refetch: checkHealth
  } = useQuery({
    queryKey: ['service-health'],
    queryFn: performHealthCheck,
    enabled: enabled && isOnline,
    refetchInterval: refetchInterval,
    retry: (failureCount, _error) => {
      // Retry up to 3 times with exponential backoff
      if (failureCount < 3) {
        return true;
      }
      return false;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 10000, // Consider data stale after 10 seconds
    gcTime: 60000, // Keep in cache for 1 minute
  });

  // Manual health check function
  const performManualCheck = useCallback(async () => {
    if (!isOnline) {
      throw new Error('No internet connection');
    }
    
    return await checkHealth();
  }, [checkHealth, isOnline]);

  // Get health status for a specific service
  const getServiceStatus = useCallback((serviceName: string): ServiceStatus | undefined => {
    return healthData?.services.find(service => service.name === serviceName);
  }, [healthData]);

  // Check if a specific service is healthy
  const isServiceHealthy = useCallback((serviceName: string): boolean => {
    const service = getServiceStatus(serviceName);
    return service?.status === 'healthy';
  }, [getServiceStatus]);

  // Get services with issues
  const getUnhealthyServices = useCallback((): ServiceStatus[] => {
    return healthData?.services.filter(service => 
      service.status === 'unhealthy' || service.status === 'degraded'
    ) || [];
  }, [healthData]);

  return {
    // Health data
    healthData,
    isLoading,
    isError,
    error: queryError,
    
    // Network state
    isOnline,
    
    // Utility functions
    checkHealth: performManualCheck,
    getServiceStatus,
    isServiceHealthy,
    getUnhealthyServices,
    
    // Computed states
    isOverallHealthy: healthData?.overall === 'healthy',
    hasIssues: healthData?.overall !== 'healthy',
    criticalIssues: healthData?.services.filter(s => s.status === 'unhealthy').length || 0
  };
};

