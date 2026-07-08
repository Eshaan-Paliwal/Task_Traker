import { useEffect, useRef, useState } from "react";
import {
  CheckSquare,
  Plus,
  RefreshCw,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
} from "lucide-react";
import { useTheme } from "../hooks/useTheme";

interface Props {
  subtitle: string;
  onRefresh: () => void;
  onNewTask: () => void;
  isRefreshing: boolean;
  isDemoMode: boolean;
  isLoggedIn: boolean;
  onLogout: () => void;
}

export default function Navbar({
  subtitle,
  onRefresh,
  onNewTask,
  isRefreshing,
  isDemoMode,
  isLoggedIn,
  onLogout,
}: Props) {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const iconBtnClass =
    "neu-btn p-2.5 rounded-xl text-subtle hover:text-foreground";

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md" style={{ backgroundColor: "color-mix(in srgb, var(--background) 88%, transparent)" }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 py-4 border-b border-border">
          {/* Logo + subtitle */}
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-[var(--shadow-neu-out-sm)]">
                <CheckSquare size={15} className="text-primary-foreground" />
              </div>
              <h1 className="text-lg sm:text-xl font-semibold text-foreground tracking-tight truncate">
                TaskTracker
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 truncate">{subtitle}</p>
          </div>

          {/* Desktop nav actions */}
          <nav className="hidden sm:flex items-center gap-2 shrink-0">
            <button onClick={toggleTheme} title="Toggle theme" className={iconBtnClass}>
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button onClick={onRefresh} title="Refresh" className={iconBtnClass}>
              <RefreshCw size={15} className={isRefreshing ? "animate-spin" : ""} />
            </button>
            <button
              onClick={onNewTask}
              className="neu-btn flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-sm font-medium transition-colors"
            >
              <Plus size={16} />
              New Task
            </button>
            {!isDemoMode && isLoggedIn && (
              <button onClick={onLogout} title="Logout" className={iconBtnClass}>
                <LogOut size={15} />
              </button>
            )}
          </nav>

          {/* Mobile: primary action + menu toggle */}
          <div className="flex sm:hidden items-center gap-2 shrink-0" ref={menuRef}>
            <button
              onClick={onNewTask}
              className="neu-btn flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium"
            >
              <Plus size={16} />
              <span className="hidden xs:inline">New</span>
            </button>
            <div className="relative">
              <button
                onClick={() => setMenuOpen((p) => !p)}
                className={iconBtnClass}
                title="Menu"
                aria-label="Open menu"
              >
                {menuOpen ? <X size={16} /> : <Menu size={16} />}
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-48 neu-raised-lg rounded-xl overflow-hidden py-1 z-50">
                  <button
                    onClick={() => { toggleTheme(); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
                    {theme === "dark" ? "Light mode" : "Dark mode"}
                  </button>
                  <button
                    onClick={() => { onRefresh(); setMenuOpen(false); }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                  >
                    <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
                    Refresh
                  </button>
                  {!isDemoMode && isLoggedIn && (
                    <button
                      onClick={() => { onLogout(); setMenuOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-400 hover:bg-muted transition-colors"
                    >
                      <LogOut size={14} />
                      Logout
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
