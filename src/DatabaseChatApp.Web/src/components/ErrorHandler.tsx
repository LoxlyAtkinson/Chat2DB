import React, { useState } from 'react';
import { ErrorDetails, ErrorSeverity, ErrorType } from '../types/errors';
import { RefreshCw, Settings, ExternalLink, X, ChevronDown, ChevronUp } from 'lucide-react';

interface ErrorHandlerProps {
  error: ErrorDetails | null;
  onDismiss: () => void;
  onRetry?: () => void;
  className?: string;
}

const severityColors = {
  [ErrorSeverity.LOW]: 'border-blue-500/50 bg-blue-900/50 text-blue-200',
  [ErrorSeverity.MEDIUM]: 'border-yellow-500/50 bg-yellow-900/50 text-yellow-200',
  [ErrorSeverity.HIGH]: 'border-orange-500/50 bg-orange-900/50 text-orange-200',
  [ErrorSeverity.CRITICAL]: 'border-red-500/50 bg-red-900/50 text-red-200',
};

const typeIcons = {
  [ErrorType.NETWORK]: '🌐',
  [ErrorType.TIMEOUT]: '🕐',
  [ErrorType.AI_SERVICE]: '🤖',
  [ErrorType.DATABASE]: '🗄️',
  [ErrorType.VALIDATION]: '⚠️',
  [ErrorType.AUTHENTICATION]: '🔒',
  [ErrorType.RATE_LIMIT]: '⏱️',
  [ErrorType.SERVER]: '🖥️',
  [ErrorType.UNKNOWN]: '❌',
};

export const ErrorHandler: React.FC<ErrorHandlerProps> = ({
  error,
  onDismiss,
  onRetry,
  className = ''
}) => {
  const [showDetails, setShowDetails] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  if (!error) return null;

  const handleRetry = async () => {
    if (!onRetry) return;
    
    setIsRetrying(true);
    try {
      await onRetry();
      onDismiss();
    } catch (retryError) {
      console.error('Retry failed:', retryError);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleRecoveryAction = async (action: () => void | Promise<void>) => {
    try {
      await action();
    } catch (actionError) {
      console.error('Recovery action failed:', actionError);
    }
  };

  return (
    <div
      className={`rounded-lg border p-4 ${severityColors[error.severity]} ${className}`}
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start gap-3">
        <div className="text-lg flex-shrink-0 mt-0.5">
          {typeIcons[error.type]}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <h3 className="font-medium text-white mb-1">
                {error.type === ErrorType.TIMEOUT && 'Request Timeout'}
                {error.type === ErrorType.NETWORK && 'Network Error'}
                {error.type === ErrorType.AI_SERVICE && 'AI Service Error'}
                {error.type === ErrorType.DATABASE && 'Database Error'}
                {error.type === ErrorType.VALIDATION && 'Validation Error'}
                {error.type === ErrorType.AUTHENTICATION && 'Authentication Error'}
                {error.type === ErrorType.RATE_LIMIT && 'Rate Limit Error'}
                {error.type === ErrorType.SERVER && 'Server Error'}
                {error.type === ErrorType.UNKNOWN && 'Unexpected Error'}
              </h3>
              
              <p className="text-sm mb-3 leading-relaxed">
                {error.userMessage}
              </p>
            </div>
            
            <button
              onClick={onDismiss}
              className="text-white/70 hover:text-white p-1 rounded"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Recovery Actions */}
          {error.recoveryActions.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {onRetry && error.retryable && (
                <button
                  onClick={handleRetry}
                  disabled={isRetrying}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 disabled:bg-white/10 rounded-md text-xs font-medium transition-colors disabled:cursor-not-allowed"
                  aria-live="polite"
                  aria-busy={isRetrying}
                >
                  <RefreshCw className={`h-3 w-3 ${isRetrying ? 'animate-spin' : ''}`} aria-hidden="true" />
                  {isRetrying ? 'Retrying…' : 'Retry'}
                </button>
              )}
              
              {error.recoveryActions.slice(0, 2).map((action, index) => (
                <button
                  key={index}
                  onClick={() => handleRecoveryAction(action.action)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-md text-xs font-medium transition-colors"
                  title={action.description}
                >
                  {action.label === 'Check Connection' && <ExternalLink className="h-3 w-3" />}
                  {action.label === 'Update Settings' && <Settings className="h-3 w-3" />}
                  {action.label}
                </button>
              ))}
            </div>
          )}

          {/* Technical Details Toggle */}
          {error.technicalDetails && (
            <div>
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="inline-flex items-center gap-1 text-xs text-white/70 hover:text-white mb-2 transition-colors"
                aria-expanded={showDetails}
              >
                {showDetails ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                {showDetails ? 'Hide' : 'Show'} technical details
              </button>
              
              {showDetails && (
                <div className="bg-black/30 rounded-md p-3 text-xs font-mono text-white/80 overflow-x-auto">
                  <div className="mb-2">
                    <span className="text-white/60">Error Code:</span> {error.errorCode || 'N/A'}
                  </div>
                  <div className="mb-2">
                    <span className="text-white/60">Timestamp:</span> {error.timestamp.toISOString()}
                  </div>
                  <div>
                    <span className="text-white/60">Details:</span>
                    <pre className="mt-1 whitespace-pre-wrap break-all">
                      {error.technicalDetails}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Error Boundary Component
interface ErrorBoundaryState {
  hasError: boolean;
  error: ErrorDetails | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ComponentType<{ error: ErrorDetails; onRetry: () => void }>;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error: {
        type: ErrorType.UNKNOWN,
        severity: ErrorSeverity.CRITICAL,
        message: error.message,
        userMessage: "🚨 Something went wrong and the application crashed. This is usually a temporary issue.",
        recoveryActions: [
          {
            label: "Reload Page",
            description: "Reload the entire page",
            action: () => window.location.reload()
          }
        ],
        technicalDetails: error.stack,
        timestamp: new Date(),
        retryable: true
      }
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error Boundary caught an error:', error, errorInfo);
    
    // Log to external service in production
    if (process.env.NODE_ENV === 'production') {
      // TODO: Send to error tracking service
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        const Fallback = this.props.fallback;
        return <Fallback error={this.state.error} onRetry={this.handleRetry} />;
      }

      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full">
            <ErrorHandler 
              error={this.state.error}
              onDismiss={this.handleRetry}
              onRetry={this.handleRetry}
            />
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
