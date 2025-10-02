import { useState } from "react";
import { CheckCircle2, Tag, FileText, Shield, Trash2, X } from "lucide-react";

export type BulkAction = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant?: "default" | "danger" | "success";
  requiresConfirmation?: boolean;
  confirmationTitle?: string;
  confirmationMessage?: string;
};

export type BulkActionsPanelProps = {
  selectedCount: number;
  totalCount: number;
  actions: BulkAction[];
  onAction: (actionId: string) => void;
  onClearSelection: () => void;
  className?: string;
  loading?: boolean;
};

const defaultActions: BulkAction[] = [
  {
    id: "validate",
    label: "Validate",
    icon: CheckCircle2,
    variant: "success",
  },
  {
    id: "addTags",
    label: "Add Tags",
    icon: Tag,
  },
  {
    id: "updateDescription",
    label: "Update Description",
    icon: FileText,
  },
  {
    id: "changeHealth",
    label: "Change Health Status",
    icon: Shield,
  },
  {
    id: "delete",
    label: "Delete",
    icon: Trash2,
    variant: "danger",
    requiresConfirmation: true,
    confirmationTitle: "Delete Files",
    confirmationMessage: "Are you sure you want to delete the selected files? This action cannot be undone.",
  },
];

export const BulkActionsPanel = ({
  selectedCount,
  totalCount,
  actions = defaultActions,
  onAction,
  onClearSelection,
  className = "",
  loading = false,
}: BulkActionsPanelProps) => {
  const [confirmingAction, setConfirmingAction] = useState<BulkAction | null>(null);

  const handleActionClick = (action: BulkAction) => {
    if (action.requiresConfirmation) {
      setConfirmingAction(action);
    } else {
      onAction(action.id);
    }
  };

  const handleConfirmAction = () => {
    if (confirmingAction) {
      onAction(confirmingAction.id);
      setConfirmingAction(null);
    }
  };

  const getActionVariantStyles = (variant?: string) => {
    switch (variant) {
      case "danger":
        return "bg-rose-500/20 text-rose-200 border-rose-500/40 hover:bg-rose-500/30";
      case "success":
        return "bg-emerald-500/20 text-emerald-200 border-emerald-500/40 hover:bg-emerald-500/30";
      default:
        return "bg-cyan-500/20 text-cyan-200 border-cyan-500/40 hover:bg-cyan-500/30";
    }
  };

  if (selectedCount === 0) {
    return null;
  }

  return (
    <>
      <div 
        className={`glass-panel p-4 border-l-4 border-cyan-500 ${className}`}
        data-testid="bulk-actions-panel"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-cyan-400" />
              <span className="font-medium text-slate-200">
                {selectedCount} of {totalCount} selected
              </span>
            </div>
            <button
              type="button"
              onClick={onClearSelection}
              className="text-slate-400 hover:text-slate-200 transition-colors"
              title="Clear selection"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => handleActionClick(action)}
                  disabled={loading}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${getActionVariantStyles(action.variant)}`}
                  title={action.label}
                >
                  <Icon className="h-4 w-4" />
                  {action.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading && (
          <div className="mt-3 flex items-center gap-2 text-sm text-slate-400">
            <div className="animate-spin h-4 w-4 border-2 border-cyan-500 border-t-transparent rounded-full"></div>
            Processing {selectedCount} items...
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      {confirmingAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass-panel p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-200 mb-2">
              {confirmingAction.confirmationTitle || confirmingAction.label}
            </h3>
            <p className="text-slate-400 mb-6">
              {confirmingAction.confirmationMessage || `Are you sure you want to ${confirmingAction.label.toLowerCase()} ${selectedCount} selected items?`}
            </p>
            <div className="flex items-center gap-3 justify-end">
              <button
                type="button"
                onClick={() => setConfirmingAction(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${getActionVariantStyles(confirmingAction.variant)}`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};