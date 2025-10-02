import { useState } from "react";
import { Search, Filter, X, ChevronDown } from "lucide-react";

export type FilterOption = {
  key: string;
  label: string;
  values: { value: string; label: string; count?: number }[];
};

export type ActiveFilter = {
  key: string;
  value: string;
  label: string;
};

export type FilterBarProps = {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  searchPlaceholder?: string;
  filterOptions?: FilterOption[];
  activeFilters?: ActiveFilter[];
  onFilterAdd?: (key: string, value: string) => void;
  onFilterRemove?: (key: string, value: string) => void;
  onClearAll?: () => void;
  className?: string;
};

export const FilterBar = ({
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Search...",
  filterOptions = [],
  activeFilters = [],
  onFilterAdd,
  onFilterRemove,
  onClearAll,
  className = "",
}: FilterBarProps) => {
  const [expandedFilter, setExpandedFilter] = useState<string | null>(null);

  const handleFilterToggle = (filterKey: string, value: string) => {
    const isActive = activeFilters.some(f => f.key === filterKey && f.value === value);
    
    if (isActive) {
      onFilterRemove?.(filterKey, value);
    } else {
      onFilterAdd?.(filterKey, value);
    }
  };

  const isFilterActive = (filterKey: string, value: string) => {
    return activeFilters.some(f => f.key === filterKey && f.value === value);
  };

  return (
    <div className={`space-y-4 ${className}`} data-testid="filter-bar">
      {/* Search and main controls */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-600 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
          />
        </div>
        
        {activeFilters.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 transition-colors"
          >
            <X className="h-4 w-4" />
            Clear All
          </button>
        )}
      </div>

      {/* Filter options */}
      {filterOptions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((option) => (
            <div key={option.key} className="relative">
              <button
                type="button"
                onClick={() => setExpandedFilter(expandedFilter === option.key ? null : option.key)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 transition-colors"
              >
                <Filter className="h-3 w-3" />
                {option.label}
                <ChevronDown className={`h-3 w-3 transition-transform ${expandedFilter === option.key ? "rotate-180" : ""}`} />
              </button>
              
              {expandedFilter === option.key && (
                <div className="absolute top-full left-0 mt-1 w-64 bg-slate-800 border border-slate-600 rounded-lg shadow-lg z-10">
                  <div className="p-2 space-y-1 max-h-64 overflow-y-auto">
                    {option.values.map((value) => (
                      <label
                        key={value.value}
                        className="flex items-center gap-2 p-2 rounded hover:bg-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isFilterActive(option.key, value.value)}
                          onChange={() => handleFilterToggle(option.key, value.value)}
                          className="rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500"
                        />
                        <span className="text-sm text-slate-200 flex-1">{value.label}</span>
                        {value.count !== undefined && (
                          <span className="text-xs text-slate-400">({value.count})</span>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Active filters */}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Active filters:</span>
          {activeFilters.map((filter) => (
            <span
              key={`${filter.key}-${filter.value}`}
              className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 px-2 py-0.5 text-xs"
            >
              {filter.label}
              <button
                type="button"
                onClick={() => onFilterRemove?.(filter.key, filter.value)}
                className="hover:text-cyan-100 transition-colors"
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