import { useState, useEffect, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Task, Priority, Status } from "../types";

interface Props {
  task?: Task | null;
  // Returns per-field API errors if the server rejected the request
  onSave: (
    data: Omit<Task, "id" | "createdAt" | "updatedAt">
  ) => Promise<void>;
  onClose: () => void;
  /** API-level field errors forwarded from the parent after a failed save */
  apiErrors?: Record<string, string>;
}

// Mirrors the backend express-validator rules exactly
const RULES = {
  title: { min: 3, max: 150 },
  description: { max: 1000 },
};

type FieldErrors = Partial<Record<"title" | "description" | "dueDate" | "form", string>>;

function clientValidate(
  title: string,
  description: string,
  dueDate: string
): FieldErrors {
  const errs: FieldErrors = {};
  const t = title.trim();
  if (!t) {
    errs.title = "Title is required.";
  } else if (t.length < RULES.title.min) {
    errs.title = `Title must be at least ${RULES.title.min} characters.`;
  } else if (t.length > RULES.title.max) {
    errs.title = `Title must not exceed ${RULES.title.max} characters.`;
  }
  if (description.trim().length > RULES.description.max) {
    errs.description = `Description must not exceed ${RULES.description.max} characters.`;
  }
  if (!dueDate) {
    errs.dueDate = "Due date is required.";
  }
  return errs;
}

export default function TaskForm({ task, onSave, onClose, apiErrors }: Props) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [status, setStatus] = useState<Status>(task?.status ?? "todo");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  // Merge incoming API errors into local error state whenever they change
  useEffect(() => {
    if (apiErrors && Object.keys(apiErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...apiErrors }));
      triggerShake();
    }
  }, [apiErrors]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  function triggerShake() {
    setShake(true);
    setTimeout(() => setShake(false), 450);
  }

  function clearField(field: keyof FieldErrors) {
    setErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const clientErrs = clientValidate(title, description, dueDate);
    if (Object.keys(clientErrs).length > 0) {
      setErrors(clientErrs);
      triggerShake();
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        dueDate,
      });
      // parent closes the modal on success
    } catch {
      // parent handles API errors and passes them back via apiErrors prop
    } finally {
      setSubmitting(false);
    }
  }

  const hasErrors = Object.keys(errors).length > 0;
  const inputBase =
    "w-full bg-[#1a1f32] border rounded-lg px-3 py-2 text-sm text-[#e8eaf0] placeholder-[#4a5070] focus:outline-none transition-all";
  const inputOk = "border-white/[0.08] focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30";
  const inputErr = "border-red-500/50 focus:border-red-500/60 focus:ring-1 focus:ring-red-500/20";
  const labelClass = "block text-xs font-medium text-[#6b7094] mb-1.5 uppercase tracking-wider";

  function fieldClass(field: keyof FieldErrors) {
    return `${inputBase} ${errors[field] ? inputErr : inputOk}`;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="relative w-full max-w-lg bg-[#131829] rounded-2xl border border-white/[0.07] shadow-2xl"
        style={{ animation: shake ? "shake 0.4s ease" : undefined }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.06]">
          <div>
            <h2 className="text-base font-semibold text-[#e8eaf0]">
              {task ? "Edit Task" : "New Task"}
            </h2>
            <p className="text-xs text-[#6b7094] mt-0.5">
              {task ? "Update task details below" : "Fill in the details to create a task"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-[#6b7094] hover:text-[#e8eaf0] hover:bg-white/[0.05] transition-all"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form-level API error (not tied to a specific field) */}
        {errors.form && (
          <div className="mx-6 mt-4 px-3 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
            {errors.form}
          </div>
        )}

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4" noValidate>
          {/* Title */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={labelClass.replace("mb-1.5", "")}>Title *</label>
              <span className={`text-xs ${title.length > RULES.title.max ? "text-red-400" : "text-[#4a5070]"}`}>
                {title.length}/{RULES.title.max}
              </span>
            </div>
            <input
              className={fieldClass("title")}
              placeholder="e.g. Refactor authentication module"
              value={title}
              maxLength={RULES.title.max + 1}
              onChange={(e) => { setTitle(e.target.value); clearField("title"); }}
            />
            {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={labelClass.replace("mb-1.5", "")}>Description</label>
              <span className={`text-xs ${description.length > RULES.description.max ? "text-red-400" : "text-[#4a5070]"}`}>
                {description.length}/{RULES.description.max}
              </span>
            </div>
            <textarea
              className={`${fieldClass("description")} resize-none`}
              rows={3}
              placeholder="Add more context about this task..."
              value={description}
              maxLength={RULES.description.max + 1}
              onChange={(e) => { setDescription(e.target.value); clearField("description"); }}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-400">{errors.description}</p>
            )}
          </div>

          {/* Priority + Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Priority</label>
              <select
                className={fieldClass("title").replace(errors.title ? inputErr : inputOk, inputOk)}
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                className={`${inputBase} ${inputOk}`}
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
              >
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className={labelClass}>Due Date *</label>
            <input
              type="date"
              className={fieldClass("dueDate")}
              value={dueDate}
              onChange={(e) => { setDueDate(e.target.value); clearField("dueDate"); }}
            />
            {errors.dueDate && <p className="mt-1 text-xs text-red-400">{errors.dueDate}</p>}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 px-4 py-2.5 rounded-lg border border-white/[0.08] text-sm text-[#a8adc0] hover:text-[#e8eaf0] hover:bg-white/[0.04] transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || hasErrors}
              className="flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting && (
                <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z" />
                </svg>
              )}
              {task ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20%      { transform: translateX(-6px); }
          40%      { transform: translateX(6px); }
          60%      { transform: translateX(-4px); }
          80%      { transform: translateX(4px); }
        }
      `}</style>
    </div>
  );
}
