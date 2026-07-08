import { useState, useEffect, useMemo, useCallback } from "react";
import { CheckSquare, LayoutGrid, List } from "lucide-react";
import type { Task, Status, Filters, SortKey, SortDir } from "./types";
import { fetchTasks, createTask, updateTask, patchStatus, removeTask } from "./lib/api";
import TaskCard from "./components/TaskCard";
import TaskForm from "./components/TaskForm";
import FilterBar from "./components/FilterBar";
import DemoBanner from "./components/DemoBanner";
import AuthPage from "./components/AuthPage";
import Navbar from "./components/Navbar";
import { NotificationStack, notify } from "./components/Notification";
import { useAuth } from "./hooks/useAuth";

// Shape the backend returns for validation failures
interface ApiFieldError {
  field: string;
  message: string;
}

export default function App() {
  const { user, isDemoMode, loading: authLoading, logout } = useAuth();

  // Show auth page if not logged in and not in demo mode
  if (!authLoading && !isDemoMode && !user) {
    return <AuthPage />;
  }

  const [tasks, setTasks] = useState<Task[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  // undefined = modal closed | null = new task | Task = editing task
  const [editingTask, setEditingTask] = useState<Task | null | undefined>(undefined);
  // Per-field errors forwarded from the last failed API save attempt
  const [formApiErrors, setFormApiErrors] = useState<Record<string, string>>({});
  const [filters, setFilters] = useState<Filters>({ status: "all", priority: "all", search: "" });
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const load = useCallback(async () => {
    setLoading(true);
    setTasks([]);
    setNextCursor(null);
    try {
      const result = await fetchTasks(filters, sortKey, sortDir);
      setTasks(result.items);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch {
      notify("Failed to load tasks.", "error");
    } finally {
      setLoading(false);
    }
  }, [filters, sortKey, sortDir]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await fetchTasks(filters, sortKey, sortDir, nextCursor);
      setTasks((prev) => [...prev, ...result.items]);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);
    } catch {
      notify("Failed to load more tasks.", "error");
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore, filters, sortKey, sortDir]);

  useEffect(() => { load(); }, [load]);

  // Derived stats from local state — fast, no extra network round-trip
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "done").length;
    const inProgress = tasks.filter((t) => t.status === "in-progress").length;
    const todo = tasks.filter((t) => t.status === "todo").length;
    const overdue = tasks.filter((t) => {
      if (t.status === "done") return false;
      return new Date(t.dueDate + "T23:59:59") < new Date();
    }).length;
    return { total, done, inProgress, todo, overdue };
  }, [tasks]);

  // Client-side filter+sort in localStorage mode; server handles it in API mode
  const displayed = useMemo(() => {
    const isLocalMode = !import.meta.env.VITE_API_URL;
    if (!isLocalMode) return tasks;

    const PRIORITY_WEIGHT: Record<string, number> = { high: 0, medium: 1, low: 2 };
    let list = [...tasks];
    if (filters.status !== "all") list = list.filter((t) => t.status === filters.status);
    if (filters.priority !== "all") list = list.filter((t) => t.priority === filters.priority);
    if (filters.search.trim()) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "priority") cmp = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      else if (sortKey === "title") cmp = a.title.localeCompare(b.title);
      else cmp = new Date(a[sortKey]).getTime() - new Date(b[sortKey]).getTime();
      return sortDir === "asc" ? cmp : -cmp;
    });
    return list;
  }, [tasks, filters, sortKey, sortDir]);

  async function handleSave(data: Omit<Task, "id" | "createdAt" | "updatedAt">) {
    setFormApiErrors({});
    if (editingTask) {
      // Update existing task
      const updated = await updateTask(editingTask.id, data).catch((err) => {
        // Parse per-field errors from backend and send them to the form
        if (err?.errors && Array.isArray(err.errors)) {
          const mapped: Record<string, string> = {};
          (err.errors as ApiFieldError[]).forEach((e) => { mapped[e.field] = e.message; });
          setFormApiErrors(mapped);
        } else {
          setFormApiErrors({ form: err?.message ?? "Failed to update task." });
        }
        notify(err?.message ?? "Failed to update task.", "error");
        throw err;
      });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setEditingTask(undefined);
      notify("Task updated.", "success");
    } else {
      // Create new task
      const created = await createTask(data).catch((err) => {
        if (err?.errors && Array.isArray(err.errors)) {
          const mapped: Record<string, string> = {};
          (err.errors as ApiFieldError[]).forEach((e) => { mapped[e.field] = e.message; });
          setFormApiErrors(mapped);
        } else {
          setFormApiErrors({ form: err?.message ?? "Failed to create task." });
        }
        notify(err?.message ?? "Failed to create task.", "error");
        throw err;
      });
      setTasks((prev) => [created, ...prev]);
      setEditingTask(undefined);
      notify("Task created!", "success");
    }
  }

  async function handleDelete(id: string) {
    try {
      await removeTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      notify("Task deleted.", "error");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not delete task.";
      notify(msg, "error");
    }
  }

  async function handleStatusChange(id: string, status: Status) {
    try {
      const updated = await patchStatus(id, status);
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      notify(`Moved to "${status.replace("-", " ")}"`, "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not update status.";
      notify(msg, "error");
    }
  }

  const progressPct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;

  return (
    <div className="theme-transition min-h-screen bg-background">
      <NotificationStack />
      <DemoBanner />

      <Navbar
        subtitle={stats.total === 0 ? "No tasks yet" : `${stats.done} of ${stats.total} tasks completed`}
        onRefresh={load}
        onNewTask={() => { setFormApiErrors({}); setEditingTask(null); }}
        isRefreshing={loading}
        isDemoMode={isDemoMode}
        isLoggedIn={!!user}
        onLogout={logout}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

        {/* Progress bar */}
        {stats.total > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
              <span>Overall progress</span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full neu-pressed overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Stat chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { label: "Total", value: stats.total, color: "text-foreground" },
            { label: "To Do", value: stats.todo, color: "text-slate-400" },
            { label: "In Progress", value: stats.inProgress, color: "text-indigo-400" },
            { label: "Overdue", value: stats.overdue, color: "text-red-400" },
          ].map((s) => (
            <div key={s.label} className="neu-raised rounded-xl p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filter bar */}
        <div className="mb-6">
          <FilterBar
            filters={filters}
            sortKey={sortKey}
            sortDir={sortDir}
            onFiltersChange={setFilters}
            onSortChange={(k, d) => { setSortKey(k); setSortDir(d); }}
          />
        </div>

        {/* View toggle + count */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs text-muted-foreground">
            {loading ? "Loading…" : `${displayed.length} task${displayed.length !== 1 ? "s" : ""}`}
          </span>
          <div className="flex items-center gap-1 neu-pressed rounded-lg p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition-all ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              aria-label="Grid view"
            >
              <LayoutGrid size={13} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-md transition-all ${viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              aria-label="List view"
            >
              <List size={13} />
            </button>
          </div>
        </div>

        {/* Task grid / list */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 neu-raised rounded-xl animate-pulse" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl neu-pressed flex items-center justify-center mb-4">
              <CheckSquare size={24} className="text-subtle" />
            </div>
            <p className="text-foreground/80 text-sm font-medium">No tasks found</p>
            <p className="text-subtle text-xs mt-1">
              {filters.search || filters.status !== "all" || filters.priority !== "all"
                ? "Try adjusting your filters"
                : "Create your first task to get started"}
            </p>
          </div>
        ) : (
          <>
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"
                  : "flex flex-col gap-2"
              }
            >
              {displayed.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={(t) => { setFormApiErrors({}); setEditingTask(t); }}
                  onDelete={handleDelete}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
            {hasMore && (
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="neu-btn w-full mt-6 py-2.5 px-4 bg-primary hover:bg-primary-hover disabled:opacity-50 text-primary-foreground text-sm font-medium rounded-lg transition-colors"
              >
                {loadingMore ? "Loading more..." : "Load more"}
              </button>
            )}
          </>
        )}
      </div>

      {editingTask !== undefined && (
        <TaskForm
          task={editingTask}
          onSave={handleSave}
          onClose={() => setEditingTask(undefined)}
          apiErrors={formApiErrors}
        />
      )}
    </div>
  );
}
