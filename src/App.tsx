import { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, CheckSquare, LayoutGrid, List, RefreshCw, LogOut } from "lucide-react";
import type { Task, Status, Filters, SortKey, SortDir } from "./types";
import { fetchTasks, createTask, updateTask, patchStatus, removeTask } from "./lib/api";
import TaskCard from "./components/TaskCard";
import TaskForm from "./components/TaskForm";
import FilterBar from "./components/FilterBar";
import DemoBanner from "./components/DemoBanner";
import AuthPage from "./components/AuthPage";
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
    <div className="min-h-screen bg-[#0b0f1a]">
      <NotificationStack />
      <DemoBanner />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center">
                <CheckSquare size={15} className="text-white" />
              </div>
              <h1 className="text-xl font-semibold text-[#e8eaf0] tracking-tight">TaskTracker</h1>
            </div>
            <p className="text-sm text-[#6b7094]">
              {stats.total === 0
                ? "No tasks yet"
                : `${stats.done} of ${stats.total} tasks completed`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={load}
              title="Refresh"
              className="p-2.5 rounded-xl border border-white/[0.08] text-[#6b7094] hover:text-[#e8eaf0] hover:bg-white/[0.04] transition-all"
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            </button>
            <button
              onClick={() => { setFormApiErrors({}); setEditingTask(null); }}
              className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-500/20"
            >
              <Plus size={16} />
              New Task
            </button>
            {!isDemoMode && user && (
              <button
                onClick={logout}
                title="Logout"
                className="p-2.5 rounded-xl border border-white/[0.08] text-[#6b7094] hover:text-[#e8eaf0] hover:bg-white/[0.04] transition-all"
              >
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Progress bar */}
        {stats.total > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between text-xs text-[#6b7094] mb-2">
              <span>Overall progress</span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-1.5 bg-[#1a1f32] rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Stat chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { label: "Total", value: stats.total, color: "text-[#e8eaf0]" },
            { label: "To Do", value: stats.todo, color: "text-slate-400" },
            { label: "In Progress", value: stats.inProgress, color: "text-indigo-400" },
            { label: "Overdue", value: stats.overdue, color: "text-red-400" },
          ].map((s) => (
            <div key={s.label} className="bg-[#131829] border border-white/[0.06] rounded-xl p-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-[#6b7094] mt-0.5">{s.label}</div>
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
          <span className="text-xs text-[#6b7094]">
            {loading ? "Loading…" : `${displayed.length} task${displayed.length !== 1 ? "s" : ""}`}
          </span>
          <div className="flex items-center gap-1 bg-[#1a1f32] border border-white/[0.06] rounded-lg p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition-all ${viewMode === "grid" ? "bg-indigo-600 text-white" : "text-[#6b7094] hover:text-[#a8adc0]"}`}
            >
              <LayoutGrid size={13} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded-md transition-all ${viewMode === "list" ? "bg-indigo-600 text-white" : "text-[#6b7094] hover:text-[#a8adc0]"}`}
            >
              <List size={13} />
            </button>
          </div>
        </div>

        {/* Task grid / list */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 bg-[#131829] border border-white/[0.06] rounded-xl animate-pulse" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#1a1f32] flex items-center justify-center mb-4">
              <CheckSquare size={24} className="text-[#4a5070]" />
            </div>
            <p className="text-[#a8adc0] text-sm font-medium">No tasks found</p>
            <p className="text-[#4a5070] text-xs mt-1">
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
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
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
                className="w-full mt-6 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-white text-sm font-medium rounded-lg transition"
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
