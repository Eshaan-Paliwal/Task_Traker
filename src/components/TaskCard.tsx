import { useState } from "react";
import { Pencil, Trash2, Calendar, ChevronDown, ChevronUp } from "lucide-react";
import type { Task, Status } from "../types";
import { PriorityBadge, StatusBadge } from "./StatusBadge";

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onStatusChange: (id: string, status: Status) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function isOverdue(dueDate: string, status: Status): boolean {
  if (status === "done") return false;
  return new Date(dueDate + "T23:59:59") < new Date();
}

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const overdue = isOverdue(task.dueDate, task.status);

  const statuses: Status[] = ["todo", "in-progress", "done"];
  const nextStatus = statuses[(statuses.indexOf(task.status) + 1) % statuses.length];

  return (
    <div
      className={`group neu-raised-lg rounded-xl transition-all duration-200 ${
        task.status === "done" ? "opacity-60" : ""
      } ${overdue ? "border-red-500/30" : ""}`}
    >
      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3
              className={`text-sm font-medium leading-snug truncate ${
                task.status === "done" ? "line-through text-muted-foreground" : "text-foreground"
              }`}
            >
              {task.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(task)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-indigo-400 hover:bg-indigo-500/10 transition-all"
              title="Edit task"
            >
              <Pencil size={13} />
            </button>
            {confirmDelete ? (
              <>
                <button
                  onClick={() => onDelete(task.id)}
                  className="px-2 py-1 rounded-lg text-xs text-red-400 bg-red-500/10 hover:bg-red-500/20 transition-all"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 rounded-lg text-xs text-muted-foreground hover:bg-muted transition-all"
                >
                  No
                </button>
              </>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all"
                title="Delete task"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-2 mt-2.5 flex-wrap">
          <PriorityBadge priority={task.priority} />
          <StatusBadge status={task.status} />
          {overdue && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">
              Overdue
            </span>
          )}
        </div>

        {/* Due date */}
        <div className={`flex items-center gap-1.5 mt-3 text-xs ${overdue ? "text-red-400" : "text-muted-foreground"}`}>
          <Calendar size={11} />
          <span>{formatDate(task.dueDate)}</span>
        </div>

        {/* Description expand */}
        {task.description && (
          <button
            onClick={() => setExpanded((p) => !p)}
            className="flex items-center gap-1 mt-2 text-xs text-subtle hover:text-foreground/80 transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? "Hide" : "Show"} details
          </button>
        )}

        {expanded && task.description && (
          <p className="mt-2 text-xs text-foreground/80 leading-relaxed border-t border-border pt-2">
            {task.description}
          </p>
        )}
      </div>

      {/* Quick status change footer */}
      <div className="border-t border-border px-4 py-2.5">
        <button
          onClick={() => onStatusChange(task.id, nextStatus)}
          className="w-full text-xs text-subtle hover:text-indigo-400 transition-colors text-left"
        >
          Move to → <span className="capitalize">{nextStatus.replace("-", " ")}</span>
        </button>
      </div>
    </div>
  );
}
