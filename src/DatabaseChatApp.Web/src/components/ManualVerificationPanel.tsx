import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PlayCircle,
  RefreshCw,
} from "lucide-react";
import type {
  SampleQueryExecutionResult,
  QueryResultDto,
} from "../api/database";

export type VerificationStatus =
  | "idle"
  | "running"
  | "matched"
  | "mismatch"
  | "error";

export type VerificationRecord = {
  status: VerificationStatus;
  lastRun?: string;
  message?: string;
  manualResult?: QueryResultDto;
  aiResult?: QueryResultDto;
  aiSql?: string;
};

const formatCell = (value: unknown) => {
  if (value === null || value === undefined) {
    return "?";
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
};

const ResultTable = ({ result }: { result?: QueryResultDto }) => {
  if (!result || result.rows.length === 0) {
    return <p className="text-xs text-slate-400">No rows returned.</p>;
  }

  return (
    <div className="max-h-48 overflow-auto rounded-lg border border-slate-800/50">
      <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
        <thead className="sticky top-0 bg-slate-900 text-slate-300">
          <tr>
            {result.columns.map((column) => (
              <th
                key={column}
                className="px-3 py-2 font-medium uppercase tracking-wide"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/40 text-slate-200">
          {result.rows.map((row, idx) => (
            <tr key={idx}>
              {row.map((cell, cellIdx) => (
                <td key={cellIdx} className="px-3 py-2 text-xs">
                  {formatCell(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const statusConfig: Record<
  VerificationStatus,
  { label: string; tone: string; icon: JSX.Element }
> = {
  idle: {
    label: "Not verified",
    tone: "text-slate-400",
    icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  running: {
    label: "Running",
    tone: "text-cyan-300",
    icon: <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />,
  },
  matched: {
    label: "Matches manual result",
    tone: "text-emerald-300",
    icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  mismatch: {
    label: "Mismatch",
    tone: "text-amber-300",
    icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  error: {
    label: "Error",
    tone: "text-rose-300",
    icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

interface ManualVerificationPanelProps {
  samples?: SampleQueryExecutionResult[];
  loading: boolean;
  refreshing: boolean;
  verification: Record<string, VerificationRecord>;
  onVerify: (sampleId: string) => void;
  onRefreshSamples: () => void;
}

export const ManualVerificationPanel = ({
  samples,
  loading,
  refreshing,
  verification,
  onVerify,
  onRefreshSamples,
}: ManualVerificationPanelProps) => {
  const sortedSamples = useMemo(() => samples ?? [], [samples]);

  return (
    <section
      className="glass-panel space-y-4 p-6"
      data-testid="manual-verification-panel"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Manual Verification
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Execute trusted SQL commands and ensure LLM responses match the
            verified results.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshSamples}
          disabled={refreshing || loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh results
        </button>
      </header>

      {loading ? (
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-4 text-sm text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading sample queries?
        </div>
      ) : (
        <div className="space-y-4">
          {sortedSamples.map((sample) => {
            const current = verification[sample.query.id] ?? {
              status: "idle" as VerificationStatus,
            };
            const status = statusConfig[current.status];
            return (
              <article
                key={sample.query.id}
                data-testid={`manual-query-card-${sample.query.id}`}
                className="rounded-xl border border-slate-800/60 bg-slate-950/40 p-4"
              >
                <header className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {sample.query.title}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {sample.query.description}
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 text-xs font-medium ${status.tone}`}
                    data-testid={`verification-status-${sample.query.id}`}
                    data-status={current.status}
                  >
                    {status.icon}
                    <span>{status.label}</span>
                  </div>
                </header>

                <div className="mt-3 space-y-3 text-xs text-slate-300">
                  <div>
                    <p className="font-semibold text-slate-200">Manual SQL</p>
                    <pre className="mt-1 rounded-lg border border-slate-800/50 bg-slate-950/60 p-3 text-[0.7rem] text-slate-200">
                      {sample.query.sql}
                    </pre>
                  </div>

                  <div>
                    <p className="font-semibold text-slate-200">
                      Manual result preview
                    </p>
                    <ResultTable result={sample.result} />
                  </div>

                  {current.aiResult && (
                    <div className="space-y-2">
                      <p className="font-semibold text-slate-200">
                        LLM result preview
                      </p>
                      <ResultTable result={current.aiResult} />
                      {current.aiSql && (
                        <div>
                          <p className="font-medium text-slate-300">
                            Generated SQL
                          </p>
                          <pre className="mt-1 rounded-lg border border-slate-800/50 bg-slate-950/60 p-2 text-[0.7rem] text-slate-200">
                            {current.aiSql}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  {current.message && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      <span>{current.message}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      Prompt:{" "}
                      <span className="font-medium text-slate-200">
                        {sample.query.prompt}
                      </span>
                    </span>
                    {current.lastRun && (
                      <span>
                        Last verified{" "}
                        {new Date(current.lastRun).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onVerify(sample.query.id)}
                    disabled={current.status === "running"}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
                  >
                    {current.status === "running" ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        Verifying?
                      </>
                    ) : (
                      <>
                        <PlayCircle className="h-4 w-4" aria-hidden="true" />
                        Run verification
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}

          {sortedSamples.length === 0 && (
            <p className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-4 text-sm text-slate-300">
              No sample queries are configured yet.
            </p>
          )}
        </div>
      )}
    </section>
  );
};
