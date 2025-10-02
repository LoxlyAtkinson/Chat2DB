import { useState } from "react";
import { ChevronDown, ChevronUp, MoreHorizontal } from "lucide-react";
import { DataFileDescriptor } from "../api/data-sources";
import { HealthStatusBadge } from "./HealthStatusBadge";

export type DataGridColumn<T> = {
  key: keyof T | string;
  header: string;
  sortable?: boolean;
  render?: (item: T) => React.ReactNode;
  width?: string;
};

export type DataGridProps<T> = {
  data: T[];
  columns: DataGridColumn<T>[];
  selectedItems?: Set<string>;
  onSelectionChange?: (selectedIds: Set<string>) => void;
  onItemAction?: (item: T, action: string) => void;
  getItemId: (item: T) => string;
  className?: string;
  emptyMessage?: string;
  loading?: boolean;
};

export const DataGrid = <T,>({
  data,
  columns,
  selectedItems = new Set(),
  onSelectionChange,
  onItemAction,
  getItemId,
  className = "",
  emptyMessage = "No data available",
  loading = false,
}: DataGridProps<T>) => {
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = (columnKey: string) => {
    if (sortColumn === columnKey) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(columnKey);
      setSortDirection("asc");
    }
  };

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    
    if (selectedItems.size === data.length) {
      onSelectionChange(new Set());
    } else {
      onSelectionChange(new Set(data.map(getItemId)));
    }
  };

  const handleSelectItem = (itemId: string) => {
    if (!onSelectionChange) return;
    
    const newSelection = new Set(selectedItems);
    if (newSelection.has(itemId)) {
      newSelection.delete(itemId);
    } else {
      newSelection.add(itemId);
    }
    onSelectionChange(newSelection);
  };

  const sortedData = [...data].sort((a, b) => {
    if (!sortColumn) return 0;
    
    let aValue = (a as any)[sortColumn];
    let bValue = (b as any)[sortColumn];
    
    if (typeof aValue === "string") aValue = aValue.toLowerCase();
    if (typeof bValue === "string") bValue = bValue.toLowerCase();
    
    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  if (loading) {
    return (
      <div className={`glass-panel p-6 ${className}`}>
        <div className="flex items-center justify-center">
          <div className="animate-spin h-6 w-6 border-2 border-cyan-500 border-t-transparent rounded-full"></div>
          <span className="ml-2 text-slate-300">Loading...</span>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className={`glass-panel p-6 ${className}`}>
        <div className="text-center text-slate-400">
          {emptyMessage}
        </div>
      </div>
    );
  }

  return (
    <div className={`glass-panel overflow-hidden ${className}`} data-testid="data-grid">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-800/50 border-b border-slate-700">
            <tr>
              {onSelectionChange && (
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedItems.size === data.length && data.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={String(column.key)}
                  className={`px-4 py-3 text-left text-xs font-medium text-slate-300 uppercase tracking-wider ${
                    column.sortable ? "cursor-pointer hover:text-slate-200" : ""
                  } ${column.width || ""}`}
                  onClick={() => column.sortable && handleSort(String(column.key))}
                >
                  <div className="flex items-center gap-1">
                    {column.header}
                    {column.sortable && sortColumn === column.key && (
                      sortDirection === "asc" ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )
                    )}
                  </div>
                </th>
              ))}
              {onItemAction && (
                <th className="w-12 px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {sortedData.map((item) => {
              const itemId = getItemId(item);
              const isSelected = selectedItems.has(itemId);
              
              return (
                <tr
                  key={itemId}
                  className={`hover:bg-slate-800/30 transition-colors ${
                    isSelected ? "bg-cyan-500/10" : ""
                  }`}
                >
                  {onSelectionChange && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectItem(itemId)}
                        className="rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500"
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={String(column.key)} className="px-4 py-3 text-sm text-slate-300">
                      {column.render 
                        ? column.render(item)
                        : String((item as any)[column.key] || "")
                      }
                    </td>
                  ))}
                  {onItemAction && (
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onItemAction(item, "menu")}
                        className="text-slate-400 hover:text-slate-200 transition-colors"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};