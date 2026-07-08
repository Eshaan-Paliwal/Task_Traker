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
      className={`group bg-[#131829] border rounded-xl transition-all duration-200 hover:border-indigo-500/30 hover:shadow-lg hover:shadow-indigo-500/5 ${
        task.status === "done" ? "opacity-60" : ""
      } ${overdue ? "border-red-500/20" : "border-white/[0.06]"}`}
    >
      <div className="p-4">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3
              className={`text-sm font-medium leading-snug truncate ${
                task.status === "done" ? "line-through text-[#6b7094]" : "text-[#e8eaf0]"
              }`}
            >
              {task.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(task)}
              className="p-1.5 rounded-lg text-[#6b7094] hover:text-indigo-400 hover:bg-indigo-500/10 transition-all"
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
                  className="px-2 py-1 rounded-lg text-xs text-[#6b7094] hover:bg-white/[0.05] transition-all"
                >
                  No
                </button>
              </>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="p-1.5 rounded-lg text-[#6b7094] hover:text-red-400 hover:bg-red-500/10 transition-all"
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
        <div className={`flex items-center gap-1.5 mt-3 text-xs ${overdue ? "text-red-400" : "text-[#6b7094]"}`}>
          <Calendar size={11} />
          <span>{formatDate(task.dueDate)}</span>
        </div>

        {/* Description expand */}
        {task.description && (
          <button
            onClick={() => setExpanded((p) => !p)}
            className="flex items-center gap-1 mt-2 text-xs text-[#4a5070] hover:text-[#a8adc0] transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? "Hide" : "Show"} details
          </button>
        )}

        {expanded && task.description && (
          <p className="mt-2 text-xs text-[#a8adc0] leading-relaxed border-t border-white/[0.05] pt-2">
            {task.description}
          </p>
        )}
      </div>

      {/* Quick status change footer */}
      <div className="border-t border-white/[0.04] px-4 py-2.5">
        <button
          onClick={() => onStatusChange(task.id, nextStatus)}
          className="w-full text-xs text-[#4a5070] hover:text-indigo-400 transition-colors text-left"
        >
          Move to → <span className="capitalize">{nextStatus.replace("-", " ")}</span>
        </button>
      </div>
    </div>
  );
}
