"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ProgressDots, Ring, TierEmblem, XpBar } from "@/components/Bits";
import { SavedBadge } from "@/components/InstallApp";
import { TaskRow } from "@/components/TaskRow";
import type { ChainState } from "@/components/ascend-types";
import type { AppState, Task } from "@/lib/types";
import { TIERS, tierProgress } from "@/lib/tiers";
import { quoteOfTheDay } from "@/lib/quotes";
import { addDaysKey, cn, formatNumber, greeting } from "@/lib/utils";

type Props = {
  state: AppState;
  busyIds: number[];
  chain: ChainState | null;
  onComplete: (task: Task) => void;
  onUncomplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onQuickAdd: (title: string) => Promise<boolean>;
  onOpenComposer: () => void;
  onGoToTiers: () => void;
  onInstall?: () => void;
  saveStatus?: { savedAt: number | null; online: boolean; syncing: boolean };
};

const priorityRank: Record<string, number> = { epic: 0, high: 1, medium: 2, low: 3 };

const subscribeNoop = () => () => {};
const serverGreeting = () => "Welcome back";

const STARTER_QUESTS = [
  { title: "Write down my top 3 priorities", category: "Work" },
  { title: "Move my body for 20 minutes", category: "Health" },
  { title: "Clear one thing I've been avoiding", category: "Personal" },
  { title: "Read 10 pages", category: "Learning" },
  { title: "Tidy one surface in my home", category: "Home" },
  { title: "Plan tomorrow in 5 minutes", category: "Personal" },
];

function sortTasks(list: Task[], today: string): Task[] {
  return [...list].sort((a, b) => {
    const aOverdue = a.dueDate !== null && a.dueDate < today ? 0 : 1;
    const bOverdue = b.dueDate !== null && b.dueDate < today ? 0 : 1;
    if (aOverdue !== bOverdue) return aOverdue - bOverdue;
    if (priorityRank[a.priority] !== priorityRank[b.priority]) {
      return priorityRank[a.priority] - priorityRank[b.priority];
    }
    return a.points - b.points;
  });
}

