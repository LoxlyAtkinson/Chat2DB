// Enhanced Error Handling Types and Utilities

export enum ErrorType {
  NETWORK = 'network',
  TIMEOUT = 'timeout',
  AI_SERVICE = 'ai_service',
  DATABASE = 'database',
  VALIDATION = 'validation',
  AUTHENTICATION = 'authentication',
  RATE_LIMIT = 'rate_limit',
  SERVER = 'server',
  UNKNOWN = 'unknown'
}

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface ErrorDetails {
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  userMessage: string;
  recoveryActions: RecoveryAction[];
  technicalDetails?: string;
  errorCode?: string;
  timestamp: Date;
  retryable: boolean;
}

export interface RecoveryAction {
  label: string;
  description: string;
  action: () => void | Promise<void>;
  primary?: boolean;
}

export class ChatError extends Error {
  public readonly details: ErrorDetails;

  constructor(details: Partial<ErrorDetails> & { message: string }) {
    super(details.message);
    
    this.details = {
      type: details.type || ErrorType.UNKNOWN,
      severity: details.severity || ErrorSeverity.MEDIUM,
      message: details.message,
      userMessage: details.userMessage || details.message,
      recoveryActions: details.recoveryActions || [],
      technicalDetails: details.technicalDetails,
      errorCode: details.errorCode,
      timestamp: new Date(),
      retryable: details.retryable || false
    };

    this.name = 'ChatError';
  }
}

// Error Analysis and Classification
export const analyzeError = (error: unknown): ErrorDetails => {
  if (error instanceof ChatError) {
    return error.details;
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    
    // Network errors
    if (message.includes('network') || message.includes('connection') || message.includes('fetch')) {
      return {
        type: ErrorType.NETWORK,
        severity: ErrorSeverity.HIGH,
        message: error.message,
        userMessage: "🌐 Network connection issue. Please check your internet connection and ensure the Chat2DB API is running.",
        recoveryActions: [
          {
            label: "Retry",
            description: "Try the request again",
            action: () => window.location.reload()
          },
          {
            label: "Check Connection",
            description: "Verify your internet connection",
            action: () => window.open('https://www.google.com', '_blank')
          }
        ],
        technicalDetails: error.message,
        timestamp: new Date(),
        retryable: true
      };
    }
    
    // Timeout errors
    if (message.includes('timeout') || message.includes('timed out')) {
      return {
        type: ErrorType.TIMEOUT,
        severity: ErrorSeverity.HIGH,
        message: error.message,
        userMessage: "🕐 Request timed out. The AI model is taking longer than expected. This often happens with complex queries or when the AI model is processing large amounts of data.",
        recoveryActions: [
          {
            label: "Try Simpler Query",
            description: "Break down your request into smaller parts",
            action: () => {}
          },
          {
            label: "Retry",
            description: "Try the same request again",
            action: () => {}
          },
          {
            label: "Check AI Service",
            description: "Verify Ollama is running properly",
            action: () => {}
          }
        ],
        technicalDetails: error.message,
        timestamp: new Date(),
        retryable: true
      };
    }
    
    // AI Service errors
    if (message.includes('ollama') || message.includes('openai') || message.includes('ai')) {
      return {
        type: ErrorType.AI_SERVICE,
        severity: ErrorSeverity.HIGH,
        message: error.message,
        userMessage: "🤖 AI service issue. Please ensure your AI provider (Ollama/OpenAI) is running and accessible.",
        recoveryActions: [
          {
            label: "Check AI Service",
            description: "Verify AI service is running",
            action: () => {}
          },
          {
            label: "Try Different Provider",
            description: "Switch to an alternative AI provider",
            action: () => {}
          },
          {
            label: "Restart Service",
            description: "Restart the AI service",
            action: () => {}
          }
        ],
        technicalDetails: error.message,
        timestamp: new Date(),
        retryable: true
      };
    }
    
    // Database errors
    if (message.includes('database') || message.includes('sql') || message.includes('connection string')) {
      return {
        type: ErrorType.DATABASE,
        severity: ErrorSeverity.HIGH,
        message: error.message,
        userMessage: "🗄️ Database connection issue. Please check your database connection settings.",
        recoveryActions: [
          {
            label: "Test Connection",
            description: "Test your database connection",
            action: () => {}
          },
          {
            label: "Update Settings",
            description: "Check your connection string",
            action: () => {}
          }
        ],
        technicalDetails: error.message,
        timestamp: new Date(),
        retryable: true
      };
    }
  }

  // Default unknown error
  return {
    type: ErrorType.UNKNOWN,
    severity: ErrorSeverity.MEDIUM,
    message: error instanceof Error ? error.message : 'An unknown error occurred',
    userMessage: "❌ Something went wrong. Please try again or contact support if the problem persists.",
    recoveryActions: [
      {
        label: "Retry",
        description: "Try again",
        action: () => window.location.reload()
      }
    ],
    technicalDetails: error instanceof Error ? error.stack : String(error),
    timestamp: new Date(),
    retryable: true
  };
};

// Retry Logic Utilities
export interface RetryOptions {
  maxAttempts: number;
  delayMs: number;
  exponentialBackoff: boolean;
  retryCondition?: (error: unknown) => boolean;
}

export const defaultRetryOptions: RetryOptions = {
  maxAttempts: 3,
  delayMs: 1000,
  exponentialBackoff: true,
  retryCondition: (error) => {
    const details = analyzeError(error);
    return details.retryable;
  }
};

export const retryAsync = async <T>(
  operation: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> => {
  const opts = { ...defaultRetryOptions, ...options };
  let lastError: unknown;
  
  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      if (attempt === opts.maxAttempts) {
        throw error;
      }
      
      if (opts.retryCondition && !opts.retryCondition(error)) {
        throw error;
      }
      
      const delay = opts.exponentialBackoff 
        ? opts.delayMs * Math.pow(2, attempt - 1)
        : opts.delayMs;
        
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
};