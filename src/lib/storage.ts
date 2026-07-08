import type { Task } from "../types";

const KEY = "task-tracker-tasks";

function seed(): Task[] {
  const now = new Date();
  const day = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + n);
    return d.toISOString().split("T")[0];
  };
  return [
    {
      id: "1",
      title: "Design system audit",
      description: "Review all existing components for consistency and document discrepancies.",
      priority: "high",
      status: "in-progress",
      dueDate: day(2),
      createdAt: new Date(now.getTime() - 86400000 * 3).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
    },
    {
      id: "2",
      title: "Write API documentation",
      description: "Document all REST endpoints with request/response schemas and examples.",
      priority: "medium",
      status: "todo",
      dueDate: day(5),
      createdAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
    },
    {
      id: "3",
      title: "Fix authentication bug",
      description: "Token refresh fails silently when session expires after 24h.",
      priority: "high",
      status: "todo",
      dueDate: day(1),
      createdAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
    },
    {
      id: "4",
      title: "Migrate database to PostgreSQL",
      description: "Complete the migration from SQLite to PostgreSQL on staging environment.",
      priority: "high",
      status: "done",
      dueDate: day(-1),
      createdAt: new Date(now.getTime() - 86400000 * 7).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 0).toISOString(),
    },
    {
      id: "5",
      title: "User onboarding flow",
      description: "Implement step-by-step onboarding for new user registrations.",
      priority: "low",
      status: "todo",
      dueDate: day(10),
      createdAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 1).toISOString(),
    },
    {
      id: "6",
      title: "Performance profiling",
      description: "Profile the dashboard load time and reduce it below 1.5 seconds.",
      priority: "medium",
      status: "in-progress",
      dueDate: day(4),
      createdAt: new Date(now.getTime() - 86400000 * 4).toISOString(),
      updatedAt: new Date(now.getTime() - 86400000 * 2).toISOString(),
    },
  ];
}

export function getTasks(): Task[] {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const initial = seed();
    localStorage.setItem(KEY, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(raw) as Task[];
}

export function saveTask(task: Task): Task[] {
  const tasks = getTasks();
  const idx = tasks.findIndex((t) => t.id === task.id);
  if (idx >= 0) {
    tasks[idx] = task;
  } else {
    tasks.unshift(task);
  }
  localStorage.setItem(KEY, JSON.stringify(tasks));
  return tasks;
}

export function deleteTask(id: string): Task[] {
  const tasks = getTasks().filter((t) => t.id !== id);
  localStorage.setItem(KEY, JSON.stringify(tasks));
  return tasks;
}
