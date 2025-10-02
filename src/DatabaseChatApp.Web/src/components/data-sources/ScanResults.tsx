import { formatDistanceToNow } from "date-fns";
import { DataSourceScan, DataFileDescriptor } from "../../api/data-sources";
import { FileCard } from "./FileCard";

interface SelectedFile {
  id: string;
  name: string;
  fullPath: string;
  description: string;
  selected: boolean;
}

interface ScanResultsProps {
  scans: DataSourceScan[] | undefined;
  selectedFiles: Record<string, SelectedFile>;
  onToggleFileSelection: (file: DataFileDescriptor) => void;
  onUpdateFileDescription: (fileId: string, description: string) => void;
  onRefresh: () => void;
}

export const ScanResults = ({ 
  scans, 
  selectedFiles, 
  onToggleFileSelection, 
  onUpdateFileDescription,
  onRefresh 
}: ScanResultsProps) => {
  return (
    <section className="glass-panel p-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Recent scans</h2>
          <p className="text-sm text-slate-400">Manage datasets discovered across your data lake folders.</p>
        </div>
        <button
          type="button"
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-cyan-500 hover:text-white"
          onClick={onRefresh}
        >
          Refresh
        </button>
      </header>

      <div className="mt-4 space-y-4">
        {scans && scans.length > 0 ? (
          scans.map((scan) => (
            <article key={scan.id} className="rounded-xl border border-white/5 bg-slate-950/50 p-4">
              <header className="flex items-center justify-between text-sm text-slate-300">
                <div className="font-medium text-slate-100">{scan.rootPath}</div>
                <div className="text-slate-400">
                  {formatDistanceToNow(new Date(scan.completedAt), { addSuffix: true })}
                </div>
              </header>
              <p className="mt-1 text-xs text-slate-400">{scan.fileCount} file(s) discovered</p>

              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {scan.files.slice(0, 6).map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    isSelected={!!selectedFiles[file.id]}
                    onToggleSelection={onToggleFileSelection}
                    onDescriptionChange={onUpdateFileDescription}
                    selectedFileDescription={selectedFiles[file.id]?.description}
                    showExtendedInfo={true}
                  />
                ))}
              </div>

              {scan.files.length > 6 && (
                <p className="mt-2 text-xs text-slate-500">
                  +{scan.files.length - 6} more files. Open the full scan to review all datasets.
                </p>
              )}
            </article>
          ))
        ) : (
          <p className="text-sm text-slate-400">No scans yet. Start by scanning a folder above.</p>
        )}
      </div>
    </section>
  );
};