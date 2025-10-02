import { Activity, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

export type HealthStatusBadgeProps = {
  status: string;
  className?: string;
  showIcon?: boolean;
};

const getStatusStyle = (status: string) => {
  const normalized = status.toLowerCase();
  
  switch (normalized) {
    case "healthy":
      return {
        className: "bg-emerald-500/20 text-emerald-200 border-emerald-500/40",
        icon: CheckCircle2,
        label: "Healthy",
      };
    case "warning":
    case "degraded":
      return {
        className: "bg-amber-500/20 text-amber-200 border-amber-500/40", 
        icon: AlertTriangle,
        label: "Warning",
      };
    case "error":
    case "unhealthy":
      return {
        className: "bg-rose-500/20 text-rose-200 border-rose-500/40",
        icon: XCircle,
        label: "Error",
      };
    case "unknown":
    default:
      return {
        className: "bg-slate-500/20 text-slate-200 border-slate-500/40",
        icon: Activity,
        label: "Unknown",
      };
  }
};

export const HealthStatusBadge = ({ 
  status, 
  className = "", 
  showIcon = true 
}: HealthStatusBadgeProps) => {
  const style = getStatusStyle(status);
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${style.className} ${className}`}
      data-testid={`health-status-${status.toLowerCase()}`}
    >
      {showIcon && <Icon className="h-3 w-3" aria-hidden="true" />}
      {style.label}
    </span>
  );
};