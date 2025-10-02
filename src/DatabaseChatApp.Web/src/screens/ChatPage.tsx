import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ConnectionPanel } from "../components/ConnectionPanel";
import { postChat, useChat } from "../api/chat";
import {
  QueryResultDto,
  SampleQueryExecutionResult,
  useDatabaseInfo,
  useRunSampleQueries,
  useSampleQueryResults,
} from "../api/database";
import { useConnectionStore } from "../state/connection-store";
import {
  ConnectionTestResult,
  useAiProviderSettings,
  useTestOllamaConnection,
} from "../api/settings";
import { useOllamaHealth } from "../api/health";
import { LLMStatusCard } from "../components/LLMStatusCard";
import {
  ManualVerificationPanel,
  VerificationRecord,
} from "../components/ManualVerificationPanel";
import { ErrorHandler } from "../components/ErrorHandler";
import { QueryResultRenderer } from "../components/QueryResultRenderer";
import { ProgressIndicator } from "../components/ProgressIndicator";
import {
  analyzeError,
  defaultRetryOptions,
  ErrorDetails,
  retryAsync,
} from "../types/errors";
import { useServiceHealth } from "../hooks/useServiceHealth";
import {
  AlertTriangle,
  Copy,
  Download,
  Loader2,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  sql?: string;
  columns?: string[];
  rows?: unknown[][];
}

type VerificationMap = Record<string, VerificationRecord>;

const normalizeValueForCompare = (value: unknown) => {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "number") {
    return Number(value);
  }

  if (typeof value === "boolean") {
    return value;
  }

  return String(value).trim();
};

const toComparableSnapshot = (result: QueryResultDto) => ({
  columns: (result.columns ?? []).map(
    (column) => column?.toString().trim().toLowerCase() ?? "",
  ),
  rows: (result.rows ?? []).map((row) => row.map(normalizeValueForCompare)),
});

const compareResults = (manual: QueryResultDto, ai: QueryResultDto) =>
  JSON.stringify(toComparableSnapshot(manual)) ===
  JSON.stringify(toComparableSnapshot(ai));

const ensureArrayRows = (
  rows: unknown[][] | undefined,
  limit?: number,
): unknown[][] => {
  if (!rows || rows.length === 0) {
    return [];
  }

  const scoped =
    typeof limit === "number" && limit >= 0 ? rows.slice(0, limit) : rows;
  return scoped.map((row) => (Array.isArray(row) ? [...row] : [row]));
};

const asQueryResult = (
  columns: unknown[] | undefined,
  rows: unknown[][] | undefined,
  limit?: number,
): QueryResultDto => ({
  columns: (columns ?? []).map((column) => String(column ?? "")),
  rows: ensureArrayRows(rows, limit),
});

const isAbortError = (error: unknown) => {
  if (error instanceof DOMException && error.name === "AbortError") {
    return true;
  }
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return (
      error.name === "CanceledError" ||
      message.includes("canceled") ||
      message.includes("cancelled") ||
      message.includes("aborted")
    );
  }
  return false;
};

