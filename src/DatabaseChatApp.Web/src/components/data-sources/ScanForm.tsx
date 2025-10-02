import { FormEvent, useMemo, useState } from "react";
import { useScanDataSources } from "../../api/data-sources";

interface ScanFormProps {
  onScanComplete?: () => void;
  recentPaths?: string[];
  onAddRecentPath?: (path: string) => void;
}

export const ScanForm = ({ onScanComplete, recentPaths = [], onAddRecentPath }: ScanFormProps) => {
  const [path, setPath] = useState("");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const scanMutation = useScanDataSources();

  const quickPaths = useMemo(() => [
    "C:\\Data\\Shared",
    "C:\\Projects\\Analytics", 
    "\\\\network-share\\reports",
    ...recentPaths.slice(0, 3) // Include up to 3 recent paths
  ].filter((path, index, array) => array.indexOf(path) === index), [recentPaths]); // Remove duplicates

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = path.trim();
    if (!trimmed) {
      setStatusMessage("Provide a folder path to begin scanning.");
      return;
    }

    try {
      setStatusMessage("Scanning directory…");
      await scanMutation.mutateAsync(trimmed);
      onAddRecentPath?.(trimmed); // Track successful scan path
      setPath("");
      setStatusMessage("Scan complete.");
      onScanComplete?.();
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Scan failed. Verify the path and try again.");
    }
  };

  return (
    <section className="glass-panel p-6">
      <h2 className="text-lg font-semibold text-white">Scan a folder</h2>
      <p className="mt-1 text-sm text-slate-400">
        Provide a directory path and we'll discover datasets. The scanner recurses through subfolders and indexes supported file types.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>Quick paths:</span>
          {quickPaths.map((quickPath) => (
            <button
              key={quickPath}
              type="button"
              onClick={() => setPath(quickPath)}
              className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-200 transition hover:border-cyan-400 hover:text-white"
            >
              {quickPath}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
            placeholder="C:\\Data\\Shared\\Analytics"
            value={path}
            onChange={(event) => setPath(event.target.value)}
            disabled={scanMutation.isPending}
            aria-describedby="scan-status"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-3 text-sm font-semibold text-slate-900 shadow-lg shadow-emerald-500/30 transition hover:from-emerald-300 hover:to-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={scanMutation.isPending}
          >
            {scanMutation.isPending ? "Scanning…" : "Scan"}
          </button>
        </div>

        <p id="scan-status" className="text-xs text-slate-400" aria-live="polite">
          {statusMessage}
        </p>
      </form>
    </section>
  );
};