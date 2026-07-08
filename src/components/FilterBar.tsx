import { Search, SlidersHorizontal } from "lucide-react";
import type { Filters, SortKey, SortDir } from "../types";

interface Props {
  filters: Filters;
  sortKey: SortKey;
  sortDir: SortDir;
  onFiltersChange: (f: Filters) => void;
  onSortChange: (key: SortKey, dir: SortDir) => void;
}

export default function FilterBar({ filters, sortKey, sortDir, onFiltersChange, onSortChange }: Props) {
  const selectClass =
    "neu-input rounded-lg px-3 py-2 text-sm text-foreground/90 focus:outline-none transition-all cursor-pointer";

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      onSortChange(key, sortDir === "asc" ? "desc" : "asc");
    } else {
      onSortChange(key, "asc");
    }
  }

  const sortBtn = (key: SortKey, label: string) => (
    <button
      key={key}
      onClick={() => toggleSort(key)}
      className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
        sortKey === key
          ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
          : "neu-btn text-muted-foreground hover:text-foreground/90"
      }`}
    >
      {label} {sortKey === key ? (sortDir === "asc" ? "↑" : "↓") : ""}
    </button>
  );

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
        <input
          className="neu-input w-full rounded-lg pl-9 pr-4 py-2.5 text-sm text-foreground placeholder-subtle focus:outline-none transition-all"
          placeholder="Search tasks..."
          value={filters.search}
          onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
        />
      </div>

      {/* Filters + Sort row */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0">
            <SlidersHorizontal size={12} />
            <span>Filter:</span>
          </div>

          <select
            className={selectClass}
            value={filters.status}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as Filters["status"] })}
          >
            <option value="all">All Status</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="done">Done</option>
          </select>

          <select
            className={selectClass}
            value={filters.priority}
            onChange={(e) => onFiltersChange({ ...filters, priority: e.target.value as Filters["priority"] })}
          >
            <option value="all">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2 sm:ml-auto min-w-0">
          <span className="text-xs text-muted-foreground shrink-0">Sort:</span>
          <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 py-0.5 sm:overflow-visible sm:mx-0 sm:px-0">
            {sortBtn("dueDate", "Due")}
            {sortBtn("priority", "Priority")}
            {sortBtn("createdAt", "Created")}
            {sortBtn("title", "Title")}
          </div>
        </div>
      </div>
    </div>
  );
}
