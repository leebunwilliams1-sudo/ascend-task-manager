"use client";

import { useState } from "react";
import { Modal } from "@/components/Bits";
import type { TaskDraft } from "@/components/ascend-types";
import type { Priority, Task } from "@/lib/types";
import { CATEGORIES, PRIORITIES } from "@/lib/types";
import { addDaysKey, cn, todayKey } from "@/lib/utils";

type Props = {
  open: boolean;
  task?: Task | null;
  onClose: () => void;
  onSubmit: (draft: TaskDraft) => Promise<boolean>;
  defaultDueDate?: string | null;
  today?: string;
};

export function TaskComposer(props: Props) {
  const { open, task, onClose } = props;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Edit quest" : "New quest"}
      subtitle={
        task
          ? "Sharpen the details, keep the momentum."
          : "Small quests. Serious XP. Start with one."
      }
    >
      {open && <ComposerForm key={task ? `edit-${task.id}` : "new"} {...props} />}
    </Modal>
  );
}

function ComposerForm({ task, onClose, onSubmit, defaultDueDate, today }: Omit<Props, "open">) {
  const customDefault = task && !(CATEGORIES as readonly string[]).includes(task.category);
  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [category, setCategory] = useState<string>(task?.category ?? "Personal");
  const [customCategory, setCustomCategory] = useState(customDefault ? task?.category ?? "" : "");
  const [showCustom, setShowCustom] = useState(Boolean(customDefault));
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [points, setPoints] = useState(task?.points ?? 20);
  const [pointsTouched, setPointsTouched] = useState(Boolean(task));
  const [dueDate, setDueDate] = useState<string | null>(
    task ? task.dueDate : defaultDueDate === undefined ? today ?? todayKey() : defaultDueDate,
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const choosePriority = (next: Priority) => {
    setPriority(next);
    if (!pointsTouched) {
      setPoints(PRIORITIES.find((item) => item.id === next)?.points ?? 20);
    }
  };

  const submit = async () => {
    if (!title.trim()) {
      setError("Give this quest a name — future you needs to know what to crush.");
      return;
    }
    setSaving(true);
    const finalCategory = showCustom && customCategory.trim() ? customCategory.trim() : category;
    const ok = await onSubmit({
      title: title.trim(),
      notes: notes.trim(),
      category: finalCategory,
      priority,
      points,
      dueDate,
    });
    setSaving(false);
    if (ok) onClose();
    else setError("That didn't save. Try once more.");
  };

  const baseToday = today ?? todayKey();
  const dateChips = [
    { label: "Today", value: baseToday },
    { label: "Tomorrow", value: addDaysKey(1, baseToday) },
    { label: "Next week", value: addDaysKey(7) },
    { label: "No date", value: null },
  ];

  return (
    <div className="space-y-4">
        <div>
          <label htmlFor="quest-title" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Quest
          </label>
          <input
            id="quest-title"
            autoFocus
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            placeholder="Ship the landing page, call the dentist, run 5k…"
            maxLength={180}
            className={cn(
              "w-full rounded-xl border bg-black/30 px-3.5 py-3 text-base text-white placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-amber-300/40 sm:text-[15px]",
              error ? "border-rose-400/60" : "border-white/10 focus:border-amber-300/50",
            )}
          />
          {error && <p className="mt-1.5 text-xs text-rose-300">{error}</p>}
        </div>

        <div>
          <label htmlFor="quest-notes" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Notes <span className="text-white/25 normal-case tracking-normal">(optional)</span>
          </label>
          <textarea
            id="quest-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            maxLength={800}
            placeholder="First step, link, or why it matters…"
            className="w-full resize-none rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-base text-white placeholder:text-white/25 focus:border-amber-300/50 focus:outline-none focus:ring-2 focus:ring-amber-300/40 sm:text-sm"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">Priority</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRIORITIES.map((item) => {
              const active = priority === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => choosePriority(item.id)}
                  className={cn(
                    "rounded-xl border px-2.5 py-2 text-left transition-all duration-200",
                    active
                      ? "border-amber-300/60 bg-amber-300/10 shadow-[0_0_20px_-8px_rgba(251,191,36,0.8)]"
                      : "border-white/10 bg-white/[0.03] hover:border-white/25",
                  )}
                >
                  <span className={cn("block text-xs font-semibold", active ? "text-amber-200" : "text-white/70")}>
                    {item.label}
                  </span>
                  <span className="block text-[10px] text-white/35">+{item.points} XP</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">Life area</span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setCategory(item);
                    setShowCustom(false);
                  }}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] transition",
                    !showCustom && category === item
                      ? "border-violet-300/60 bg-violet-400/15 text-violet-100"
                      : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25 hover:text-white/80",
                  )}
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCustom(true)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition",
                  showCustom
                    ? "border-violet-300/60 bg-violet-400/15 text-violet-100"
                    : "border-dashed border-white/15 text-white/40 hover:text-white/70",
                )}
              >
                + custom
              </button>
            </div>
            {showCustom && (
              <input
                value={customCategory}
                onChange={(event) => setCustomCategory(event.target.value)}
                placeholder="e.g. Side project"
                maxLength={40}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-2.5 py-2 text-base text-white placeholder:text-white/25 focus:border-violet-300/50 focus:outline-none sm:py-1.5 sm:text-xs"
              />
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">XP reward</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease XP"
                onClick={() => {
                  setPointsTouched(true);
                  setPoints((value) => Math.max(5, value - 5));
                }}
                className="h-10 w-10 rounded-lg border border-white/10 bg-white/[0.04] text-base text-white/70 transition hover:border-white/30 hover:text-white sm:h-9 sm:w-9"
              >
                −
              </button>
              <div className="flex-1 rounded-lg border border-white/10 bg-black/30 py-2 text-center font-mono text-sm tabular-nums text-amber-200">
                {points} XP
              </div>
              <button
                type="button"
                aria-label="Increase XP"
                onClick={() => {
                  setPointsTouched(true);
                  setPoints((value) => Math.min(200, value + 5));
                }}
                className="h-10 w-10 rounded-lg border border-white/10 bg-white/[0.04] text-base text-white/70 transition hover:border-white/30 hover:text-white sm:h-9 sm:w-9"
              >
                +
              </button>
            </div>
            <p className="mt-1 text-[10.5px] text-white/30">Chain completions for up to 2.5× this reward.</p>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">Due</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {dateChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setDueDate(chip.value)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] transition",
                  dueDate === chip.value
                    ? "border-sky-300/60 bg-sky-400/15 text-sky-100"
                    : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25 hover:text-white/80",
                )}
              >
                {chip.label}
              </button>
            ))}
            <input
              type="date"
              value={dueDate ?? ""}
              onChange={(event) => setDueDate(event.target.value || null)}
              className="rounded-full border border-white/10 bg-black/30 px-2.5 py-1.5 text-base text-white/70 focus:border-sky-300/50 focus:outline-none [color-scheme:dark] sm:py-1 sm:text-[11px]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-3.5 py-3 text-sm text-white/60 transition hover:border-white/25 hover:text-white sm:py-2.5"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={saving}
            className="group relative flex-1 overflow-hidden rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-4 py-3 text-sm font-semibold text-[#1a0f02] shadow-[0_10px_30px_-12px_rgba(251,146,60,0.9)] transition hover:brightness-110 disabled:opacity-60 sm:flex-none sm:py-2.5"
          >
            <span className="relative">{saving ? "Saving…" : task ? "Save changes" : "Add quest"}</span>
          </button>
        </div>
    </div>
  );
}
