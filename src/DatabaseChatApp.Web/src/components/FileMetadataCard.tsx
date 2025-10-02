import { formatDistanceToNow } from "date-fns";
import { 
  File, 
  Calendar, 
  HardDrive, 
  FileType, 
  Hash, 
  Activity,
  AlertTriangle,
  CheckCircle2 
} from "lucide-react";
import { DataFileDescriptor } from "../api/data-sources";
import { HealthStatusBadge } from "./HealthStatusBadge";

export type FileMetadataCardProps = {
  file: DataFileDescriptor;
  onValidate?: (fileId: string) => void;
  onUpdateTags?: (fileId: string, tags: string[]) => void;
  onUpdateDescription?: (fileId: string, description: string) => void;
  validating?: boolean;
  className?: string;
  compact?: boolean;
};

const formatFileSize = (sizeBytes: number): string => {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = sizeBytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
};

const formatRowCount = (count?: number): string => {
  if (!count) return "Unknown";
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M rows`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K rows`;
  return `${count} rows`;
};

export const FileMetadataCard = ({
  file,
  onValidate,
  onUpdateTags,
  onUpdateDescription,
  validating = false,
  className = "",
  compact = false,
}: FileMetadataCardProps) => {
  const handleValidate = () => {
    onValidate?.(file.id);
  };

  if (compact) {
    return (
      <div className={`flex items-center justify-between p-3 border border-slate-700 rounded-lg bg-slate-800/30 hover:bg-slate-800/50 transition-colors ${className}`}>
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <File className="h-4 w-4 text-slate-400 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-medium text-slate-200 truncate">{file.name}</h3>
            <p className="text-xs text-slate-400">{file.fileType} • {formatFileSize(file.sizeBytes)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {file.rowCount && (
            <span className="text-xs text-slate-400">{formatRowCount(file.rowCount)}</span>
          )}
          <HealthStatusBadge status={file.healthStatus} className="text-xs" />
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`glass-panel space-y-4 p-4 ${className}`}
      data-testid={`file-metadata-${file.id}`}
    >
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <File className="h-4 w-4 text-slate-400 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-slate-200 truncate" title={file.name}>
              {file.name}
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-400 truncate" title={file.fullPath}>
            {file.fullPath}
          </p>
        </div>
        <HealthStatusBadge status={file.healthStatus} />
      </header>

      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="flex items-center gap-1 text-slate-500 uppercase tracking-wide">
            <FileType className="h-3 w-3" />
            Type
          </dt>
          <dd className="mt-1 font-medium text-slate-200">
            {file.fileType} {file.extension && `(${file.extension})`}
          </dd>
        </div>

        <div>
          <dt className="flex items-center gap-1 text-slate-500 uppercase tracking-wide">
            <HardDrive className="h-3 w-3" />
            Size
          </dt>
          <dd className="mt-1 font-medium text-slate-200">
            {formatFileSize(file.sizeBytes)}
          </dd>
        </div>

        {file.rowCount && (
          <div>
            <dt className="flex items-center gap-1 text-slate-500 uppercase tracking-wide">
              <Hash className="h-3 w-3" />
              Rows
            </dt>
            <dd className="mt-1 font-medium text-slate-200">
              {formatRowCount(file.rowCount)}
            </dd>
          </div>
        )}

        <div>
          <dt className="flex items-center gap-1 text-slate-500 uppercase tracking-wide">
            <Calendar className="h-3 w-3" />
            Modified
          </dt>
          <dd className="mt-1 font-medium text-slate-200">
            {formatDistanceToNow(new Date(file.lastModified), { addSuffix: true })}
          </dd>
        </div>
      </dl>

      {file.mimeType && (
        <div className="text-xs">
          <dt className="text-slate-500 uppercase tracking-wide">MIME Type</dt>
          <dd className="mt-1 font-mono text-slate-300">{file.mimeType}</dd>
        </div>
      )}

      {file.description && (
        <div className="text-xs">
          <dt className="text-slate-500 uppercase tracking-wide">Description</dt>
          <dd className="mt-1 text-slate-300">{file.description}</dd>
        </div>
      )}

      {file.tags && file.tags.length > 0 && (
        <div className="text-xs">
          <dt className="text-slate-500 uppercase tracking-wide mb-2">Tags</dt>
          <dd className="flex flex-wrap gap-1">
            {file.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 px-2 py-0.5 text-xs font-medium"
              >
                {tag}
              </span>
            ))}
          </dd>
        </div>
      )}

      {file.validationMessage && (
        <div className="flex items-start gap-2 rounded-lg border border-slate-600 bg-slate-800/40 p-3 text-xs">
          {file.healthStatus === "healthy" ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-slate-300">{file.validationMessage}</p>
            {file.lastValidated && (
              <p className="text-slate-400 mt-1">
                Last validated {formatDistanceToNow(new Date(file.lastValidated), { addSuffix: true })}
              </p>
            )}
          </div>
        </div>
      )}

      {onValidate && (
        <button
          type="button"
          onClick={handleValidate}
          disabled={validating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
        >
          {validating ? (
            <>
              <Activity className="h-4 w-4 animate-spin" aria-hidden="true" />
              Validating...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Validate File
            </>
          )}
        </button>
      )}
    </div>
  );
};