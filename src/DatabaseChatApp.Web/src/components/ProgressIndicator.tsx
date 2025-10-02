import React, { useEffect, useState, useCallback } from "react";

interface ProgressIndicatorProps {
  message: string;
  progress?: number; // 0-100, undefined for indeterminate
  isVisible?: boolean;
  canCancel?: boolean;
  onCancel?: () => void;
  className?: string;
  size?: "small" | "medium" | "large";
  variant?: "default" | "success" | "warning" | "error";
  showPercentage?: boolean;
  estimatedTimeRemaining?: number; // in seconds
  details?: string[];
  showAnimation?: boolean;
}

interface ProgressStep {
  id: string;
  label: string;
  status: "pending" | "active" | "completed" | "error";
  progress?: number;
}

interface MultiStepProgressProps {
  steps: ProgressStep[];
  currentStepIndex: number;
  className?: string;
  showStepDetails?: boolean;
  onCancel?: () => void;
  canCancel?: boolean;
}

const getVariantStyles = (variant: string) => {
  switch (variant) {
    case "success":
      return {
        bg: "bg-green-50",
        border: "border-green-200",
        text: "text-green-800",
        progress: "bg-green-500",
        icon: "✅"
      };
    case "warning":
      return {
        bg: "bg-yellow-50",
        border: "border-yellow-200", 
        text: "text-yellow-800",
        progress: "bg-yellow-500",
        icon: "⚠️"
      };
    case "error":
      return {
        bg: "bg-red-50",
        border: "border-red-200",
        text: "text-red-800", 
        progress: "bg-red-500",
        icon: "❌"
      };
    default:
      return {
        bg: "bg-blue-50",
        border: "border-blue-200",
        text: "text-blue-800",
        progress: "bg-blue-500",
        icon: "ℹ️"
      };
  }
};

const getSizeStyles = (size: string) => {
  switch (size) {
    case "small":
      return {
        container: "p-3",
        text: "text-sm",
        progress: "h-1",
        icon: "text-sm"
      };
    case "large":
      return {
        container: "p-6",
        text: "text-lg",
        progress: "h-3",
        icon: "text-xl"
      };
    default: // medium
      return {
        container: "p-4",
        text: "text-base",
        progress: "h-2",
        icon: "text-base"
      };
  }
};

const formatTimeRemaining = (seconds: number): string => {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
};

const AnimatedSpinner: React.FC<{ size?: string; color?: string }> = ({ 
  size = "w-5 h-5", 
  color = "text-blue-500" 
}) => (
  <div className={`${size} ${color} animate-spin`}>
    <svg className="w-full h-full" fill="none" viewBox="0 0 24 24">
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  </div>
);