export function TodayView({
  state,
  busyIds,
  chain,
  onComplete,
  onUncomplete,
  onEdit,
  onDelete,
  onQuickAdd,
  onOpenComposer,
  onGoToTiers,
  onInstall,
  saveStatus,
}: Props) {
  const [quickTitle, setQuickTitle] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  // Greeting depends on the device clock; render a neutral one on the server.
  const hello = useSyncExternalStore(subscribeNoop, greeting, serverGreeting);

  // Only tick while a chain is live — no 1Hz re-renders on idle phones.
  useEffect(() => {
    if (!chain) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [chain]);

  const { stats, profile } = state;
  const today = stats.today;
  const progress = tierProgress(stats.totalPoints);
  const nextTier = progress.next;
  const quote = quoteOfTheDay(today);

  const open = useMemo(() => state.tasks.filter((task) => !task.completed), [state.tasks]);
  const focus = useMemo(
    () => sortTasks(open.filter((task) => !task.dueDate || task.dueDate <= today), today),
    [open, today],
  );
  const upcoming = useMemo(
    () =>
      sortTasks(open.filter((task) => task.dueDate !== null && task.dueDate > today), today).slice(0, 3),
    [open, today],
  );
  const doneToday = useMemo(
    () =>
      state.tasks.filter(
        (task) => task.completed && task.completedAt && task.completedAt.slice(0, 10) === today,
      ),
    [state.tasks, today],
  );

  const isBrandNew = state.tasks.length === 0 && state.stats.completedTotal === 0;
  const goal = profile.dailyGoal;
  const goalRatio = Math.min(1, stats.completedToday / goal);
  const chainSeconds = chain
    ? Math.max(0, Math.ceil((chain.expiresAt - Math.max(now, chain.expiresAt - 5 * 60 * 1000)) / 1000))
    : 0;
  const chainRatio = chain ? Math.max(0, Math.min(1, chainSeconds / 300)) : 0;
  const chainLive = chain !== null && chainRatio > 0;

  const submitQuick = async () => {
    if (!quickTitle.trim() || quickSaving) return;
    setQuickSaving(true);
    const ok = await onQuickAdd(quickTitle.trim());
    setQuickSaving(false);
    if (ok) setQuickTitle("");
  };

  const todayXP = stats.pointsToday;

  return (
    <div className="space-y-5">
      <section className="animate-fade-up">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35"
              suppressHydrationWarning
            >
              {new Date(`${today}T12:00:00Z`).toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {hello}, <span className="tier-gradient-text">{profile.name}</span>
            </h1>
            <p className="mt-1 text-sm text-white/45">
              {isBrandNew
                ? "Brand-new board, zero XP. Add your first quest and the ladder starts moving."
                : focus.length > 0
                  ? `${focus.length} quest${focus.length === 1 ? "" : "s"} standing between you and a better day.`
                  : "Every quest is cleared. You are officially dangerous."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {saveStatus && (
              <div className="sm:hidden">
                <SavedBadge
                  savedAt={saveStatus.savedAt}
                  online={saveStatus.online}
                  syncing={saveStatus.syncing}
                />
              </div>
            )}
            <div className="flex items-center gap-2 rounded-full border border-orange-400/25 bg-orange-500/10 px-3 py-1.5">
              <span className="animate-flame text-base">🔥</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-orange-200">
                {stats.streak}
              </span>
              <span className="text-[11px] text-orange-200/60">day streak</span>
            </div>
            {stats.overdueCount > 0 && (
              <div className="flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200">
                <span>⚠</span> {stats.overdueCount} overdue
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div
          className="glass animate-fade-up relative overflow-hidden rounded-3xl p-5 sm:p-6"
          style={{ ["--tier-a" as string]: progress.tier.from, ["--tier-b" as string]: progress.tier.to }}
        >
          <div
            className="animate-glow pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full blur-3xl"
            style={{ background: `radial-gradient(circle, ${progress.tier.glow}55, transparent 65%)` }}
          />
          <div className="relative flex items-start gap-4">
            <div className="relative">
              <div
                className="absolute -inset-2 rounded-full border border-dashed opacity-30 animate-spin-slow"
                style={{ borderColor: progress.tier.glow }}
              />
              <TierEmblem tier={progress.tier} size={68} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
                  Tier {progress.tier.index + 1} of {TIERS.length}
                </p>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    color: progress.tier.from,
                    background: `${progress.tier.glow}1f`,
                    boxShadow: `inset 0 0 0 1px ${progress.tier.glow}40`,
                  }}
                >
                  {progress.isMax ? "Maxed" : "In progress"}
                </span>
              </div>
              <h2 className="tier-gradient-text mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">
                {progress.tier.name}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-white/45">{progress.tier.flavor}</p>
            </div>
            <div className="hidden shrink-0 text-right sm:block">
              <p className="font-mono text-3xl font-semibold tabular-nums text-white">
                {formatNumber(stats.totalPoints)}
              </p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">lifetime XP</p>
            </div>
          </div>

          <div className="relative mt-5">
            <XpBar
              tier={progress.tier}
              next={nextTier}
              ratio={progress.ratio}
              intoTier={progress.intoTier}
              span={progress.span}
              totalPoints={stats.totalPoints}
            />
          </div>

          <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] text-white/45">
              {nextTier && (
                <>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/[0.06] text-xs ring-1 ring-inset ring-white/10">
                    {nextTier.icon}
                  </span>
                  <span>
                    Unlocks <span className="text-white/80">{nextTier.name}</span> at{" "}
                    <span className="font-mono tabular-nums text-amber-200">
                      {formatNumber(nextTier.threshold)} XP
                    </span>
                  </span>
                </>
              )}
              {!nextTier && <span>You reached the top. Time to write a new ladder.</span>}
            </div>
            <button
              type="button"
              onClick={onGoToTiers}
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-white/65 transition hover:border-white/25 hover:text-white"
            >
              View the 25-tier path
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
          </div>
        </div>

        <div className="glass animate-fade-up relative overflow-hidden rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/40">
                Daily mission
              </p>
              <h3 className="mt-0.5 text-base font-semibold text-white">
                {stats.completedToday >= goal ? "Mission complete" : `${goal - stats.completedToday} to go today`}
              </h3>
            </div>
            <Ring value={stats.completedToday} max={goal} size={72} stroke={7} color="#fbbf24">
              <div>
                <div className="font-mono text-base font-semibold tabular-nums text-white">
                  {stats.completedToday}/{goal}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-white/35">quests</div>
              </div>
            </Ring>
          </div>
          <div className="mt-4">
            <ProgressDots value={stats.completedToday} max={goal} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/[0.07] bg-black/20 p-2.5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-white/35">XP today</p>
              <p
                className={cn(
                  "font-mono text-lg font-semibold tabular-nums",
                  todayXP < 0 ? "text-rose-300" : "text-amber-200",
                )}
              >
                {todayXP >= 0 ? "+" : ""}
                {formatNumber(todayXP)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-black/20 p-2.5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-white/35">Best streak</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-white">
                {stats.bestStreak}
                <span className="ml-1 text-[10px] font-normal text-white/35">days</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenComposer}
            className="mt-3 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 py-2.5 text-sm font-semibold text-[#1a0f02] shadow-[0_12px_30px_-14px_rgba(251,146,60,0.9)] transition hover:brightness-110 active:scale-[0.99]"
          >
            + Add a quest
          </button>
          <p className="mt-3 text-center text-[11px] text-white/30">
            Hit the goal for a bonus +25 XP.
          </p>
        </div>
      </section>

      <section className="glass animate-fade-up rounded-2xl p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={cn("text-lg", stats.streak > 0 ? "animate-flame" : "opacity-60")}>🔥</span>
            <div>
              <p className="text-[12.5px] font-semibold text-white/85">
                {stats.streak > 0 ? `${stats.streak}-day streak` : "Streak starts with one quest"}
                <span className="ml-1.5 font-normal text-white/35">
                  · best {stats.bestStreak}
                </span>
              </p>
              <p className="text-[11px] text-white/40">
                {stats.streakAtRisk
                  ? "Finish one quest today to keep it alive — it resets at midnight."
                  : stats.completedToday > 0
                    ? "Today is counted. Anything else is bonus XP."
                    : "One quest today starts a brand-new streak."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {stats.week.map((day) => {
              const isToday = day.day === today;
              const active = day.count > 0;
              return (
                <div key={day.day} className="flex flex-col items-center gap-1">
                  <span
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-full text-[11px] font-bold transition-all duration-500",
                      active
                        ? "bg-gradient-to-br from-amber-300 to-orange-500 text-[#1a0f02] shadow-[0_0_16px_-4px_rgba(251,146,60,0.9)]"
                        : isToday
                          ? "border border-dashed border-amber-300/60 text-amber-200/70"
                          : "border border-white/10 text-white/20",
                    )}
                    title={`${day.label}: ${day.count} quest${day.count === 1 ? "" : "s"}`}
                  >
                    {active ? "✓" : isToday ? "•" : ""}
                  </span>
                  <span
                    className={cn(
                      "text-[9px] uppercase tracking-wide",
                      isToday ? "text-amber-200/80" : "text-white/30",
                    )}
                  >
                    {day.label.slice(0, 1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className={cn(
          "relative overflow-hidden rounded-2xl border px-4 py-3 transition-all duration-500",
          chainLive
            ? "border-amber-300/40 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent"
            : "border-white/[0.07] bg-white/[0.025]",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={cn("text-xl", chainLive ? "animate-flame" : "opacity-50")}>⚡</span>
            <div>
              <p className="text-xs font-semibold text-white/85">
                {chainLive ? (
                  <>
                    Chain live — <span className="text-amber-200">×{chain?.multiplier.toFixed(2)}</span> XP
                  </>
                ) : (
                  "Chain bonus is idle"
                )}
              </p>
              <p className="text-[11px] text-white/40">
                {chainLive
                  ? `Finish another quest within ${Math.floor(chainSeconds / 60)}:${String(chainSeconds % 60).padStart(2, "0")} to stack up to ×2.50`
                  : "Complete quests within 5 minutes of each other to stack a multiplier."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10 sm:w-36">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400 transition-[width] duration-1000 ease-linear"
                style={{ width: `${chainRatio * 100}%` }}
              />
            </div>
            <span className="font-mono text-[11px] tabular-nums text-white/50">
              {chainLive ? `×${chain?.multiplier.toFixed(2)}` : "×1.00"}
            </span>
          </div>
        </div>
      </section>

      <section className="glass animate-fade-up rounded-2xl p-3 sm:p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submitQuick();
          }}
          className="flex items-center gap-2"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-300/20 to-rose-400/20 text-sm text-amber-200 ring-1 ring-inset ring-amber-300/25">
            ✦
          </span>
          <input
            value={quickTitle}
            onChange={(event) => setQuickTitle(event.target.value)}
            placeholder="Capture a quest in one line…"
            maxLength={180}
            aria-label="Quick add quest"
            className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-white/30 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={!quickTitle.trim() || quickSaving}
            className="shrink-0 rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/20 disabled:opacity-40"
          >
            {quickSaving ? "…" : "Add"}
          </button>
          <button
            type="button"
            onClick={onOpenComposer}
            aria-label="Open detailed quest composer"
            className="shrink-0 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/60 transition hover:border-white/25 hover:text-white"
          >
            Details
          </button>
        </form>
        {onInstall && (
          <button
            type="button"
            onClick={onInstall}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] text-white/35 transition hover:text-amber-200 sm:hidden"
          >
            📲 Add Ascend to your home screen
          </button>
        )}
      </section>

      <section>
        <div className="mb-2.5 flex items-end justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-white">Today&apos;s focus</h2>
            <p className="text-[11.5px] text-white/40">
              Due today and anything you have been putting off.
            </p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] tabular-nums text-white/50">
            {focus.length} open
          </span>
        </div>
        <div className="stagger space-y-2">
          {focus.map((task) => (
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
        {focus.length === 0 && isBrandNew && (
          <div className="glass relative overflow-hidden rounded-2xl p-4 sm:p-5">
            <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-amber-400/15 blur-3xl" />
            <div className="relative flex items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-amber-300/25 to-rose-400/20 text-lg ring-1 ring-inset ring-amber-300/30">
                🌱
              </span>
              <div>
                <p className="text-[15px] font-semibold text-white">Start from zero</p>
                <p className="text-[11.5px] text-white/45">
                  Tap a starter quest below, or write your own. 20 XP each.
                </p>
              </div>
            </div>
            <div className="relative mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {STARTER_QUESTS.map((starter) => (
                <button
                  key={starter.title}
                  type="button"
                  onClick={() => void onQuickAdd(starter.title)}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left transition active:scale-[0.99] hover:border-amber-300/40 hover:bg-amber-300/[0.07]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-medium text-white/85">
                      {starter.title}
                    </span>
                    <span className="block text-[10px] uppercase tracking-wide text-white/30">
                      {starter.category}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-amber-200/70 transition group-hover:text-amber-200">
                    + add
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onOpenComposer}
              className="relative mt-3 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 py-2.5 text-sm font-semibold text-[#1a0f02] transition hover:brightness-110"
            >
              Write my own first quest
            </button>
          </div>
        )}
        {focus.length === 0 && !isBrandNew && (
          <div className="glass relative overflow-hidden rounded-2xl px-5 py-10 text-center">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-emerald-400/25 to-teal-500/20 text-2xl ring-1 ring-inset ring-emerald-300/30">
              🏁
            </div>
            <p className="text-base font-semibold text-white">Clean slate.</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-white/45">
              Nothing is due today. Add tomorrow&apos;s quest now and wake up already ahead.
            </p>
            <button
              type="button"
              onClick={onOpenComposer}
              className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/20"
            >
              Plan tomorrow
            </button>
          </div>
        )}
      </section>

      {doneToday.length > 0 && (
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-tight text-emerald-200/90">
              Banked today
            </h2>
            <span className="text-[11px] text-white/35">
              +{formatNumber(
                doneToday.reduce((sum, task) => sum + (task.awardedPoints || task.points), 0),
              )}{" "}
              XP earned
            </span>
          </div>
          <div className="space-y-2">
            {doneToday.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                busy={busyIds.includes(task.id)}
                onComplete={onComplete}
                onUncomplete={onUncomplete}
                onEdit={onEdit}
                onDelete={onDelete}
                compact
              />
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section className="glass rounded-2xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold tracking-tight text-white">Coming up</h2>
            <span className="text-[11px] text-white/35">Pre-load the win</span>
          </div>
          <div className="space-y-2">
            {upcoming.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] text-white/75">{task.title}</p>
                  <p className="text-[10.5px] text-white/35">
                    {task.dueDate === addDaysKey(1) ? "Tomorrow" : task.dueDate} · {task.points} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onComplete(task)}
                  disabled={busyIds.includes(task.id)}
                  className="shrink-0 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10.5px] text-white/60 transition hover:border-emerald-300/40 hover:text-emerald-200 disabled:opacity-40"
                >
                  Done early
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-r from-violet-500/10 via-white/[0.02] to-amber-400/10 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">
          Quote of the day
        </p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-white/85">“{quote.text}”</p>
        <p className="mt-1 text-[11px] text-white/40">— {quote.author}</p>
        <p className="mt-3 text-[11px] text-white/30">
          Today&apos;s target: {formatNumber(Math.max(0, nextTier ? nextTier.threshold - stats.totalPoints : 0))} more
          XP to {nextTier?.name ?? "legend"}.
        </p>
      </section>
    </div>
  );
}
