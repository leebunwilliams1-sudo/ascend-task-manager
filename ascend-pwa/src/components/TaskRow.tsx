"use client";

import { useState } from "react";
import type { Task } from "@/lib/types";
import { cn, dueLabel, priorityMeta } from "@/lib/utils";

type Props = {
  task: Task;
  today: string;
  busy: boolean;
  onComplete: (task: Task) => void;
  onUncomplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  compact?: boolean;
};

const BURST = Array.from({ length: 10 }, (_, index) => {
  const angle = (index / 10) * Math.PI * 2;
  return { x: Math.cos(angle) * 22, y: Math.sin(angle) * 22 };
});

export function TaskRow({
  task,
  today,
  busy,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
  compact = false,
}: Props) {
  const [bursting, setBursting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const meta = priorityMeta(task.priority);
  const overdue = !task.completed && task.dueDate !== null && task.dueDate < today;
  const dueToday = !task.completed && task.dueDate === today;

  const handleToggle = () => {
    if (busy) return;
    if (task.completed) {
      onUncomplete(task);
      return;
    }
    setBursting(true);
    window.setTimeout(() => setBursting(false), 750);
    onComplete(task);
  };

  return (
    <div
      className={cn(
        "group relative flex items-start gap-3 rounded-2xl border p-3 transition-all duration-300",
        task.completed
          ? "task-done border-white/[0.05] bg-white/[0.015]"
          : "border-white/[0.08] bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]",
        busy && "opacity-70",
        compact ? "sm:p-3" : "sm:p-4",
      )}
    >
      <div className="relative mt-0.5 shrink-0">
        <button
          type="button"
          onClick={handleToggle}
          disabled={busy}
          aria-pressed={task.completed}
          aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`}
          className={cn(
            "relative grid h-7 w-7 place-items-center rounded-lg border transition-all duration-300 focus-visible:outline sm:h-6 sm:w-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300",
            task.completed
              ? "checked border-transparent bg-gradient-to-br from-emerald-400 to-teal-500 shadow-[0_0_18px_-4px_rgba(52,211,153,0.8)]"
              : "border-white/20 bg-black/20 hover:border-amber-300/70 hover:bg-amber-300/10",
            bursting && "animate-ring-pulse",
          )}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className={cn("h-4 w-4 text-[#04120c]", task.completed ? "opacity-100" : "opacity-0")}
            aria-hidden
          >
            <path
              className="checkbox-check"
              d="M5 12.5L10 17.5L19 7.5"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {bursting && (
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {BURST.map((particle, index) => (
              <span
                key={index}
                className="burst-particle"
                style={{
                  left: "50%",
                  top: "50%",
                  background: ["#fbbf24", "#f472b6", "#34d399", "#a78bfa"][index % 4],
                  ["--bx" as string]: `${particle.x}px`,
                  ["--by" as string]: `${particle.y}px`,
                  animationDelay: `${index * 12}ms`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
          <p className="task-title min-w-0 break-words text-[15px] font-medium leading-snug text-white/90">
            {task.title}
          </p>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ring-1 ring-inset",
              task.completed
                ? "bg-emerald-500/10 text-emerald-300 ring-emerald-400/25"
                : "bg-amber-400/10 text-amber-200 ring-amber-300/25",
            )}
          >
            {task.completed ? `+${task.awardedPoints || task.points} XP` : `${task.points} XP`}
          </span>
        </div>

        {task.notes && !task.completed && (
          <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-white/40">{task.notes}</p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ring-1 ring-inset",
              meta.chip,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
            {meta.label}
          </span>
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10.5px] text-white/55 ring-1 ring-inset ring-white/10">
            {task.category}
          </span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10.5px] ring-1 ring-inset",
              overdue
                ? "bg-rose-500/15 text-rose-200 ring-rose-400/30"
                : dueToday
                  ? "bg-amber-400/10 text-amber-200 ring-amber-300/25"
                  : "bg-white/[0.04] text-white/40 ring-white/10",
            )}
          >
            <span suppressHydrationWarning>
              {overdue ? "⚠ " : dueToday ? "◉ " : ""}
              {task.completed ? "Logged" : dueLabel(task.dueDate, today)}
            </span>
          </span>
          {task.completed && task.completedAt && (
            <span className="text-[10.5px] text-emerald-300/60">✓ energy banked</span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity duration-200 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-[12px] text-white/60 transition active:bg-white/10 hover:border-white/25 hover:text-white sm:h-7 sm:w-7 sm:text-[11px]"
        >
          ✎
        </button>
        {confirmDelete ? (
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Confirm delete ${task.title}`}
            className="grid h-7 place-items-center rounded-lg border border-rose-400/40 bg-rose-500/20 px-1.5 text-[10px] font-semibold text-rose-200 transition hover:bg-rose-500/30"
          >
            sure?
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(true);
              window.setTimeout(() => setConfirmDelete(false), 2600);
            }}
            aria-label={`Delete ${task.title}`}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-[12px] text-white/40 transition active:bg-rose-500/10 hover:border-rose-400/40 hover:text-rose-300 sm:h-7 sm:w-7 sm:text-[11px]"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
