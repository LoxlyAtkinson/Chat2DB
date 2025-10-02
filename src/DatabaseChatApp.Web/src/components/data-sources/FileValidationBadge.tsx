interface FileValidationBadgeProps {
  healthStatus: string;
  validationMessage?: string;
  lastValidated?: string;
}

export const FileValidationBadge = ({ 
  healthStatus, 
  validationMessage, 
  lastValidated 
}: FileValidationBadgeProps) => {
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'healthy':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'healthy':
        return '✓';
      case 'warning':
        return '⚠';
      case 'error':
        return '✗';
      default:
        return '?';
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium ${getStatusColor(healthStatus)}`}>
        <span>{getStatusIcon(healthStatus)}</span>
        <span className="capitalize">{healthStatus}</span>
      </div>
      
      {validationMessage && (
        <div className="text-xs text-slate-400" title={validationMessage}>
          {validationMessage.length > 30 ? `${validationMessage.substring(0, 30)}...` : validationMessage}
        </div>
      )}
      
      {lastValidated && (
        <div className="text-xs text-slate-500">
          Validated: {new Date(lastValidated).toLocaleString()}
        </div>
      )}
    </div>
  );
};