export const ChatPage = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentError, setCurrentError] = useState<ErrorDetails | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [activeResponseView, setActiveResponseView] = useState<
    Record<string, "response" | "sql" | "data">
  >({});
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [healthPanelOpen, setHealthPanelOpen] = useState(false);
  const [verificationRecords, setVerificationRecords] =
    useState<VerificationMap>({});
  const [lastConnectionTest, setLastConnectionTest] = useState<{
    result: ConnectionTestResult;
    timestamp: string;
  } | null>(null);

  const { mutateAsync: sendChat, isPending } = useChat();
  const { data: databaseInfo } = useDatabaseInfo();
  const { connectionString, setConnectionString } = useConnectionStore();
  const { healthData, isServiceHealthy, checkHealth } = useServiceHealth();

  const queryClient = useQueryClient();
  const { data: aiSettings, isLoading: aiSettingsLoading } =
    useAiProviderSettings();
  const {
    data: ollamaHealth,
    isLoading: ollamaHealthLoading,
    isFetching: ollamaHealthFetching,
    refetch: refetchOllamaHealth,
  } = useOllamaHealth();
  const { mutateAsync: runConnectionTest, isPending: isTestingOllama } =
    useTestOllamaConnection();
  const {
    data: sampleQueryResults,
    isLoading: sampleQueriesLoading,
    isFetching: sampleQueriesFetching,
  } = useSampleQueryResults();
  const {
    mutateAsync: runSampleQueries,
    isPending: isRefreshingSampleQueries,
  } = useRunSampleQueries();

  const timeoutWarningRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const elapsedTimeRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentRequestRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (databaseInfo && !connectionString) {
      setConnectionString(databaseInfo.connectionString);
    }
  }, [databaseInfo, connectionString, setConnectionString]);

  useEffect(() => {
    if (!feedbackMessage) {
      return;
    }
    const timer = setTimeout(() => setFeedbackMessage(null), 2400);
    return () => clearTimeout(timer);
  }, [feedbackMessage]);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({
      behavior: messages.length > 1 ? "smooth" : "auto",
    });
  }, [messages, isPending]);

  useEffect(() => {
    if (isPending) {
      const startedAt = Date.now();
      setElapsedTime(0);
      setShowTimeoutWarning(false);

      timeoutWarningRef.current = setTimeout(() => {
        setShowTimeoutWarning(true);
      }, 30000);

      elapsedTimeRef.current = setInterval(() => {
        setElapsedTime(Date.now() - startedAt);
      }, 1000);
    } else {
      if (timeoutWarningRef.current) {
        clearTimeout(timeoutWarningRef.current);
        timeoutWarningRef.current = null;
      }
      if (elapsedTimeRef.current) {
        clearInterval(elapsedTimeRef.current);
        elapsedTimeRef.current = null;
      }
      setShowTimeoutWarning(false);
      setElapsedTime(0);
    }

    return () => {
      if (timeoutWarningRef.current) {
        clearTimeout(timeoutWarningRef.current);
        timeoutWarningRef.current = null;
      }
      if (elapsedTimeRef.current) {
        clearInterval(elapsedTimeRef.current);
        elapsedTimeRef.current = null;
      }
    };
  }, [isPending]);

  const samples = useMemo<SampleQueryExecutionResult[]>(() => {
    if (!sampleQueryResults || !Array.isArray(sampleQueryResults)) {
      return [];
    }
    return sampleQueryResults.map((item) => ({
      ...item,
      result: {
        columns: item.result?.columns ?? [],
        rows: item.result?.rows ?? [],
      },
    }));
  }, [sampleQueryResults]);

  useEffect(() => {
    setVerificationRecords((previous) => {
      if (samples.length === 0) {
        return Object.keys(previous).length > 0 ? {} : previous;
      }

      let changed = false;
      const next: VerificationMap = {};

      for (const sample of samples) {
        const manualResult = sample.result;
        const existing = previous[sample.query.id];
        if (existing) {
          if (existing.manualResult !== manualResult) {
            next[sample.query.id] = { ...existing, manualResult };
            changed = true;
          } else {
            next[sample.query.id] = existing;
          }
        } else {
          next[sample.query.id] = {
            status: "idle",
            manualResult,
          };
          changed = true;
        }
      }

      if (Object.keys(previous).length !== Object.keys(next).length) {
        changed = true;
      }

      return changed ? next : previous;
    });
  }, [samples]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = input.trim();

    if (!trimmed) {
      setCurrentError(
        analyzeError(
          new Error(
            "Message cannot be empty. Please enter a question or request.",
          ),
        ),
      );
      return;
    }

    setCurrentError(null);

    const requestId = crypto.randomUUID();
    currentRequestRef.current = requestId;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      sender: "user",
      text: trimmed,
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");

    const sendChatWithRetry = async () =>
      await retryAsync(
        async () => {
          if (
            controller.signal.aborted ||
            currentRequestRef.current !== requestId
          ) {
            throw new Error("Request cancelled");
          }

          return await sendChat({
            message: trimmed,
            connectionString: connectionString || undefined,
            provider: "Ollama",
            abortSignal: controller.signal,
          });
        },
        {
          maxAttempts: retryCount < 2 ? 3 : 1,
          delayMs: 2000,
          exponentialBackoff: true,
          retryCondition: (error) => {
            if (isAbortError(error)) {
              return false;
            }
            return defaultRetryOptions.retryCondition
              ? defaultRetryOptions.retryCondition(error)
              : true;
          },
        },
      );

    try {
      const response = await sendChatWithRetry();

      if (currentRequestRef.current === requestId) {
        const assistantMessage: ChatMessage = {
          id: crypto.randomUUID(),
          sender: "bot",
          text: response.reply,
          sql: response.sql,
          columns: response.columns,
          rows: response.rows,
        };

        setMessages((previous) => [...previous, assistantMessage]);

        if (
          (assistantMessage.sql && assistantMessage.sql.trim().length > 0) ||
          assistantMessage.rows
        ) {
          setActiveResponseView((previous) => ({
            ...previous,
            [assistantMessage.id]: "response",
          }));
        }

        setRetryCount(0);
      }
    } catch (error: unknown) {
      if (isAbortError(error)) {
        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            sender: "bot",
            text: "Request cancelled. No changes were made.",
          },
        ]);
        setRetryCount(0);
        return;
      }

      if (currentRequestRef.current === requestId) {
        const errorDetails = analyzeError(error);
        errorDetails.recoveryActions = [
          ...errorDetails.recoveryActions,
          {
            label: "Try Simpler Query",
            description: "Simplify your request",
            action: () => {
              setInput("Hello");
              setCurrentError(null);
            },
          },
          {
            label: "Check Services",
            description: "Check service health",
            action: async () => {
              await checkHealth();
            },
          },
        ];

        setCurrentError(errorDetails);
        setMessages((previous) => [
          ...previous,
          {
            id: crypto.randomUUID(),
            sender: "bot",
            text: errorDetails.userMessage,
          },
        ]);
      }
    } finally {
      if (currentRequestRef.current === requestId) {
        currentRequestRef.current = null;
      }
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  const handleRetry = async () => {
    if (!currentError) {
      return;
    }

    setRetryCount((previous) => previous + 1);
    setCurrentError(null);

    const lastUserMessage = [...messages]
      .reverse()
      .find((message) => message.sender === "user");
    if (lastUserMessage) {
      setInput(lastUserMessage.text);
      setTimeout(() => {
        const form = document.querySelector("form") as HTMLFormElement | null;
        form?.requestSubmit();
      }, 100);
    }
  };

  const handleCancelRequest = () => {
    if (!abortControllerRef.current || !isPending) {
      return;
    }
    abortControllerRef.current.abort();
    setShowTimeoutWarning(false);
    setFeedbackMessage("Request cancelled");
  };

  const handleConnectionTest = useCallback(async () => {
    const baseUrl = aiSettings?.ollama?.baseUrl || "http://localhost:11434";
    const model = aiSettings?.ollama?.model;

    try {
      const result = await runConnectionTest({ baseUrl, model });
      setLastConnectionTest({ result, timestamp: new Date().toISOString() });
      await refetchOllamaHealth();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Connection test failed";
      setLastConnectionTest({
        result: { status: "error", message },
        timestamp: new Date().toISOString(),
      });
    }
  }, [aiSettings, runConnectionTest, refetchOllamaHealth]);

  const handleRefreshSamples = useCallback(async () => {
    try {
      const results = await runSampleQueries(undefined);
      queryClient.setQueryData(["database", "sample-queries", "run"], results);
      setVerificationRecords((previous) => {
        const next: VerificationMap = {};
        for (const item of results) {
          const manualResult = {
            columns: item.result?.columns ?? [],
            rows: item.result?.rows ?? [],
          };
          const existing = previous[item.query.id];
          if (existing) {
            next[item.query.id] = { ...existing, manualResult };
          } else {
            next[item.query.id] = {
              status: "idle",
              manualResult,
            };
          }
        }
        return next;
      });
      setFeedbackMessage("Sample queries refreshed");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to refresh sample queries";
      setFeedbackMessage(message);
    }
  }, [queryClient, runSampleQueries]);

  const handleVerifySample = useCallback(
    async (sampleId: string) => {
      const target = samples.find((sample) => sample.query.id === sampleId);
      if (!target) {
        setVerificationRecords((previous) => ({
          ...previous,
          [sampleId]: {
            status: "error",
            message: "Sample definition not found.",
          },
        }));
        return;
      }

      const runStartedAt = new Date().toISOString();
      setVerificationRecords((previous) => ({
        ...previous,
        [sampleId]: {
          ...(previous[sampleId] ?? { status: "idle" }),
          status: "running",
          lastRun: runStartedAt,
          manualResult: target.result,
          message: undefined,
        },
      }));

      try {
        const response = await postChat({
          message: target.query.prompt,
          provider: aiSettings?.provider ?? "Ollama",
          connectionString: connectionString || undefined,
        });

        const aiResult = asQueryResult(
          response.columns,
          response.rows,
          target.query.previewRowLimit,
        );
        const manualResult = target.result;
        const matched = compareResults(manualResult, aiResult);

        setVerificationRecords((previous) => ({
          ...previous,
          [sampleId]: {
            status: matched ? "matched" : "mismatch",
            lastRun: new Date().toISOString(),
            manualResult,
            aiResult,
            aiSql: response.sql,
            message: matched
              ? undefined
              : "LLM response did not match the manual result.",
          },
        }));
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Verification failed.";
        setVerificationRecords((previous) => ({
          ...previous,
          [sampleId]: {
            status: "error",
            lastRun: new Date().toISOString(),
            manualResult: target.result,
            message,
          },
        }));
      }
    },
    [aiSettings, connectionString, samples],
  );

  const isCheckingOllamaHealth = ollamaHealthLoading || ollamaHealthFetching;
  const isRefreshingSamples =
    sampleQueriesFetching || isRefreshingSampleQueries;

  return (
    <div className="space-y-6">
      <ConnectionPanel />

      {currentError && (
        <ErrorHandler
          error={currentError}
          onDismiss={() => setCurrentError(null)}
          onRetry={handleRetry}
        />
      )}

      {feedbackMessage && (
        <div
          className="glass-panel border border-cyan-400/40 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100"
          aria-live="polite"
        >
          {feedbackMessage}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="glass-panel flex flex-col gap-6 p-6">
          <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">Conversation</h2>
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
                <span>
                  Connected to {databaseInfo?.database ?? "database"} via{" "}
                  {databaseInfo?.provider ?? "Ollama"}.
                </span>
                <button
                  type="button"
                  onClick={() => setHealthPanelOpen((open) => !open)}
                  className={`relative inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    healthData?.overall === "healthy"
                      ? "border-emerald-500/40 text-emerald-300 hover:border-emerald-400"
                      : "border-amber-500/40 text-amber-300 hover:border-amber-400"
                  }`}
                  aria-expanded={healthPanelOpen}
                  aria-haspopup="dialog"
                >
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {healthData?.overall === "healthy"
                      ? "Systems stable"
                      : "Service alerts"}
                  </span>
                  <span className="flex gap-1">
                    <span
                      className={`h-2 w-2 rounded-full ${isServiceHealthy("API Server") ? "bg-emerald-400" : "bg-amber-400"}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`h-2 w-2 rounded-full ${isServiceHealthy("Database") ? "bg-emerald-400" : "bg-amber-400"}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`h-2 w-2 rounded-full ${isServiceHealthy("Ollama AI") ? "bg-emerald-400" : "bg-amber-400"}`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </div>
            </div>

            {isPending && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm transition-colors ${
                    showTimeoutWarning 
                      ? "bg-yellow-500/10 text-yellow-300" 
                      : "bg-cyan-500/10 text-cyan-300"
                  }`}>
                    <Loader2
                      className="h-3 w-3 animate-spin"
                      aria-hidden="true"
                    />
                    {showTimeoutWarning ? (
                      <>⚠️ Complex query processing... {Math.floor(elapsedTime / 1000)}s</>
                    ) : (
                      <>Processing... {Math.floor(elapsedTime / 1000)}s</>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCancelRequest}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-red-500 hover:text-red-300"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
                  </button>
                </div>
                
                {showTimeoutWarning && (
                  <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3 text-xs text-yellow-200">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium">Complex Query Processing</p>
                        <p className="mt-1 text-yellow-300/80">
                          Your query is taking longer than usual. This may be due to large datasets, 
                          complex joins, or AI analysis. The system is still working on your request.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </header>

          {healthPanelOpen && healthData && (
            <div
              className="rounded-xl border border-white/10 bg-slate-950/60 p-4 text-xs text-slate-300"
              role="dialog"
              aria-label="Service health details"
            >
              <div className="flex items-center justify-between text-sm text-white">
                <span className="font-semibold">Service status overview</span>
                <button
                  type="button"
                  onClick={() => setHealthPanelOpen(false)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Close
                </button>
              </div>
              <p className="mt-2 text-slate-400">
                Last checked {healthData.lastUpdated.toLocaleTimeString()} -
                Overall state: {healthData.overall}
              </p>
              <ul className="mt-3 space-y-2">
                {healthData.services.map((service) => (
                  <li
                    key={service.name}
                    className="flex items-start justify-between gap-3 rounded-lg border border-white/5 bg-white/5 px-3 py-2"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">
                        {service.name}
                      </p>
                      <p className="text-[0.7rem] text-slate-400">
                        {service.status}
                        {service.error ? ` - ${service.error}` : ""}
                      </p>
                    </div>
                    <span
                      className={`mt-1 inline-flex h-2.5 w-2.5 rounded-full ${
                        service.status === "healthy"
                          ? "bg-emerald-400"
                          : service.status === "degraded"
                            ? "bg-amber-400"
                            : "bg-red-400"
                      }`}
                      aria-hidden="true"
                    />
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => checkHealth()}
                className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-cyan-300 hover:text-cyan-200"
              >
                Refresh status
              </button>
            </div>
          )}

          {showTimeoutWarning && (
            <div className="rounded-lg border border-amber-500/50 bg-amber-900/50 p-4 text-amber-200">
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 text-amber-300"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-medium text-amber-100">
                    Still processing your request...
                  </h3>
                  <p className="mt-1 text-sm text-amber-300">
                    Complex queries can take up to 3 minutes. The AI is
                    analyzing your request and database schema. You can wait for
                    the current request to complete or refresh to start over.
                  </p>
                  <p className="mt-2 text-xs text-amber-400">
                    Elapsed time: {Math.floor(elapsedTime / 1000)} seconds
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex max-h-[28rem] flex-col gap-4 overflow-y-auto rounded-xl bg-slate-950/40 p-4">
            {messages.length === 0 && (
              <div className="py-10 text-center">
                <MessageCircle
                  className="mx-auto mb-4 h-10 w-10 text-slate-600"
                  aria-hidden="true"
                />
                <h3 className="mb-2 text-lg font-medium text-white">
                  Ready to explore your data?
                </h3>
                <p className="mb-4 text-sm text-slate-400 leading-relaxed">
                  Ask questions about your database in natural language. I can
                  help you query data, analyze patterns, and generate insights.
                </p>
                <div className="mx-auto grid max-w-md gap-2">
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Example queries:
                  </div>
                  <button
                    onClick={() =>
                      setInput("Show me all the tables in my database")
                    }
                    className="rounded-lg bg-cyan-500/10 px-3 py-2 text-left text-sm text-cyan-400 transition-colors hover:bg-cyan-500/20 hover:text-cyan-300"
                  >
                    "Show me all the tables in my database"
                  </button>
                  <button
                    onClick={() =>
                      setInput("What are the most recent records?")
                    }
                    className="rounded-lg bg-emerald-500/10 px-3 py-2 text-left text-sm text-emerald-400 transition-colors hover:bg-emerald-500/20 hover:text-emerald-300"
                  >
                    "What are the most recent records?"
                  </button>
                  <button
                    onClick={() => setInput("How many users do I have?")}
                    className="rounded-lg bg-purple-500/10 px-3 py-2 text-left text-sm text-purple-400 transition-colors hover:bg-purple-500/20 hover:text-purple-300"
                  >
                    "How many users do I have?"
                  </button>
                </div>
              </div>
            )}
            {messages.map((message) => {
              const isUser = message.sender === "user";
              const hasSql = Boolean(
                message.sql && message.sql.trim().length > 0,
              );
              const hasData = Boolean(
                message.columns && message.rows && message.rows.length > 0,
              );
              const activeView = activeResponseView[message.id] ?? "response";

              return (
                <article
                  key={message.id}
                  className={`rounded-2xl border p-4 shadow-sm transition ${
                    isUser
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : "border-cyan-500/30 bg-slate-900/70"
                  }`}
                >
                  <header className="flex items-center justify-between gap-3 text-xs uppercase tracking-wide text-slate-400">
                    <span>{isUser ? "You" : "Assistant"}</span>
                    {!isUser && (hasSql || hasData) && (
                      <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[0.65rem] font-medium text-slate-200">
                        {hasSql && <span>SQL</span>}
                        {hasData && <span>DATA</span>}
                      </div>
                    )}
                  </header>

                  <div className="mt-3 space-y-3 text-sm text-slate-200">
                    {isUser ? (
                      <p className="leading-relaxed whitespace-pre-wrap">
                        {message.text}
                      </p>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            className={`rounded-full px-3 py-1 text-xs transition ${
                              activeView === "response"
                                ? "bg-cyan-500/20 text-cyan-200"
                                : "bg-white/5 text-slate-300 hover:bg-white/10"
                            }`}
                            onClick={() =>
                              setActiveResponseView((previous) => ({
                                ...previous,
                                [message.id]: "response",
                              }))
                            }
                          >
                            Insight
                          </button>
                          {hasSql && (
                            <button
                              type="button"
                              className={`rounded-full px-3 py-1 text-xs transition ${
                                activeView === "sql"
                                  ? "bg-cyan-500/20 text-cyan-200"
                                  : "bg-white/5 text-slate-300 hover:bg-white/10"
                              }`}
                              onClick={() =>
                                setActiveResponseView((previous) => ({
                                  ...previous,
                                  [message.id]: "sql",
                                }))
                              }
                            >
                              SQL
                            </button>
                          )}
                          {hasData && (
                            <button
                              type="button"
                              className={`rounded-full px-3 py-1 text-xs transition ${
                                activeView === "data"
                                  ? "bg-cyan-500/20 text-cyan-200"
                                  : "bg-white/5 text-slate-300 hover:bg-white/10"
                              }`}
                              onClick={() =>
                                setActiveResponseView((previous) => ({
                                  ...previous,
                                  [message.id]: "data",
                                }))
                              }
                            >
                              Data
                            </button>
                          )}
                        </div>

                        {activeView === "response" && (
                          <p className="whitespace-pre-wrap leading-relaxed text-slate-200">
                            {message.text}
                          </p>
                        )}

                        {activeView === "sql" && hasSql && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs text-slate-400">
                              <span>Generated SQL</span>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(
                                      message.sql ?? "",
                                    );
                                    setFeedbackMessage(
                                      "SQL copied to clipboard",
                                    );
                                  } catch {
                                    setFeedbackMessage("Copy not supported");
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-200 hover:border-cyan-400"
                              >
                                <Copy
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />{" "}
                                Copy
                              </button>
                            </div>
                            <pre className="max-h-56 overflow-auto rounded-xl bg-slate-950/80 p-3 text-xs leading-relaxed text-emerald-300">
                              {message.sql}
                            </pre>
                          </div>
                        )}

                        {activeView === "data" && hasData && (
                          <QueryResultRenderer
                            result={{
                              columns: message.columns || [],
                              data: (message.rows || []).map(row => 
                                (message.columns || []).reduce((obj, col, index) => {
                                  obj[col] = row[index];
                                  return obj;
                                }, {} as Record<string, any>)
                              ),
                              rowCount: message.rows?.length,
                              query: message.sql,
                            }}
                            defaultView="table"
                            maxRowsPreview={1000}
                            onExport={(format, viewType) => {
                              setFeedbackMessage(`${format.toUpperCase()} export completed`);
                            }}
                            className="border-slate-800/60"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
            <div ref={scrollAnchorRef} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sparkles
                className="h-3.5 w-3.5 text-cyan-300"
                aria-hidden="true"
              />
              <span>
                Try asking: "Show me my tables", "Count users", or "Find recent
                activity"
              </span>
            </div>

            <div className="flex gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 pr-12 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
                  placeholder={
                    messages.length === 0
                      ? "Ask a question about your database..."
                      : "Continue the conversation..."
                  }
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  disabled={isPending}
                  autoComplete="off"
                  autoFocus={messages.length === 0}
                />

                {input.length > 100 && (
                  <div className="absolute right-16 top-1/2 -translate-y-1/2 text-xs text-slate-500">
                    {input.length}/500
                  </div>
                )}

                {input.length > 0 && !isPending && (
                  <button
                    type="button"
                    onClick={() => setInput("")}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-300"
                    title="Clear input"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className={`rounded-xl px-5 py-3 text-sm font-semibold shadow-lg transition duration-200 ${
                  isPending
                    ? "cursor-not-allowed bg-slate-700 text-slate-400"
                    : input.trim()
                      ? "bg-cyan-500 text-slate-900 shadow-cyan-500/30 hover:bg-cyan-400"
                      : "cursor-not-allowed bg-slate-600 text-slate-400"
                }`}
                disabled={isPending || !input.trim()}
                title={!input.trim() ? "Enter a message to send" : undefined}
              >
                {isPending ? (
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 animate-spin rounded-full border-2 border-slate-400 border-t-slate-600" />
                    Processing...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span>Send</span>
                    <span className="text-xs opacity-60">Ctrl+Enter</span>
                  </div>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Press Enter to send - Shift+Enter for new line</span>
              {retryCount > 0 && (
                <span className="text-amber-400">
                  Retry attempt: {retryCount}/3
                </span>
              )}
            </div>
          </form>
        </section>

        <aside className="flex flex-col gap-6">
          <LLMStatusCard
            providerName={aiSettings?.provider}
            baseUrl={aiSettings?.ollama?.baseUrl}
            model={aiSettings?.ollama?.model}
            health={ollamaHealth}
            loading={aiSettingsLoading || isCheckingOllamaHealth}
            onRetest={handleConnectionTest}
            testing={isTestingOllama}
            lastTest={lastConnectionTest}
          />

          <ManualVerificationPanel
            samples={samples}
            loading={sampleQueriesLoading && samples.length === 0}
            refreshing={isRefreshingSamples}
            verification={verificationRecords}
            onVerify={handleVerifySample}
            onRefreshSamples={handleRefreshSamples}
          />
        </aside>
      </div>
    </div>
  );
};
