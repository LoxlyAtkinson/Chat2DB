interface SelectedFile {
  id: string;
  name: string;
  fullPath: string;
  description: string;
  selected: boolean;
}

interface SelectedDataSourcesProps {
  selectedFiles: Record<string, SelectedFile>;
  onToggleFileSelection: (file: SelectedFile) => void;
  onUpdateFileDescription: (fileId: string, description: string) => void;
  onClearAllSelections: () => void;
  onSwitchToScansTab: () => void;
}

export const SelectedDataSources = ({
  selectedFiles,
  onToggleFileSelection,
  onUpdateFileDescription,
  onClearAllSelections,
  onSwitchToScansTab
}: SelectedDataSourcesProps) => {
  const selectedFilesList = Object.values(selectedFiles);

  return (
    <section className="glass-panel p-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Selected Data Sources</h2>
          <p className="text-sm text-slate-400">
            Manage your selected data sources and add descriptions for better organization.
          </p>
        </div>
        {selectedFilesList.length > 0 && (
          <button
            onClick={onClearAllSelections}
            className="rounded-lg border border-red-700 px-3 py-2 text-xs text-red-400 hover:border-red-500 hover:text-red-300"
          >
            Clear All
          </button>
        )}
      </header>

      <div className="mt-6">
        {selectedFilesList.length > 0 ? (
          <div className="space-y-4">
            {selectedFilesList.map((file) => (
              <div key={file.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => onToggleFileSelection(file)}
                      className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-cyan-500/40"
                    />
                    <div>
                      <h3 className="font-medium text-slate-200">{file.name}</h3>
                      <p className="text-xs text-slate-500">{file.fullPath}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onToggleFileSelection(file)}
                    className="text-slate-400 hover:text-red-400 transition-colors"
                    title="Remove from selection"
                  >
                    ✕
                  </button>
                </div>
                
                <div className="mt-4">
                  <label className="block text-xs font-medium text-slate-300 mb-2">
                    Description
                  </label>
                  <textarea
                    value={file.description}
                    onChange={(e) => onUpdateFileDescription(file.id, e.target.value)}
                    placeholder="Outline business context, owners, or downstream usage notes."
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 resize-none"
                    rows={3}
                  />
                </div>
                
                {file.description && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                    <span className="inline-flex h-2 w-2 rounded-full bg-green-500"></span>
                    Description added - this will help with data analysis and relationships
                  </div>
                )}
              </div>
            ))}
            
            <div className="mt-6 rounded-xl border border-cyan-800 bg-cyan-950/20 p-4">
              <h3 className="text-sm font-semibold text-cyan-300">Next Steps</h3>
              <p className="mt-1 text-xs text-cyan-200/80">
                After installing the DBISAM ODBC driver, these selected data sources will be analyzed for:
              </p>
              <ul className="mt-2 text-xs text-cyan-200/80 space-y-1">
                <li>🔍 Automatic relationship detection between tables</li>
                <li>📊 Schema analysis and column profiling</li>
                <li>🎯 Business context understanding from descriptions</li>
                <li>⚡ Cross-table query optimization</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="text-center py-12">
            <div className="mx-auto w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mb-4">
              <span className="text-2xl">📁</span>
            </div>
            <h3 className="text-lg font-medium text-slate-300 mb-2">No datasets selected yet</h3>
            <p className="text-sm text-slate-400 mb-4">
              Pick datasets from the scans tab to build an AI-ready context bundle.
            </p>
            <button
              onClick={onSwitchToScansTab}
              className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400"
            >
              View Data Scans
            </button>
          </div>
        )}
      </div>
    </section>
  );
};