import { useState } from "react";
import { Search, Filter, X, Tag, Heart } from "lucide-react";
import { HealthStatusBadge } from "./HealthStatusBadge";

export type FilterOptions = {
  searchTerm: string;
  selectedTags: string[];
  healthStatus: string[];
  fileTypes: string[];
};

export type DataSourceFiltersProps = {
  filters: FilterOptions;
  onFiltersChange: (filters: FilterOptions) => void;
  availableTags?: string[];
  availableHealthStatuses?: string[];
  availableFileTypes?: string[];
  className?: string;
};

export const DataSourceFilters = ({
  filters,
  onFiltersChange,
  availableTags = [],
  availableHealthStatuses = ["Healthy", "Warning", "Error", "Unknown"],
  availableFileTypes = [],
  className = "",
}: DataSourceFiltersProps) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const updateFilters = (updates: Partial<FilterOptions>) => {
    onFiltersChange({ ...filters, ...updates });
  };

  const clearAllFilters = () => {
    onFiltersChange({
      searchTerm: "",
      selectedTags: [],
      healthStatus: [],
      fileTypes: [],
    });
  };

  const hasActiveFilters = 
    filters.searchTerm || 
    filters.selectedTags.length > 0 || 
    filters.healthStatus.length > 0 || 
    filters.fileTypes.length > 0;

  const toggleTag = (tag: string) => {
    const newTags = filters.selectedTags.includes(tag)
      ? filters.selectedTags.filter(t => t !== tag)
      : [...filters.selectedTags, tag];
    updateFilters({ selectedTags: newTags });
  };

  const toggleHealthStatus = (status: string) => {
    const newStatuses = filters.healthStatus.includes(status)
      ? filters.healthStatus.filter(s => s !== status)
      : [...filters.healthStatus, status];
    updateFilters({ healthStatus: newStatuses });
  };

  const toggleFileType = (type: string) => {
    const newTypes = filters.fileTypes.includes(type)
      ? filters.fileTypes.filter(t => t !== type)
      : [...filters.fileTypes, type];
    updateFilters({ fileTypes: newTypes });
  };

  return (
    <div className={`space-y-4 ${className}`} data-testid="data-source-filters">
      {/* Search and main controls */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.searchTerm}
            onChange={(e) => updateFilters({ searchTerm: e.target.value })}
            placeholder="Search files by name or path..."
            className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-600 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
          />
        </div>
        
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            showAdvanced 
              ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40" 
              : "bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600"
          }`}
        >
          <Filter className="h-4 w-4" />
          Filters
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 transition-colors"
          >
            <X className="h-4 w-4" />
            Clear
          </button>
        )}
      </div>

      {/* Advanced filters */}
      {showAdvanced && (
        <div className="glass-panel p-4 space-y-4">
          {/* Tags filter */}
          {availableTags.length > 0 && (
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200 mb-2">
                <Tag className="h-4 w-4" />
                Tags
              </label>
              <div className="flex flex-wrap gap-2">
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                      filters.selectedTags.includes(tag)
                        ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                        : "bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Health status filter */}
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-200 mb-2">
              <Heart className="h-4 w-4" />
              Health Status
            </label>
            <div className="flex flex-wrap gap-2">
              {availableHealthStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => toggleHealthStatus(status)}
                  className={`transition-opacity ${
                    filters.healthStatus.includes(status) ? "opacity-100" : "opacity-50 hover:opacity-75"
                  }`}
                >
                  <HealthStatusBadge status={status} />
                </button>
              ))}
            </div>
          </div>

          {/* File type filter */}
          {availableFileTypes.length > 0 && (
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-200 mb-2">
                <Filter className="h-4 w-4" />
                File Types
              </label>
              <div className="flex flex-wrap gap-2">
                {availableFileTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => toggleFileType(type)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                      filters.fileTypes.includes(type)
                        ? "bg-cyan-500/20 text-cyan-200 border border-cyan-500/40"
                        : "bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active filters summary */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400">Active filters:</span>
          {filters.selectedTags.map((tag) => (
            <span
              key={`tag-${tag}`}
              className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 px-2 py-0.5"
            >
              {tag}
              <button
                type="button"
                onClick={() => toggleTag(tag)}
                className="hover:text-cyan-100"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {filters.healthStatus.map((status) => (
            <span key={`health-${status}`} className="inline-flex items-center gap-1">
              <HealthStatusBadge status={status} className="text-xs" />
              <button
                type="button"
                onClick={() => toggleHealthStatus(status)}
                className="text-slate-400 hover:text-slate-300 ml-1"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {filters.fileTypes.map((type) => (
            <span
              key={`type-${type}`}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-600/50 text-slate-300 border border-slate-600 px-2 py-0.5"
            >
              {type}
              <button
                type="button"
                onClick={() => toggleFileType(type)}
                className="hover:text-slate-200"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};