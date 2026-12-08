"use client";

import { useMemo, useState } from "react";
import { TaskRow } from "@/components/TaskRow";
import type { AppState, Priority, Task } from "@/lib/types";
import { PRIORITIES } from "@/lib/types";
import { addDaysKey, cn, formatNumber, priorityMeta } from "@/lib/utils";

type Props = {
  state: AppState;
  busyIds: number[];
  onComplete: (task: Task) => void;
  onUncomplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onOpenComposer: () => void;
  onClearCompleted: () => void;
  onOpenBulk: () => void;
};

type GroupBy = "due" | "priority" | "area";
type StatusFilter = "open" | "done" | "all";

const priorityRank: Record<string, number> = { epic: 0, high: 1, medium: 2, low: 3 };

export function BoardView({
  state,
  busyIds,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
  onOpenComposer,
  onClearCompleted,
  onOpenBulk,
}: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("open");
  const [groupBy, setGroupBy] = useState<GroupBy>("due");
  const [priorities, setPriorities] = useState<Priority[]>([]);
  const [category, setCategory] = useState<string>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const today = state.stats.today;
  const categories = useMemo(
    () => [...new Set(state.tasks.map((task) => task.category))].sort(),
    [state.tasks],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.tasks.filter((task) => {
      if (status === "open" && task.completed) return false;
      if (status === "done" && !task.completed) return false;
      if (priorities.length > 0 && !priorities.includes(task.priority)) return false;
      if (category !== "all" && task.category !== category) return false;
      if (needle) {
        const haystack = `${task.title} ${task.notes ?? ""} ${task.category}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [state.tasks, status, priorities, category, query]);

  const groups = useMemo(() => {
    const sorted = [...filtered].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.dueDate === null && b.dueDate !== null) return 1;
      if (a.dueDate !== null && b.dueDate === null) return -1;
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
      if (priorityRank[a.priority] !== priorityRank[b.priority]) {
        return priorityRank[a.priority] - priorityRank[b.priority];
      }
      return b.points - a.points;
    });

    const map = new Map<string, Task[]>();
    for (const task of sorted) {
      let key = "";
      if (groupBy === "due") {
        if (task.dueDate === null) key = "No date";
        else if (task.dueDate < today) key = "Overdue";
        else if (task.dueDate === today) key = "Today";
        else if (task.dueDate === addDaysKey(1)) key = "Tomorrow";
        else if (task.dueDate <= addDaysKey(7)) key = "This week";
        else key = "Later";
      } else if (groupBy === "priority") {
        key = priorityMeta(task.priority).label;
      } else {
        key = task.category;
      }
      const existing = map.get(key) ?? [];
      existing.push(task);
      map.set(key, existing);
    }

    const order =
      groupBy === "due"
        ? ["Overdue", "Today", "Tomorrow", "This week", "Later", "No date"]
        : groupBy === "priority"
          ? ["Epic", "High", "Medium", "Low"]
          : categories;

    return [...map.entries()].sort((a, b) => {
      const ai = order.indexOf(a[0]);
      const bi = order.indexOf(b[0]);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [filtered, groupBy, today, categories]);

  const openCount = state.tasks.filter((task) => !task.completed).length;
  const doneCount = state.tasks.length - openCount;
  const openXP = state.tasks
    .filter((task) => !task.completed)
    .reduce((sum, task) => sum + task.points, 0);

  const togglePriority = (value: Priority) => {
    setPriorities((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  };

  return (
    <div className="space-y-5">
      <section className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">
            Everything on your plate
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Quest board
          </h1>
          <p className="mt-1 text-sm text-white/45">
            {openCount} open · {formatNumber(openXP)} XP waiting to be claimed
          </p>
        </div>
        <div className="flex items-center gap-2">
          {doneCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirmClear) {
                  onClearCompleted();
                  setConfirmClear(false);
                } else {
                  setConfirmClear(true);
                  window.setTimeout(() => setConfirmClear(false), 3000);
                }
              }}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs transition",
                confirmClear
                  ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                  : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25 hover:text-white/80",
              )}
            >
              {confirmClear ? `Clear ${doneCount} finished?` : `Clear finished (${doneCount})`}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBulk}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55 transition hover:border-white/25 hover:text-white"
          >
            ⇪ Bulk add
          </button>
          <button
            type="button"
            onClick={onOpenComposer}
            className="rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-3.5 py-2 text-xs font-semibold text-[#1a0f02] shadow-[0_10px_24px_-12px_rgba(251,146,60,0.9)] transition hover:brightness-110"
          >
            + New quest
          </button>
        </div>
      </section>

      <section className="glass animate-fade-up space-y-3 rounded-2xl p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-white/30">
              ⌕
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search quests, notes, areas…"
              aria-label="Search quests"
              className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-8 pr-3 text-sm text-white placeholder:text-white/25 focus:border-amber-300/40 focus:outline-none focus:ring-2 focus:ring-amber-300/20"
            />
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/25 p-1">
            {(
              [
                { id: "open", label: "Open" },
                { id: "done", label: "Done" },
                { id: "all", label: "All" },
              ] as { id: StatusFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatus(item.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition",
                  status === item.id
                    ? "bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    : "text-white/45 hover:text-white/75",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] uppercase tracking-[0.16em] text-white/30">Priority</span>
          {PRIORITIES.map((item) => {
            const active = priorities.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => togglePriority(item.id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition",
                  active
                    ? `${priorityMeta(item.id).chip} border-transparent`
                    : "border-white/10 bg-white/[0.02] text-white/45 hover:border-white/25 hover:text-white/75",
                )}
              >
                {item.label}
              </button>
            );
          })}
          <span className="mx-1 h-4 w-px bg-white/10" />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="Filter by life area"
            className="rounded-full border border-white/10 bg-black/30 px-2.5 py-1 text-[11px] text-white/60 focus:border-white/30 focus:outline-none"
          >
            <option value="all">All areas</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <span className="mx-1 h-4 w-px bg-white/10" />
          <div className="flex items-center gap-1">
            {(
              [
                { id: "due", label: "Due date" },
                { id: "priority", label: "Priority" },
                { id: "area", label: "Area" },
              ] as { id: GroupBy; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setGroupBy(item.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] transition",
                  groupBy === item.id
                    ? "bg-violet-400/15 text-violet-100 ring-1 ring-inset ring-violet-300/30"
                    : "text-white/40 hover:text-white/70",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          {(priorities.length > 0 || category !== "all" || query) && (
            <button
              type="button"
              onClick={() => {
                setPriorities([]);
                setCategory("all");
                setQuery("");
              }}
              className="ml-auto text-[11px] text-white/35 underline-offset-2 hover:text-white/70 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      <section className="space-y-5">
        {groups.map(([name, list]) => (
          <div key={name} className="animate-fade-up">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-white/55">
                {name}
              </h2>
              <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-white/45">
                {list.length}
              </span>
              <span className="text-[10px] text-white/25">
                {formatNumber(list.reduce((sum, task) => sum + (task.completed ? 0 : task.points), 0))} XP
              </span>
              <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
            </div>
            <div className="space-y-2">
              {list.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  today={today}
                  busy={busyIds.includes(task.id)}
                  onComplete={onComplete}
                  onUncomplete={onUncomplete}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>
        ))}

        {groups.length === 0 && (
          <div className="glass rounded-2xl px-6 py-14 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-white/[0.05] text-xl">
              🔍
            </div>
            <p className="text-sm font-semibold text-white">
              {state.tasks.length === 0 ? "Your board is empty" : "No quests match that"}
            </p>
            <p className="mt-1 text-xs text-white/40">
              {state.tasks.length === 0
                ? "Add one quest to start earning XP — or bulk-paste a whole list."
                : "Loosen a filter, or add something new to the board."}
            </p>
            <button
              type="button"
              onClick={onOpenComposer}
              className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/20"
            >
              + Add a quest
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
