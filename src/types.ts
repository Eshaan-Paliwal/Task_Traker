export type Priority = "low" | "medium" | "high";
export type Status = "todo" | "in-progress" | "done";

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string; // ISO date string
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
  total?: number;
  message?: string;
}

export type SortKey = "createdAt" | "dueDate" | "priority" | "title";
export type SortDir = "asc" | "desc";

export interface Filters {
  status: Status | "all";
  priority: Priority | "all";
  search: string;
}
