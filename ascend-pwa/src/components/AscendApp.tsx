"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BulkImport } from "@/components/BulkImport";
import { InstallSheet, SavedBadge, useInstallPrompt } from "@/components/InstallApp";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorker";
import { Celebration } from "@/components/Celebration";
import { BoardView } from "@/components/BoardView";
import { QuotesView } from "@/components/QuotesView";
import { StatsView } from "@/components/StatsView";
import { TaskComposer } from "@/components/TaskComposer";
import { TierPathView } from "@/components/TierPathView";
import { TodayView } from "@/components/TodayView";
import { TierEmblem } from "@/components/Bits";
import type { ApiResult, ChainState, TabId, TaskDraft, Toast } from "@/components/ascend-types";
import { ACHIEVEMENT_MAP } from "@/lib/achievements";
import { TIERS, tierProgress } from "@/lib/tiers";
import type { AppState, Motivation, Reward, Task } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { playCue } from "@/lib/sound";

function localDay(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

const CACHE_KEY = "ascend-state-v1";

const subscribeConnectivity = (onChange: () => void) => {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
};
const getOnline = () => (typeof navigator === "undefined" ? true : navigator.onLine);
const getServerOnline = () => true;


const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "today", label: "Today", icon: "☀" },
  { id: "board", label: "Board", icon: "🗂" },
  { id: "tiers", label: "Tiers", icon: "🏆" },
  { id: "quotes", label: "Quotes", icon: "✦" },
  { id: "stats", label: "Stats", icon: "📊" },
];

type Floater = { id: number; amount: number; multiplier: number; bonus?: boolean };

