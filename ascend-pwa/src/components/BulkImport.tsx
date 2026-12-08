"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/Bits";
import type { TaskDraft } from "@/components/ascend-types";
import type { Priority } from "@/lib/types";
import { CATEGORIES, PRIORITIES } from "@/lib/types";
import { addDaysKey, cn, todayKey } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  onImport: (drafts: TaskDraft[]) => Promise<boolean>;
  today?: string;
};

const EXAMPLE = `Finish the pitch deck
Book dentist appointment
Walk 8,000 steps
Read 20 pages
Reply to Sam about the trip`;

export function BulkImport(props: Props) {
  const { open, onClose } = props;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bulk add quests"
      subtitle="Dump the list in your head. One line each — we will turn them into XP."
      width="max-w-xl"
    >
      {open && <BulkImportForm key={open ? "open" : "closed"} {...props} />}
    </Modal>
  );
}

function BulkImportForm({ onClose, onImport, today }: Omit<Props, "open">) {
  const baseToday = today ?? todayKey();
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [category, setCategory] = useState<string>("Personal");
  const [dueDate, setDueDate] = useState<string | null>(baseToday);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lines = useMemo(
    () =>
      text
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
        .filter(Boolean)
        .slice(0, 80),
    [text],
  );

  const points = PRIORITIES.find((item) => item.id === priority)?.points ?? 20;

  const submit = async () => {
    if (lines.length === 0) {
      setError("Paste at least one line. One quest per line.");
      return;
    }
    setImporting(true);
    const drafts: TaskDraft[] = lines.map((line) => ({
      title: line.slice(0, 180),
      notes: "",
      category,
      priority,
      points,
      dueDate,
    }));
    const ok = await onImport(drafts);
    setImporting(false);
    if (ok) onClose();
    else setError("Import failed. Give it another go.");
  };

  return (
    <div className="space-y-3.5">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="bulk-lines"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40"
            >
              Your list
            </label>
            <button
              type="button"
              onClick={() => setText(EXAMPLE)}
              className="text-[10.5px] text-amber-200/70 underline-offset-2 hover:text-amber-200 hover:underline"
            >
              use an example
            </button>
          </div>
          <textarea
            id="bulk-lines"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
            rows={7}
            placeholder={"Finish the pitch deck\nBook dentist appointment\nWalk 8,000 steps"}
            className={cn(
              "w-full resize-y rounded-xl border bg-black/30 px-3.5 py-3 font-mono text-base leading-relaxed text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-amber-300/30 sm:text-[13px]",
              error ? "border-rose-400/60" : "border-white/10 focus:border-amber-300/40",
            )}
          />
          <div className="mt-1 flex items-center justify-between text-[10.5px]">
            <span className={error ? "text-rose-300" : "text-white/30"}>
              {error ?? "Bullets and numbering are stripped automatically."}
            </span>
            <span className="font-mono tabular-nums text-white/40">{lines.length} quests</span>
          </div>
        </div>

        {lines.length > 0 && (
          <div className="max-h-24 space-y-1 overflow-y-auto rounded-xl border border-white/[0.07] bg-white/[0.02] p-2">
            {lines.map((line, index) => (
              <div key={`${line}-${index}`} className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-white/25">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="truncate text-[12px] text-white/70">{line}</p>
                <span className="ml-auto shrink-0 font-mono text-[10px] text-amber-200/60">
                  +{points}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
              Priority for all
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {PRIORITIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPriority(item.id)}
                  className={cn(
                    "rounded-lg border px-1 py-1.5 text-[10.5px] transition",
                    priority === item.id
                      ? "border-amber-300/60 bg-amber-300/10 text-amber-200"
                      : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
              Due for all
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "Today", value: baseToday },
                { label: "Tomorrow", value: addDaysKey(1) },
                { label: "No date", value: null },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setDueDate(chip.value)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[10.5px] transition",
                    dueDate === chip.value
                      ? "border-sky-300/60 bg-sky-400/15 text-sky-100"
                      : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25",
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Life area
          </span>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[10.5px] transition",
                  category === item
                    ? "border-violet-300/60 bg-violet-400/15 text-violet-100"
                    : "border-white/10 bg-white/[0.03] text-white/50 hover:border-white/25",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[10.5px] text-white/30">
            Up to 80 at once · {lines.length * points} XP available
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-3 py-2 text-xs text-white/60 transition hover:border-white/25 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={importing || lines.length === 0}
              className="rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 px-4 py-2.5 text-xs font-semibold text-[#1a0f02] transition hover:brightness-110 disabled:opacity-40 sm:py-2"
            >
              {importing ? "Importing…" : `Import ${lines.length || ""} quest${lines.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
    </div>
  );
}