const PulseAnimation: React.FC<{ children: React.ReactNode; className?: string }> = ({ 
  children, 
  className = "" 
}) => (
  <div className={`animate-pulse ${className}`}>
    {children}
  </div>
);

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  message,
  progress,
  isVisible = true,
  canCancel = false,
  onCancel,
  className = "",
  size = "medium",
  variant = "default",
  showPercentage = true,
  estimatedTimeRemaining,
  details = [],
  showAnimation = true,
}) => {
  const [animationPhase, setAnimationPhase] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  
  const variantStyles = getVariantStyles(variant);
  const sizeStyles = getSizeStyles(size);
  
  // Animated dots for indeterminate progress
  useEffect(() => {
    if (progress === undefined && showAnimation) {
      const interval = setInterval(() => {
        setAnimationPhase(prev => (prev + 1) % 4);
      }, 500);
      return () => clearInterval(interval);
    }
  }, [progress, showAnimation]);

  // Elapsed time counter
  useEffect(() => {
    if (isVisible) {
      const startTime = Date.now();
      const interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isVisible]);

  const handleCancel = useCallback(() => {
    if (canCancel && onCancel) {
      onCancel();
    }
  }, [canCancel, onCancel]);

  if (!isVisible) return null;

  const progressPercentage = progress !== undefined ? Math.max(0, Math.min(100, progress)) : 0;
  const isIndeterminate = progress === undefined;
  const dots = ".".repeat(animationPhase);

  return (
    <div className={`fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 ${className}`}>
      <div className={`
        max-w-md w-full mx-4 rounded-lg shadow-xl 
        ${variantStyles.bg} ${variantStyles.border} border
        ${showAnimation ? "animate-in slide-in-from-bottom-4 duration-300" : ""}
      `}>
        <div className={sizeStyles.container}>
          {/* Header with icon and message */}
          <div className="flex items-center gap-3 mb-4">
            {showAnimation ? (
              <AnimatedSpinner 
                size={size === "small" ? "w-4 h-4" : size === "large" ? "w-6 h-6" : "w-5 h-5"}
                color={variantStyles.text}
              />
            ) : (
              <span className={`${sizeStyles.icon} ${variantStyles.text}`}>
                {variantStyles.icon}
              </span>
            )}
            
            <div className="flex-1">
              <div className={`font-medium ${variantStyles.text} ${sizeStyles.text}`}>
                {message}{isIndeterminate && showAnimation ? dots : ""}
              </div>
              
              {details.length > 0 && (
                <div className={`mt-1 text-xs ${variantStyles.text} opacity-75`}>
                  {details[details.length - 1]}
                </div>
              )}
            </div>

            {canCancel && (
              <button
                onClick={handleCancel}
                className={`
                  text-sm px-3 py-1 rounded border transition-colors
                  ${variantStyles.text} hover:bg-white hover:bg-opacity-20
                `}
                title="Cancel operation"
              >
                ✕
              </button>
            )}
          </div>

          {/* Progress bar */}
          <div className="mb-4">
            <div className={`w-full ${variantStyles.bg} rounded-full ${sizeStyles.progress} overflow-hidden`}>
              {isIndeterminate ? (
                <div className={`
                  h-full ${variantStyles.progress} rounded-full animate-pulse
                  bg-gradient-to-r from-transparent via-current to-transparent
                `} />
              ) : (
                <div 
                  className={`h-full ${variantStyles.progress} rounded-full transition-all duration-300 ease-out`}
                  style={{ width: `${progressPercentage}%` }}
                />
              )}
            </div>
            
            {/* Progress metadata */}
            <div className={`flex justify-between items-center mt-2 text-xs ${variantStyles.text} opacity-75`}>
              <div>
                {isIndeterminate ? (
                  "Processing..."
                ) : showPercentage ? (
                  `${Math.round(progressPercentage)}%`
                ) : (
                  "In progress..."
                )}
              </div>
              
              <div className="flex items-center gap-3">
                {estimatedTimeRemaining !== undefined && estimatedTimeRemaining > 0 && (
                  <span>{formatTimeRemaining(estimatedTimeRemaining)} remaining</span>
                )}
                <span>Elapsed: {formatTimeRemaining(elapsedTime)}</span>
              </div>
            </div>
          </div>

          {/* Additional details */}
          {details.length > 1 && (
            <div className="border-t border-current border-opacity-20 pt-3">
              <div className={`text-xs ${variantStyles.text} opacity-75 space-y-1 max-h-20 overflow-y-auto`}>
                {details.slice(-5).map((detail, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="w-1 h-1 bg-current rounded-full opacity-50" />
                    <span>{detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const MultiStepProgress: React.FC<MultiStepProgressProps> = ({
  steps,
  currentStepIndex,
  className = "",
  showStepDetails = true,
  onCancel,
  canCancel = false,
}) => {
  const currentStep = steps[currentStepIndex];
  const completedSteps = steps.filter(step => step.status === "completed").length;
  const overallProgress = (completedSteps / steps.length) * 100;

  return (
    <div className={`bg-white border border-slate-200 rounded-lg shadow-lg p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">Processing Steps</h3>
          <p className="text-sm text-slate-600">
            Step {currentStepIndex + 1} of {steps.length}
          </p>
        </div>
        
        {canCancel && (
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Overall progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-slate-700">Overall Progress</span>
          <span className="text-sm text-slate-600">{Math.round(overallProgress)}%</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${overallProgress}%` }}
          />
        </div>
      </div>

      {/* Step list */}
      <div className="space-y-3">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center gap-3">
            {/* Step indicator */}
            <div className={`
              w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
              ${step.status === "completed" ? "bg-green-500 text-white" :
                step.status === "active" ? "bg-blue-500 text-white animate-pulse" :
                step.status === "error" ? "bg-red-500 text-white" :
                "bg-slate-200 text-slate-600"}
            `}>
              {step.status === "completed" ? "✓" :
               step.status === "error" ? "✗" :
               index + 1}
            </div>

            {/* Step content */}
            <div className="flex-1">
              <div className={`
                font-medium
                ${step.status === "active" ? "text-blue-700" :
                  step.status === "completed" ? "text-green-700" :
                  step.status === "error" ? "text-red-700" :
                  "text-slate-600"}
              `}>
                {step.label}
              </div>
              
              {step.status === "active" && step.progress !== undefined && (
                <div className="mt-1">
                  <div className="w-full bg-slate-200 rounded-full h-1">
                    <div 
                      className="bg-blue-500 h-1 rounded-full transition-all duration-300"
                      style={{ width: `${step.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Step timing */}
            {showStepDetails && step.status === "active" && (
              <div className="text-xs text-slate-500">
                <AnimatedSpinner size="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Current step details */}
      {currentStep && showStepDetails && (
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="text-sm font-medium text-blue-800 mb-1">
            Current: {currentStep.label}
          </div>
          {currentStep.progress !== undefined && (
            <div className="text-xs text-blue-600">
              {Math.round(currentStep.progress)}% complete
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Utility hook for managing progress state
export const useProgressState = (initialMessage: string = "Processing...") => {
  const [isVisible, setIsVisible] = useState(false);
  const [message, setMessage] = useState(initialMessage);
  const [progress, setProgress] = useState<number | undefined>(undefined);
  const [variant, setVariant] = useState<"default" | "success" | "warning" | "error">("default");
  const [details, setDetails] = useState<string[]>([]);
  const [canCancel, setCanCancel] = useState(false);
  const [estimatedTimeRemaining, setEstimatedTimeRemaining] = useState<number | undefined>(undefined);

  const show = useCallback((msg?: string, opts?: {
    progress?: number;
    variant?: "default" | "success" | "warning" | "error";
    canCancel?: boolean;
    estimatedTime?: number;
  }) => {
    if (msg) setMessage(msg);
    if (opts?.progress !== undefined) setProgress(opts.progress);
    if (opts?.variant) setVariant(opts.variant);
    if (opts?.canCancel !== undefined) setCanCancel(opts.canCancel);
    if (opts?.estimatedTime !== undefined) setEstimatedTimeRemaining(opts.estimatedTime);
    setIsVisible(true);
  }, []);

  const hide = useCallback(() => {
    setIsVisible(false);
    // Reset state after animation
    setTimeout(() => {
      setMessage(initialMessage);
      setProgress(undefined);
      setVariant("default");
      setDetails([]);
      setCanCancel(false);
      setEstimatedTimeRemaining(undefined);
    }, 300);
  }, [initialMessage]);

  const updateProgress = useCallback((newProgress: number, newMessage?: string) => {
    setProgress(newProgress);
    if (newMessage) setMessage(newMessage);
  }, []);

  const addDetail = useCallback((detail: string) => {
    setDetails(prev => [...prev, detail]);
  }, []);

  return {
    isVisible,
    message,
    progress,
    variant,
    details,
    canCancel,
    estimatedTimeRemaining,
    show,
    hide,
    updateProgress,
    addDetail,
    setMessage,
    setVariant,
    setCanCancel,
  };
};