export function AscendApp({ initialState }: { initialState: AppState }) {
  const [state, setState] = useState<AppState>(initialState);
  const [tab, setTab] = useState<TabId>("today");
  const [composerOpen, setComposerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [busyIds, setBusyIds] = useState<number[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [chain, setChain] = useState<ChainState | null>(null);
  const [celebration, setCelebration] = useState<{ reward: Reward } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const online = useSyncExternalStore(subscribeConnectivity, getOnline, getServerOnline);
  const install = useInstallPrompt();
  const counterRef = useRef(1);
  const welcomedRef = useRef(false);

  const progress = tierProgress(state.stats.totalPoints);
  const soundOn = state.profile.soundOn;

  const cue = (kind: "complete" | "levelup" | "unlock" | "click" | "error" | "bonus") =>
    playCue(kind, soundOn);

  const pushToast = (toast: Omit<Toast, "id">) => {
    const id = counterRef.current++;
    setToasts((current) => [...current, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 5200);
  };

  useEffect(() => {
    let cancelled = false;
    const sync = async () => {
      try {
        const response = await fetch(`/api/state?day=${localDay()}`, { cache: "no-store" });
        const data = (await response.json()) as ApiResult;
        if (!cancelled && data.ok && data.state) setState(data.state);
      } catch {
        // Offline launch: rehydrate from the local mirror of your saved board.
        try {
          const cached = window.localStorage.getItem(CACHE_KEY);
          if (!cancelled && cached) {
            const parsed = JSON.parse(cached) as { state?: AppState };
            if (parsed.state) setState(parsed.state);
          }
        } catch {
          // Nothing cached yet.
        }
      }
    };
    void sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Mirror the latest state locally so an offline launch still shows your board.
  useEffect(() => {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({ state, savedAt: Date.now() }));
    } catch {
      // Storage may be unavailable (private mode); server persistence still holds.
    }
  }, [state]);

  // Support home-screen shortcuts like /?tab=quotes
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (!requested) return;
    const match = TABS.find((item) => item.id === requested);
    if (match) queueMicrotask(() => setTab(match.id));
  }, []);

  useEffect(() => {
    if (welcomedRef.current) return;
    welcomedRef.current = true;
    const timer = window.setTimeout(() => {
      pushToast({
        kind: "info",
        icon: state.stats.streak > 0 ? "🔥" : "🌱",
        title:
          state.stats.streak > 0
            ? `${state.stats.streak}-day streak is alive`
            : "Your first chain is one quest away",
        body:
          state.stats.openCount > 0
            ? `${state.stats.openCount} open quests · ${formatNumber(state.stats.dueTodayCount)} due today`
            : "Add a quest and start earning XP.",
      });
    }, 1200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (!typing && event.key.toLowerCase() === "n" && !composerOpen) {
        event.preventDefault();
        setEditingTask(null);
        setComposerOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [composerOpen]);

  const goTo = (next: TabId) => {
    setTab(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setBusy = (id: number, busy: boolean) => {
    setBusyIds((current) => (busy ? [...current, id] : current.filter((item) => item !== id)));
  };

  const applyResult = (result: ApiResult) => {
    if (!result.ok) {
      pushToast({
        kind: "error",
        icon: "⚠",
        title: "That didn't land",
        body: result.error ?? "Something went sideways. Try again.",
      });
      cue("error");
      return false;
    }
    if (result.state) setState(result.state);

    const reward = result.reward;
    if (reward) {
      const id = counterRef.current++;
      setFloaters((current) => [
        ...current,
        { id, amount: reward.awarded, multiplier: reward.multiplier },
      ]);
      window.setTimeout(() => {
        setFloaters((current) => current.filter((item) => item.id !== id));
      }, 1900);

      setChain({
        count: reward.chain,
        multiplier: 1 + Math.min(reward.chain, 6) * 0.25,
        expiresAt: Date.now() + 5 * 60 * 1000,
      });

      if (reward.tierIndex > reward.previousTierIndex) {
        setCelebration({ reward });
        cue("levelup");
      } else {
        cue("complete");
      }

      if (reward.dailyBonus) {
        pushToast({
          kind: "bonus",
          icon: "🎁",
          title: "Daily goal smashed",
          body: `${reward.dailyBonusLabel ?? "Bonus banked"} · +${reward.dailyBonus} XP`,
        });
        window.setTimeout(() => cue("bonus"), 260);
      }

      for (const code of reward.newAchievements) {
        const definition = ACHIEVEMENT_MAP.get(code);
        if (!definition) continue;
        pushToast({
          kind: "achievement",
          icon: definition.icon,
          title: "Trophy unlocked",
          body: `${definition.name} — ${definition.description}`,
        });
      }
      if (reward.newAchievements.length > 0) {
        window.setTimeout(() => cue("unlock"), 400);
      }
    }
    return true;
  };

  const request = async (url: string, init?: RequestInit): Promise<ApiResult | null> => {
    setSyncing(true);
    try {
      const method = (init?.method ?? "GET").toUpperCase();
      let body = init?.body;
      if (typeof body === "string") {
        try {
          body = JSON.stringify({ ...(JSON.parse(body) as Record<string, unknown>), day: localDay() });
        } catch {
          body = JSON.stringify({ day: localDay() });
        }
      } else if (method !== "GET" && method !== "HEAD") {
        body = JSON.stringify({ day: localDay() });
      }
      const response = await fetch(url, {
        ...init,
        body,
        headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
        cache: "no-store",
      });
      const data = (await response.json()) as ApiResult;
      if (data.ok && typeof method === "string" && method !== "GET") {
        setSavedAt(Date.now());
      }
      return data;
    } catch {
      pushToast({
        kind: "error",
        icon: "⚠",
        title: "Connection hiccup",
        body: "Changes weren't saved. Check your connection and retry.",
      });
      return null;
    } finally {
      setSyncing(false);
    }
  };

  const handleComplete = async (task: Task) => {
    if (busyIds.includes(task.id)) return;
    setBusy(task.id, true);
    const snapshot = state;
    setState((current) => ({
      ...current,
      tasks: current.tasks.map((item) =>
        item.id === task.id
          ? { ...item, completed: true, completedAt: new Date().toISOString() }
          : item,
      ),
    }));
    const result = await request(`/api/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "complete" }),
    });
    if (result) applyResult(result);
    else setState(snapshot);
    setBusy(task.id, false);
  };

  const handleUncomplete = async (task: Task) => {
    if (busyIds.includes(task.id)) return;
    setBusy(task.id, true);
    const result = await request(`/api/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "uncomplete" }),
    });
    if (result && applyResult(result)) {
      pushToast({
        kind: "info",
        icon: "↩",
        title: "Quest reopened",
        body: "XP returned to the pool. Go get it again.",
      });
    }
    setBusy(task.id, false);
  };

  const submitDraft = async (draft: TaskDraft): Promise<boolean> => {
    if (editingTask) {
      const result = await request(`/api/tasks/${editingTask.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "update", ...draft }),
      });
      const ok = result ? applyResult(result) : false;
      if (ok) cue("click");
      return ok;
    }
    return createDraft(draft);
  };

  const createDraft = async (draft: TaskDraft, silent = false): Promise<boolean> => {
    const result = await request("/api/tasks", {
      method: "POST",
      body: JSON.stringify(draft),
    });
    const ok = result ? applyResult(result) : false;
    if (ok && !silent) {
      cue("click");
      pushToast({
        kind: "info",
        icon: "✦",
        title: "Quest on the board",
        body: `${draft.title} · ${draft.points} XP up for grabs`,
      });
    }
    return ok;
  };

  const handleQuickAdd = async (title: string): Promise<boolean> =>
    createDraft({
      title,
      notes: "",
      category: "Personal",
      priority: "medium",
      points: 20,
      dueDate: state.stats.today,
    });

  const handleBulkImport = async (drafts: TaskDraft[]): Promise<boolean> => {
    const result = await request("/api/tasks/bulk", {
      method: "POST",
      body: JSON.stringify({ tasks: drafts }),
    });
    const ok = result ? applyResult(result) : false;
    if (ok && result) {
      cue("unlock");
      pushToast({
        kind: "reward",
        icon: "⇪",
        title: `${result.createdCount ?? drafts.length} quests imported`,
        body: "Organized, scored, and ready to be crushed.",
      });
    }
    return ok;
  };

  const handleExport = () => {
    const backup = {
      app: "ascend",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      stats: state.stats,
      achievements: state.achievements,
      likes: state.likes,
      tasks: state.tasks,
      ledger: state.ledger,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ascend-backup-${localDay()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushToast({
      kind: "info",
      icon: "⬇",
      title: "Backup downloaded",
      body: "Quests, XP, streak and trophies saved to a JSON file.",
    });
  };

  const handleImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as {
        tasks?: {
          title?: string;
          notes?: string | null;
          category?: string;
          priority?: Task["priority"];
          points?: number;
          dueDate?: string | null;
        }[];
      };
      const rows = (parsed.tasks ?? [])
        .filter((row) => typeof row.title === "string" && row.title.trim().length > 0)
        .slice(0, 80)
        .map((row) => ({
          title: String(row.title).slice(0, 180),
          notes: row.notes ?? "",
          category: row.category ?? "Personal",
          priority: row.priority ?? "medium",
          points: typeof row.points === "number" ? row.points : 20,
          dueDate: row.dueDate ?? null,
        }));
      if (rows.length === 0) {
        pushToast({ kind: "error", icon: "⚠", title: "No quests in that file", body: "Pick an Ascend backup JSON." });
        return;
      }
      const result = await request("/api/tasks/bulk", {
        method: "POST",
        body: JSON.stringify({ tasks: rows }),
      });
      if (result && applyResult(result)) {
        setSavedAt(Date.now());
        pushToast({
          kind: "reward",
          icon: "📥",
          title: `${result.createdCount ?? rows.length} quests restored`,
          body: "They're back on your board, ready to earn XP again.",
        });
      }
    } catch {
      pushToast({ kind: "error", icon: "⚠", title: "Couldn't read that file", body: "Use a JSON backup from Ascend." });
    }
  };

  const handleDelete = async (task: Task) => {
    const result = await request(`/api/tasks/${task.id}?day=${localDay()}`, { method: "DELETE" });
    if (result && applyResult(result)) {
      pushToast({ kind: "info", icon: "🗑", title: "Quest removed", body: task.title });
    }
  };

  const handleClearCompleted = async () => {
    const result = await request("/api/tasks", { method: "DELETE" });
    if (result && applyResult(result)) {
      pushToast({ kind: "info", icon: "🧹", title: "Board polished", body: "Finished quests archived." });
    }
  };

  const handleSaveProfile = async (patch: { name?: string; dailyGoal?: number; soundOn?: boolean }) => {
    setSavingProfile(true);
    if (patch.soundOn !== undefined) {
      playCue("click", patch.soundOn);
    }
    const result = await request("/api/profile", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    if (result) applyResult(result);
    setSavingProfile(false);
  };

  const handleToggleLike = async (quote: Motivation) => {
    const alreadySaved = state.likes.some((like) => like.quoteKey === quote.key);
    setState((current) => ({
      ...current,
      likes: alreadySaved
        ? current.likes.filter((like) => like.quoteKey !== quote.key)
        : [...current.likes, { quoteKey: quote.key, quoteText: quote.text, author: quote.author }],
      stats: {
        ...current.stats,
        favoriteCount: current.stats.favoriteCount + (alreadySaved ? -1 : 1),
      },
    }));
    cue("click");
    const result = await request("/api/quotes/favorite", {
      method: "POST",
      body: JSON.stringify({
        quoteKey: quote.key,
        quoteText: quote.text,
        author: quote.author,
      }),
    });
    if (result) applyResult(result);
  };

  const handleReset = async () => {
    const result = await request("/api/reset", { method: "POST" });
    if (result && applyResult(result)) {
      setChain(null);
      pushToast({
        kind: "info",
        icon: "🔄",
        title: "Fresh start",
        body: "Every quest, point and trophy is gone. Your climb begins at zero.",
      });
    }
  };

  const openComposer = () => {
    setEditingTask(null);
    setComposerOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setComposerOpen(true);
  };

  const closeComposer = () => {
    setComposerOpen(false);
    setEditingTask(null);
  };

  const celebrationTier = celebration ? TIERS[celebration.reward.tierIndex] : null;
  const celebrationPrevious = celebration ? TIERS[celebration.reward.previousTierIndex] : null;

  return (
    <div className="app-bg min-h-screen">
      <ServiceWorkerRegistrar />
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#06060b]/90 backdrop-blur-md sm:bg-[#06060b]/80 sm:backdrop-blur-2xl">
        <div className="mx-auto max-w-6xl overflow-x-clip px-3.5 sm:px-6">
          <div className="flex h-14 items-center justify-between gap-2 sm:h-16 sm:gap-3">
            <button
              type="button"
              onClick={() => goTo("today")}
              className="group flex min-w-0 shrink items-center gap-2 text-left sm:gap-2.5"
              aria-label="Ascend home"
            >
              <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 shadow-[0_8px_24px_-10px_rgba(251,146,60,0.9)] sm:h-9 sm:w-9">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
                  <path
                    d="M12 19V6M12 6l-5 5M12 6l5 5"
                    stroke="#1a0f02"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[13px] font-bold uppercase tracking-[0.2em] text-white sm:text-[15px] sm:tracking-[0.24em]">
                  Ascend
                </span>
                <span className="hidden text-[9.5px] uppercase tracking-[0.18em] text-white/35 sm:block">
                  effort, elevated
                </span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="hidden sm:block">
                <SavedBadge
                  savedAt={savedAt}
                  online={online}
                  syncing={syncing}
                  onClick={() => goTo("stats")}
                />
              </div>
              <div
                className="flex items-center gap-1 rounded-full border border-orange-400/25 bg-orange-500/10 px-2 py-1 sm:gap-1.5 sm:px-2.5 sm:py-1.5"
                title={`${state.stats.streak}-day streak`}
              >
                <span className="animate-flame text-[13px] sm:text-sm">🔥</span>
                <span className="font-mono text-[12px] font-semibold tabular-nums text-orange-200">
                  {state.stats.streak}
                </span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1.5 sm:flex">
                <span className="text-[10px] uppercase tracking-[0.12em] text-white/35">XP</span>
                <span className="font-mono text-[12px] font-semibold tabular-nums text-white">
                  {formatNumber(state.stats.totalPoints)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => goTo("tiers")}
                className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1 transition hover:border-white/25 sm:pr-2.5"
                aria-label={`Current tier: ${progress.tier.name}`}
              >
                <TierEmblem tier={progress.tier} size={26} showRing={false} />
                <span
                  className="hidden text-[11px] font-semibold sm:inline"
                  style={{ color: progress.tier.from }}
                >
                  {progress.tier.name}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                aria-label="Install Ascend on your phone"
                className="hidden h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[13px] text-white/60 transition hover:border-amber-300/40 hover:text-amber-200 sm:grid"
              >
                ⬇
              </button>
              <button
                type="button"
                onClick={() => goTo("stats")}
                aria-label="Open profile and stats"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-gradient-to-br from-violet-500/30 to-amber-400/25 text-[11px] font-bold uppercase text-white/85 transition hover:border-white/35"
              >
                {state.profile.name.slice(0, 1)}
              </button>
            </div>
          </div>

          <nav className="hide-scrollbar -mx-1 hidden gap-1 overflow-x-auto pb-2 sm:flex" aria-label="Main navigation">
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all duration-200",
                    active
                      ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "text-white/40 hover:bg-white/[0.04] hover:text-white/75",
                  )}
                >
                  <span className={cn("text-[13px]", active ? "opacity-100" : "opacity-60")}>{item.icon}</span>
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-2 -bottom-2 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="h-[2px] w-full bg-white/[0.04]">
          <div
            className="h-full transition-[width] duration-1000 ease-out"
            style={{
              width: `${Math.max(progress.ratio * 100, 1.5)}%`,
              background: `linear-gradient(90deg, ${progress.tier.from}, ${progress.tier.to})`,
              boxShadow: `0 0 12px ${progress.tier.glow}`,
            }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 pb-32 pt-4 sm:px-6 sm:pb-8 sm:pt-6">
        {tab === "today" && (
          <TodayView
            state={state}
            busyIds={busyIds}
            chain={chain}
            onComplete={(task) => void handleComplete(task)}
            onUncomplete={(task) => void handleUncomplete(task)}
            onEdit={openEdit}
            onDelete={(task) => void handleDelete(task)}
            onQuickAdd={handleQuickAdd}
            onOpenComposer={openComposer}
            onGoToTiers={() => goTo("tiers")}
            onInstall={() => setInstallOpen(true)}
            saveStatus={{ savedAt, online, syncing }}
          />
        )}
        {tab === "board" && (
          <BoardView
            state={state}
            busyIds={busyIds}
            onComplete={(task) => void handleComplete(task)}
            onUncomplete={(task) => void handleUncomplete(task)}
            onEdit={openEdit}
            onDelete={(task) => void handleDelete(task)}
            onOpenComposer={openComposer}
            onClearCompleted={() => void handleClearCompleted()}
            onOpenBulk={() => setBulkOpen(true)}
          />
        )}
        {tab === "tiers" && <TierPathView state={state} />}
        {tab === "quotes" && (
          <QuotesView state={state} onToggleLike={(quote) => void handleToggleLike(quote)} />
        )}
        {tab === "stats" && (
          <StatsView
            state={state}
            onSaveProfile={(patch) => void handleSaveProfile(patch)}
            onReset={() => void handleReset()}
            saving={savingProfile}
            install={install}
            onOpenInstall={() => setInstallOpen(true)}
            savedAt={savedAt}
            online={online}
            onExport={handleExport}
            onImport={(file) => void handleImport(file)}
          />
        )}

        <footer className="mt-10 flex flex-col items-center gap-1.5 border-t border-white/[0.05] pt-5 text-center">
          <p className="text-[10.5px] uppercase tracking-[0.24em] text-white/25">
            Ascend · {state.stats.completedTotal} quests banked · {formatNumber(state.stats.totalPoints)} XP
          </p>
          <p className="hidden text-[11px] text-white/20 sm:block">
            Press <kbd className="rounded border border-white/15 px-1 py-0.5 text-[10px] text-white/40">N</kbd> anywhere
            to add a quest. One small win is enough to keep the streak.
          </p>
          <p className="text-[11px] text-white/20 sm:hidden">
            Tap <span className="text-amber-200/70">+</span> to add a quest. One small win keeps the streak.
          </p>
        </footer>
      </main>

      <button
        type="button"
        onClick={openComposer}
        aria-label="New quest"
        className="fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-4 z-[55] grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 text-2xl font-light text-[#1a0f02] shadow-[0_16px_40px_-12px_rgba(251,146,60,0.9)] transition hover:scale-105 active:scale-95 sm:bottom-6 sm:right-6"
      >
        +
      </button>

      <div className="pointer-events-none fixed right-4 top-24 z-[60] flex flex-col items-end gap-1.5">
        {floaters.map((floater) => (
          <div
            key={floater.id}
            className="floater rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1.5 text-right shadow-[0_10px_30px_-12px_rgba(251,191,36,0.8)] backdrop-blur"
          >
            <span className="font-mono text-sm font-bold tabular-nums text-amber-100">
              +{floater.amount} XP
            </span>
            {floater.multiplier > 1 && (
              <span className="ml-1.5 text-[10px] text-amber-200/70">
                ×{floater.multiplier.toFixed(2)}
              </span>
            )}
          </div>
        ))}
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[65] flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-sm"
      >
        {toasts.slice(-3).map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "toast-card pointer-events-auto flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 shadow-[0_20px_50px_-20px_rgba(0,0,0,1)] backdrop-blur-xl",
              toast.kind === "achievement"
                ? "border-amber-300/35 bg-[#171006]/90"
                : toast.kind === "bonus"
                  ? "border-emerald-300/30 bg-[#04140f]/90"
                  : toast.kind === "error"
                    ? "border-rose-400/35 bg-[#170709]/90"
                    : "border-white/12 bg-[#0d0d16]/90",
            )}
          >
            <span className="mt-0.5 text-base">{toast.icon ?? "✦"}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-white/90">{toast.title}</p>
              {toast.body && <p className="mt-0.5 text-[11px] leading-snug text-white/45">{toast.body}</p>}
            </div>
            <button
              type="button"
              onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
              aria-label="Dismiss notification"
              className="mt-0.5 text-[10px] text-white/30 transition hover:text-white/70"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <TaskComposer
        open={composerOpen}
        task={editingTask}
        onClose={closeComposer}
        onSubmit={submitDraft}
        defaultDueDate={editingTask ? undefined : state.stats.today}
        today={state.stats.today}
      />

      <InstallSheet
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        state={install}
        url={typeof window !== "undefined" ? window.location.origin : "https://ascend.app"}
      />

      <BulkImport
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        onImport={handleBulkImport}
        today={state.stats.today}
      />

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#08080f]/97 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm sm:hidden"
      >
        <div className="grid grid-cols-5">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goTo(item.id)}
                aria-current={active ? "page" : undefined}
                className="relative flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 transition active:bg-white/[0.06]"
              >
                {active && (
                  <span className="absolute inset-x-4 top-0 h-[2px] rounded-full bg-gradient-to-r from-amber-300 to-rose-400" />
                )}
                <span className={cn("text-[17px] leading-none transition-transform", active ? "scale-110" : "opacity-55")}>
                  {item.icon}
                </span>
                <span
                  className={cn(
                    "text-[10px] font-medium tracking-wide",
                    active ? "text-white" : "text-white/40",
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {celebration && celebrationTier && celebrationPrevious && (
        <Celebration
          tier={celebrationTier}
          previous={celebrationPrevious}
          reward={celebration.reward}
          onClose={() => setCelebration(null)}
        />
      )}
    </div>
  );
}
