import { PropsWithChildren, useState } from "react";
import { NavLink } from "react-router-dom";
import { DatabaseIcon, MessageSquareIcon, SettingsIcon } from "lucide-react";

const navItems = [
  { to: "/chat", label: "Chat", icon: MessageSquareIcon },
  { to: "/data-sources", label: "Data Sources", icon: DatabaseIcon },
  { to: "/settings", label: "Settings", icon: SettingsIcon }
];

export const Layout = ({ children }: PropsWithChildren) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleToggleSidebar = () => setIsSidebarOpen((open) => !open);
  const handleCloseSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Mobile backdrop */}
        <button
          type="button"
          aria-label="Close navigation"
          className={`fixed inset-0 z-30 bg-slate-950/60 transition-opacity lg:hidden ${
            isSidebarOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
          onClick={handleCloseSidebar}
        />

        <aside
          className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-slate-800 bg-slate-900/95 backdrop-blur transition-transform duration-300 lg:static lg:translate-x-0 ${
            isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
          aria-label="Primary navigation"
        >
          <div className="flex items-center justify-between px-6 pt-6 pb-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Database Chat</h1>
              <p className="mt-1 text-sm text-slate-400">Explore • Connect • Analyse</p>
            </div>
            <button
              type="button"
              onClick={handleCloseSidebar}
              className="rounded-lg p-2 text-slate-400 transition hover:text-white lg:hidden"
              aria-label="Hide navigation"
            >
              ✕
            </button>
          </div>
          <nav id="primary-navigation" className="mt-2 space-y-1 px-4 pb-6">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-cyan-500/10 text-cyan-300 ring-1 ring-inset ring-cyan-500/40"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
                onClick={handleCloseSidebar}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="flex-1 lg:ml-72">
          <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-900/75 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
              <div>
                <h2 className="text-base font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Insight workspace
                </h2>
                <p className="text-lg font-semibold text-white sm:text-xl">
                  Connect databases. Ask questions. Ship insights faster.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleSidebar}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500 hover:text-white lg:hidden"
                aria-expanded={isSidebarOpen}
                aria-controls="primary-navigation"
              >
                ☰
                <span className="text-xs">Menu</span>
              </button>
            </div>
          </header>
          <div id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
