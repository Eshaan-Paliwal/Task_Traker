import type { Task, Status, Filters, SortKey, SortDir, PaginatedResponse } from "../types";
import * as local from "./storage";
import { request, API_BASE } from "./httpClient";

// Set VITE_API_URL in your .env file to point at the backend.
// e.g. VITE_API_URL=https://your-backend.onrender.com/api
const USE_API = !!API_BASE;

// ─── Public API ───────────────────────────────────────────────────────────────

export interface FetchTasksResult {
  items: Task[];
  nextCursor: string | null;
  hasMore: boolean;
}

export async function fetchTasks(
  filters: Filters,
  sortKey: SortKey,
  sortDir: SortDir,
  cursor?: string | null
): Promise<FetchTasksResult> {
  if (!USE_API) {
    // Demo mode: return all tasks, no pagination
    const tasks = local.getTasks();
    return { items: tasks, nextCursor: null, hasMore: false };
  }

  const params = new URLSearchParams();
  if (filters.status !== "all") params.set("status", filters.status);
  if (filters.priority !== "all") params.set("priority", filters.priority);
  if (filters.search.trim()) params.set("search", filters.search.trim());
  params.set("sortBy", sortKey);
  params.set("sortDir", sortDir);
  if (cursor) params.set("cursor", cursor);
  params.set("limit", "20");

  const res = await request<PaginatedResponse<Task>>(`/tasks?${params}`);
  return {
    items: res.data,
    nextCursor: res.nextCursor,
    hasMore: res.hasMore,
  };
}

export async function createTask(
  data: Omit<Task, "id" | "createdAt" | "updatedAt">
): Promise<Task> {
  if (!USE_API) {
    const now = new Date().toISOString();
    const task: Task = {
      id: Math.random().toString(36).slice(2, 11),
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    local.saveTask(task);
    return task;
  }
  const res = await request<{ data: Task }>("/tasks", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function updateTask(
  id: string,
  data: Omit<Task, "id" | "createdAt" | "updatedAt">
): Promise<Task> {
  if (!USE_API) {
    const tasks = local.getTasks();
    const existing = tasks.find((t) => t.id === id)!;
    const updated: Task = { ...existing, ...data, updatedAt: new Date().toISOString() };
    local.saveTask(updated);
    return updated;
  }
  const res = await request<{ data: Task }>(`/tasks/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function patchStatus(id: string, status: Status): Promise<Task> {
  if (!USE_API) {
    const tasks = local.getTasks();
    const existing = tasks.find((t) => t.id === id)!;
    const updated: Task = { ...existing, status, updatedAt: new Date().toISOString() };
    local.saveTask(updated);
    return updated;
  }
  const res = await request<{ data: Task }>(`/tasks/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return res.data;
}

export async function removeTask(id: string): Promise<void> {
  if (!USE_API) {
    local.deleteTask(id);
    return;
  }
  await request(`/tasks/${id}`, { method: "DELETE" });
}
