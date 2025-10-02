import { formatDistanceToNow } from "date-fns";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCcw,
} from "lucide-react";
import { ConnectionTestResult } from "../api/settings";
import { OllamaHealthDto } from "../api/health";

export type LLMStatusCardProps = {
  providerName?: string;
  baseUrl?: string;
  model?: string;
  health?: OllamaHealthDto;
  loading: boolean;
  onRetest: () => void;
  testing: boolean;
  lastTest?: { result: ConnectionTestResult; timestamp: string } | null;
};

const getStatusTone = (health?: OllamaHealthDto) => {
  if (!health) {
    return {
      tone: "text-amber-300",
      badge: "bg-amber-500/20 text-amber-200",
      label: "Unknown",
    };
  }

  const normalized = health.status?.toLowerCase();
  if (normalized === "healthy") {
    return {
      tone: "text-emerald-300",
      badge: "bg-emerald-500/20 text-emerald-200",
      label: "Healthy",
    };
  }

  if (normalized === "degraded") {
    return {
      tone: "text-amber-300",
      badge: "bg-amber-500/20 text-amber-200",
      label: "Degraded",
    };
  }

  return {
    tone: "text-rose-300",
    badge: "bg-rose-500/20 text-rose-200",
    label: health.status ?? "Offline",
  };
};

export const LLMStatusCard = ({
  providerName,
  baseUrl,
  model,
  health,
  loading,
  onRetest,
  testing,
  lastTest,
}: LLMStatusCardProps) => {
  const status = getStatusTone(health);
  const lastTestLabel = lastTest
    ? `${lastTest.result.status.toUpperCase()} ? ${lastTest.result.message}`
    : "No recent manual test";
  const lastTestTime = lastTest
    ? formatDistanceToNow(new Date(lastTest.timestamp), { addSuffix: true })
    : null;

  return (
    <section
      className="glass-panel space-y-4 p-6"
      data-testid="llm-status-card"
    >
      <header className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-white">LLM Connection</h2>
          <p className="mt-1 text-sm text-slate-400">
            Monitoring Ollama provider health and manual connection tests.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${status.badge}`}
        >
          <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          {loading ? "Checking..." : status.label}
        </span>
      </header>

      <dl className="grid gap-3 text-sm text-slate-300">
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Provider
          </dt>
          <dd className="font-medium text-slate-100">
            {providerName ?? "Ollama"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Endpoint
          </dt>
          <dd className="font-mono text-xs text-slate-200">
            {baseUrl ?? "http://localhost:11434"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Model
          </dt>
          <dd className="font-mono text-xs text-slate-200">
            {model ?? "(default)"}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-slate-500">
            Last health update
          </dt>
          <dd className="text-slate-200">
            {health?.timestamp
              ? formatDistanceToNow(new Date(health.timestamp), {
                  addSuffix: true,
                })
              : "No data"}
          </dd>
        </div>
      </dl>

      {health?.error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{health.error}</span>
        </div>
      )}

      <div className="rounded-lg border border-slate-800/60 bg-slate-900/40 p-4 text-xs text-slate-300">
        <div className="flex items-center gap-2 text-slate-200">
          {lastTest?.result.status === "connected" ? (
            <CheckCircle2
              className="h-4 w-4 text-emerald-400"
              aria-hidden="true"
            />
          ) : (
            <AlertTriangle
              className="h-4 w-4 text-amber-400"
              aria-hidden="true"
            />
          )}
          <span>{lastTestLabel}</span>
        </div>
        {lastTestTime && <p className="mt-1 text-slate-400">{lastTestTime}</p>}
      </div>

      <button
        type="button"
        onClick={onRetest}
        disabled={testing}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
      >
        {testing ? (
          <>
            <RefreshCcw className="h-4 w-4 animate-spin" aria-hidden="true" />
            Retesting...
          </>
        ) : (
          <>
            <RefreshCcw className="h-4 w-4" aria-hidden="true" />
            Run connection test
          </>
        )}
      </button>
    </section>
  );
};
