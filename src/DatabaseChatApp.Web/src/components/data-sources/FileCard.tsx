import { DataFileDescriptor } from "../../api/data-sources";
import { FileValidationBadge } from "./FileValidationBadge";

interface FileCardProps {
  file: DataFileDescriptor;
  isSelected: boolean;
  onToggleSelection: (file: DataFileDescriptor) => void;
  onDescriptionChange?: (fileId: string, description: string) => void;
  selectedFileDescription?: string;
  showExtendedInfo?: boolean;
}

const formatSize = (bytes: number) => {
  if (!Number.isFinite(bytes)) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const FileCard = ({ 
  file, 
  isSelected, 
  onToggleSelection, 
  onDescriptionChange,
  selectedFileDescription,
  showExtendedInfo = false
}: FileCardProps) => {
  return (
    <div className="rounded-lg border border-white/5 bg-slate-900/70 p-3 text-xs text-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelection(file)}
            className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-cyan-500/40"
          />
          <div className="flex-1">
            <span className="font-medium text-white">{file.name}</span>
            <div className="text-[0.65rem] text-slate-500">{file.fullPath}</div>
            
            {/* Extended metadata display */}
            {showExtendedInfo && (
              <div className="mt-2 space-y-1">
                {file.mimeType && (
                  <div className="text-[0.65rem] text-slate-400">
                    MIME: {file.mimeType}
                  </div>
                )}
                {file.rowCount && (
                  <div className="text-[0.65rem] text-slate-400">
                    Rows: {file.rowCount.toLocaleString()}
                  </div>
                )}
                {file.tags && file.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {file.tags.map((tag, index) => (
                      <span 
                        key={index}
                        className="inline-block rounded-full bg-cyan-500/20 text-cyan-300 px-2 py-0.5 text-[0.6rem]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        
        <div className="text-right">
          <div className="text-[0.65rem] text-slate-400">
            <span className="block uppercase tracking-wide">{file.fileType}</span>
            <span className="block">{formatSize(file.sizeBytes)}</span>
            <span className="block text-slate-500">{new Date(file.lastModified).toLocaleDateString()}</span>
          </div>
          
          {/* Health status badge */}
          <div className="mt-2">
            <FileValidationBadge 
              healthStatus={file.healthStatus}
              validationMessage={file.validationMessage}
              lastValidated={file.lastValidated}
            />
          </div>
        </div>
      </div>
      
      {/* Description input for selected files */}
      {isSelected && onDescriptionChange && (
        <div className="mt-2 border-t border-slate-800 pt-2">
          <input
            type="text"
            placeholder="Add Description..."
            value={selectedFileDescription || ''}
            onChange={(e) => onDescriptionChange(file.id, e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
};