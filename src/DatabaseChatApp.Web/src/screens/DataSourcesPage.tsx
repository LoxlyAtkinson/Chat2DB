import { useListScans } from "../api/data-sources";
import { ScanForm, ScanResults, SelectedDataSources } from "../components/data-sources";
import { useEnhancedDataSources } from "../hooks";

export const DataSourcesPage = () => {
  const { data: scans, refetch } = useListScans();
  const {
    selectedFiles,
    activeTab,
    toggleFileSelection,
    updateFileDescription,
    clearAllSelections,
    setActiveTab,
    analytics,
    addRecentPath,
    recentPaths
  } = useEnhancedDataSources();

  const selectedFilesList = Object.values(selectedFiles);

  // Handle scan completion with recent path tracking
  const handleScanComplete = async () => {
    await refetch();
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <nav className="flex space-x-1 rounded-xl bg-slate-900/60 p-1">
        <button
          onClick={() => setActiveTab('scans')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === 'scans'
              ? 'bg-slate-800 text-white shadow-lg'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Data Scans ({scans?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('selected')}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            activeTab === 'selected'
              ? 'bg-slate-800 text-white shadow-lg'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Selected Data ({selectedFilesList.length})
        </button>
      </nav>

      {/* Scans Tab Content */}
      {activeTab === 'scans' && (
        <>
          <ScanForm 
            onScanComplete={handleScanComplete} 
            recentPaths={recentPaths}
            onAddRecentPath={addRecentPath}
          />
          <ScanResults 
            scans={scans}
            selectedFiles={selectedFiles}
            onToggleFileSelection={toggleFileSelection}
            onUpdateFileDescription={updateFileDescription}
            onRefresh={refetch}
          />
        </>
      )}

      {/* Selected Data Tab Content */}
      {activeTab === 'selected' && (
        <SelectedDataSources
          selectedFiles={selectedFiles}
          onToggleFileSelection={toggleFileSelection}
          onUpdateFileDescription={updateFileDescription}
          onClearAllSelections={clearAllSelections}
          onSwitchToScansTab={() => setActiveTab('scans')}
        />
      )}
    </div>
  );
};







