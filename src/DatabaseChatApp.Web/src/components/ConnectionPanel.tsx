import { useEffect, useMemo, useState } from "react";
import { useDatabaseInfo, useTestConnection } from "../api/database";
import { useConnectionStore } from "../state/connection-store";

const SAMPLE_CONNECTIONS = {
  SqlServer: "Server=(localdb)\\MSSQLLocalDB;Database=ChatDbDev;Trusted_Connection=True;",
  PostgreSql: "Host=localhost;Database=chat2db;Username=postgres;Password=password;",
  MySql: "Server=localhost;Database=chat2db;Uid=root;Pwd=password;",
  SQLite: "Data Source=C:\\path\\to\\database.db;",
  Dbisam: "DSN=DBISAM_DSN;"
} as const;

type ProviderKey = keyof typeof SAMPLE_CONNECTIONS;

export const ConnectionPanel = () => {
  const { data: info } = useDatabaseInfo();
  const testConnection = useTestConnection();
  const { connectionString, setConnectionString } = useConnectionStore();
  const [localConnection, setLocalConnection] = useState(connectionString);
  const [localProvider, setLocalProvider] = useState<ProviderKey>("SqlServer");
  const [status, setStatus] = useState<string>("");
  const [showSample, setShowSample] = useState(false);
  const sampleConnectionString = useMemo(() => SAMPLE_CONNECTIONS[localProvider], [localProvider]);

  useEffect(() => {
    if (info) {
      if (info.provider && info.provider in SAMPLE_CONNECTIONS) {
        setLocalProvider(info.provider as ProviderKey);
      }
      if (!connectionString) {
        setConnectionString(info.connectionString);
        setLocalConnection(info.connectionString);
      }
    }
  }, [info, connectionString, setConnectionString]);

  const handleTest = async () => {
    if (!localConnection.trim()) {
      setStatus("Connection string cannot be empty.");
      return;
    }

    setStatus("Testing connection...");
    try {
      const result = await testConnection.mutateAsync({
        connectionString: localConnection,
        provider: localProvider
      });
      if (result.success) {
        setStatus("Connection successful.");
        setConnectionString(localConnection);
      } else {
        setStatus("Connection failed.");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Connection failed.";
      setStatus(message);
    }
  };

  return (
    <section className="glass-panel p-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Active connection</h2>
          <p className="text-sm text-slate-400">Current provider: {info?.provider ?? "Not configured"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSample((prev) => !prev)}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 transition hover:border-cyan-500 hover:text-white"
            aria-pressed={showSample}
          >
            {showSample ? "Hide sample" : "Show sample"}
          </button>
          <button
            type="button"
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 transition hover:border-cyan-500 hover:text-white"
            onClick={() => {
              if (info) {
                setLocalConnection(info.connectionString);
                setStatus("Using default connection string.");
              }
            }}
            aria-label="Reset to default connection string"
          >
            Reset
          </button>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div>
            <label htmlFor="provider-select" className="block text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
              Database provider
            </label>
            <select
              id="provider-select"
              value={localProvider}
              onChange={(event) => {
                const newProvider = event.target.value as ProviderKey;
                setLocalProvider(newProvider);
                setStatus("");

                if (!localConnection || localConnection === sampleConnectionString) {
                  setLocalConnection(SAMPLE_CONNECTIONS[newProvider]);
                }
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
            >
              <option value="SqlServer">??? SQL Server</option>
              <option value="PostgreSql">?? PostgreSQL</option>
              <option value="MySql">?? MySQL</option>
              <option value="SQLite">?? SQLite</option>
              <option value="Dbisam">?? DBISAM</option>
            </select>
          </div>

          {showSample && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-200">
              <h3 className="text-sm font-semibold text-white">Sample connection</h3>
              <p className="mt-2 text-slate-300">{sampleConnectionString}</p>
              <p className="mt-3 text-[0.7rem] text-slate-400">
                Copy this string as a starting point and replace host, credentials, and database for your environment.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="connection-string" className="block text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">
              Connection string
            </label>
            <textarea
              id="connection-string"
              className="h-28 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/40"
              value={localConnection}
              onChange={(event) => setLocalConnection(event.target.value)}
              placeholder="Paste or compose the connection string for your database"
            ></textarea>
          </div>

          <div className="flex flex-col gap-2 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <span aria-live="polite" aria-atomic="true">{status}</span>
            <button
              type="button"
              onClick={handleTest}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg shadow-cyan-500/30 transition hover:from-cyan-300 hover:to-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={testConnection.isPending}
            >
              {testConnection.isPending ? "Testing connection..." : "Test connection"}
            </button>
          </div>
        </div>
      </div>

      <footer className="mt-6 rounded-xl border border-white/5 bg-slate-950/40 p-4 text-xs text-slate-400">
        <p className="mb-1 font-semibold uppercase tracking-wide text-slate-300">Tips</p>
        <ul className="space-y-1 list-disc pl-4">
          <li>Save verified connection strings in settings so your team connects consistently.</li>
          <li>Mask passwords before sharing with stakeholders or storing in version control.</li>
        </ul>
      </footer>
    </section>
  );
};
