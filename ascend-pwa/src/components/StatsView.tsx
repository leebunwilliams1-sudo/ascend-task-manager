"use client";

import { useRef, useState } from "react";
import { StatTile, TierEmblem } from "@/components/Bits";
import type { InstallState } from "@/components/InstallApp";
import { DeployGuide, PhoneLinkCard, usePhoneLink } from "@/components/PhoneLink";
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from "@/lib/achievements";
import type { AppState } from "@/lib/types";
import { tierProgress } from "@/lib/tiers";
import { cn, formatNumber, relativeTime } from "@/lib/utils";

type Props = {
  state: AppState;
  onSaveProfile: (patch: { name?: string; dailyGoal?: number; soundOn?: boolean }) => void;
  onReset: () => void;
  saving: boolean;
  install: InstallState;
  onOpenInstall: () => void;
  savedAt: number | null;
  online: boolean;
  onExport: () => void;
  onImport: (file: File) => void;
};

const GROUPS = ["Milestones", "Streaks", "Tiers", "Style"] as const;

export function StatsView({
  state,
  onSaveProfile,
  onReset,
  saving,
  install,
  onOpenInstall,
  savedAt,
  online,
  onExport,
  onImport,
}: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const phoneLink = usePhoneLink(true);
  const currentOrigin = typeof window !== "undefined" ? window.location.origin : "";
  const [name, setName] = useState(state.profile.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const progress = tierProgress(state.stats.totalPoints);

  const unlocked = new Set(state.achievements.map((entry) => entry.code));
  const totalTasks = state.tasks.length;
  const completedTasks = state.tasks.filter((task) => task.completed).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const weekMax = Math.max(1, ...state.stats.week.map((day) => day.count));

  const commitName = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== state.profile.name) {
      onSaveProfile({ name: trimmed });
    } else {
      setName(state.profile.name);
    }
  };

  return (
    <div className="space-y-6">
      <section className="animate-fade-up">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">
          Proof of progress
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Progress lab
        </h1>
        <p className="mt-1 text-sm text-white/45">
          The receipts of every small promise you kept.
        </p>
      </section>

      <section className="stagger grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <StatTile
          label="Lifetime XP"
          value={formatNumber(state.stats.totalPoints)}
          hint={`${progress.tier.name} tier`}
          icon="⚡"
          accent="from-amber-400/40 to-orange-500/10"
        />
        <StatTile
          label="Quests done"
          value={formatNumber(state.stats.completedTotal)}
          hint={`${formatNumber(completedTasks)} currently banked`}
          icon="✓"
          accent="from-emerald-400/40 to-teal-500/10"
        />
        <StatTile
          label="Best streak"
          value={`${state.stats.bestStreak}d`}
          hint={`${state.stats.streak}d live right now`}
          icon="🔥"
          accent="from-rose-400/40 to-pink-500/10"
        />
        <StatTile
          label="Active days"
          value={formatNumber(state.stats.activeDays)}
          hint={`${completionRate}% of board complete`}
          icon="📅"
          accent="from-violet-400/40 to-indigo-500/10"
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Last 7 days</h2>
              <p className="text-[11px] text-white/35">Quests finished per day</p>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-amber-200">
              +{formatNumber(state.stats.week.reduce((sum, day) => sum + day.points, 0))} XP
            </span>
          </div>
          <div className="mt-5 flex h-40 items-end gap-2 sm:gap-3">
            {state.stats.week.map((day, index) => {
              const height = Math.max(6, (day.count / weekMax) * 100);
              const isToday = day.day === state.stats.today;
              return (
                <div key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[10px] tabular-nums text-white/40">
                    {day.count > 0 ? day.count : ""}
                  </span>
                  <div className="relative flex w-full flex-1 items-end overflow-hidden rounded-lg bg-white/[0.04]">
                    <div
                      className={cn(
                        "week-bar w-full rounded-lg",
                        isToday
                          ? "bg-gradient-to-t from-amber-500 via-orange-400 to-amber-200 shadow-[0_0_24px_-6px_rgba(251,191,36,0.8)]"
                          : "bg-gradient-to-t from-violet-600/80 to-violet-300/80",
                      )}
                      style={{
                        height: `${height}%`,
                        animationDelay: `${index * 70}ms`,
                      }}
                      title={`${day.count} quests · ${day.points} XP`}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[10px] uppercase tracking-wider",
                      isToday ? "text-amber-200" : "text-white/35",
                    )}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-white">Area balance</h2>
          <p className="text-[11px] text-white/35">Where your energy actually goes</p>
          <div className="mt-4 space-y-3">
            {state.stats.categoryCounts.length === 0 && (
              <p className="text-xs text-white/35">Add a quest to start mapping your life areas.</p>
            )}
            {state.stats.categoryCounts.slice(0, 6).map((category, index) => {
              const ratio = category.total > 0 ? category.done / category.total : 0;
              return (
                <div key={category.category}>
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="text-white/65">{category.category}</span>
                    <span className="font-mono tabular-nums text-white/35">
                      {category.done}/{category.total}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-[width] duration-1000"
                      style={{
                        width: `${Math.max(ratio * 100, ratio > 0 ? 4 : 0)}%`,
                        background: [
                          "linear-gradient(90deg,#fbbf24,#fb923c)",
                          "linear-gradient(90deg,#a78bfa,#e879f9)",
                          "linear-gradient(90deg,#34d399,#2dd4bf)",
                          "linear-gradient(90deg,#38bdf8,#6366f1)",
                          "linear-gradient(90deg,#fb7185,#f472b6)",
                          "linear-gradient(90deg,#fde68a,#facc15)",
                        ][index % 6],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Your app on mobile</h2>
              <p className="text-[11px] text-white/35">
                {install.installed ? "Installed — running full screen." : "Add Ascend to your home screen."}
              </p>
            </div>
            <span className="text-xl">{install.installed ? "✅" : "📲"}</span>
          </div>
          <button
            type="button"
            onClick={onOpenInstall}
            className="mt-3 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 py-2.5 text-[12.5px] font-bold text-[#1a0f02] transition hover:brightness-110 active:scale-[0.99]"
          >
            {install.installed ? "App info & sharing" : install.platform === "ios" ? "How to install on iPhone" : "Install Ascend"}
          </button>
          <p className="mt-2 text-[10.5px] leading-snug text-white/30">
            Works offline after the first load, opens without browser bars, and keeps your streak on
            your home screen.
          </p>
          <div className="mt-3 space-y-3">
            <PhoneLinkCard link={phoneLink} compact currentOrigin={currentOrigin} />
            <DeployGuide compact />
          </div>
        </div>

        <div className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Your data is saved</h2>
              <p className="text-[11px] text-white/35">
                {online ? "Autosaved to the database after every change." : "Offline — changes will save when you reconnect."}
              </p>
            </div>
            <span className={cn("mt-1 h-2 w-2 rounded-full", online ? "bg-emerald-400" : "bg-amber-400")} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExport}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5 text-[11.5px] text-white/70 transition hover:border-white/25 hover:text-white"
            >
              ⬇ Export backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5 text-[11.5px] text-white/70 transition hover:border-white/25 hover:text-white"
            >
              ⬆ Restore quests
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onImport(file);
              event.target.value = "";
            }}
          />
          <p className="mt-2 text-[10.5px] leading-snug text-white/30">
            {savedAt
              ? `Last saved ${new Date(savedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} · ${state.tasks.length} quests, ${state.stats.totalPoints} XP on record.`
              : `${state.tasks.length} quests and ${state.stats.totalPoints} XP stored on your account.`}
          </p>
        </div>
      </section>

      <section className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Trophy case</h2>
            <p className="text-[11px] text-white/35">
              {state.achievements.length} of {ACHIEVEMENTS.length} unlocked
            </p>
          </div>
          <div className="h-1.5 w-32 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-300 to-pink-400 transition-[width] duration-1000"
              style={{ width: `${(state.achievements.length / ACHIEVEMENTS.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {GROUPS.map((group) => {
            const items = ACHIEVEMENTS.filter((achievement) => achievement.group === group);
            return (
              <div key={group}>
                <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">
                  {group}
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {items.map((achievement) => {
                    const isUnlocked = unlocked.has(achievement.code);
                    const unlockedAt = state.achievements.find(
                      (entry) => entry.code === achievement.code,
                    )?.unlockedAt;
                    return (
                      <div
                        key={achievement.code}
                        className={cn(
                          "group relative overflow-hidden rounded-xl border p-2.5 transition-all duration-300",
                          isUnlocked
                            ? "border-amber-300/25 bg-gradient-to-br from-amber-300/[0.09] to-transparent hover:-translate-y-0.5"
                            : "border-white/[0.06] bg-white/[0.015] opacity-60 hover:opacity-90",
                        )}
                        title={achievement.description}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={cn(
                              "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-base",
                              isUnlocked
                                ? "bg-white/10 ring-1 ring-inset ring-amber-300/30"
                                : "bg-white/[0.04] grayscale",
                            )}
                          >
                            {isUnlocked ? achievement.icon : "🔒"}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "truncate text-[11.5px] font-semibold",
                                isUnlocked ? "text-white" : "text-white/55",
                              )}
                            >
                              {achievement.name}
                            </p>
                            <p className="line-clamp-2 text-[10px] leading-tight text-white/35">
                              {achievement.description}
                            </p>
                          </div>
                        </div>
                        {unlockedAt && (
                          <p className="mt-1.5 text-[9px] uppercase tracking-wider text-amber-200/50">
                            {relativeTime(unlockedAt)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-white">Recent ledger</h2>
          <p className="text-[11px] text-white/35">Every XP that moved, moved because you did.</p>
          <div className="mt-3 space-y-1.5">
            {state.ledger.length === 0 && (
              <p className="text-xs text-white/35">Your ledger is empty. Go claim a quest.</p>
            )}
            {state.ledger.slice(0, 8).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] px-2.5 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="text-xs">
                    {entry.kind === "bonus" ? "🎁" : entry.points >= 0 ? "⚡" : "↩"}
                  </span>
                  <p className="truncate text-[11.5px] text-white/65">{entry.label || entry.kind}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      "font-mono text-[11px] tabular-nums",
                      entry.points >= 0 ? "text-emerald-300" : "text-rose-300",
                    )}
                  >
                    {entry.points >= 0 ? "+" : ""}
                    {entry.points} XP
                  </span>
                  <span className="text-[9.5px] text-white/25">{relativeTime(entry.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass animate-fade-up rounded-2xl p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-white">Your settings</h2>
          <p className="text-[11px] text-white/35">Tune the engine to your rhythm.</p>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-[10px] uppercase tracking-[0.16em] text-white/35">
                Display name
              </label>
              <input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                onBlur={commitName}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.currentTarget.blur();
                  }
                }}
                maxLength={40}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-base text-white focus:border-amber-300/40 focus:outline-none sm:py-2 sm:text-sm"
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5">
              <div>
                <p className="text-[12px] font-medium text-white/80">Daily quest goal</p>
                <p className="text-[10px] text-white/35">Hit it for a +25 XP bonus.</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Lower daily goal"
                  onClick={() => onSaveProfile({ dailyGoal: Math.max(1, state.profile.dailyGoal - 1) })}
                  disabled={saving || state.profile.dailyGoal <= 1}
                  className="h-9 w-9 rounded-lg border border-white/10 bg-white/[0.04] text-white/70 transition active:bg-white/10 hover:border-white/30 disabled:opacity-40 sm:h-7 sm:w-7"
                >
                  −
                </button>
                <span className="w-10 text-center font-mono text-sm tabular-nums text-white">
                  {state.profile.dailyGoal}
                </span>
                <button
                  type="button"
                  aria-label="Raise daily goal"
                  onClick={() => onSaveProfile({ dailyGoal: Math.min(20, state.profile.dailyGoal + 1) })}
                  disabled={saving || state.profile.dailyGoal >= 20}
                  className="h-9 w-9 rounded-lg border border-white/10 bg-white/[0.04] text-white/70 transition active:bg-white/10 hover:border-white/30 disabled:opacity-40 sm:h-7 sm:w-7"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSaveProfile({ soundOn: !state.profile.soundOn })}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5 text-left transition hover:border-white/20"
            >
              <div>
                <p className="text-[12px] font-medium text-white/80">Celebration sounds</p>
                <p className="text-[10px] text-white/35">Little chimes for big wins.</p>
              </div>
              <span
                className={cn(
                  "relative h-5 w-9 rounded-full transition",
                  state.profile.soundOn ? "bg-amber-400/80" : "bg-white/15",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
                    state.profile.soundOn ? "left-[18px]" : "left-0.5",
                  )}
                />
              </span>
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5">
              <TierEmblem tier={progress.tier} size={34} showRing={false} />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-white/80">{progress.tier.name} tier</p>
                <p className="truncate text-[10px] text-white/35">{progress.tier.flavor}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (confirmReset) {
                  onReset();
                  setConfirmReset(false);
                } else {
                  setConfirmReset(true);
                  window.setTimeout(() => setConfirmReset(false), 3500);
                }
              }}
              className={cn(
                "w-full rounded-xl border px-3 py-2 text-[11.5px] transition",
                confirmReset
                  ? "border-rose-400/50 bg-rose-500/15 text-rose-200"
                  : "border-white/10 bg-white/[0.02] text-white/35 hover:border-rose-400/30 hover:text-rose-200",
              )}
            >
              {confirmReset ? "Tap again — wipes XP, quests & trophies" : "Start completely fresh"}
            </button>
          </div>
        </div>
      </section>

      <p className="pb-2 text-center text-[10px] uppercase tracking-[0.2em] text-white/20">
        {ACHIEVEMENT_MAP.size} trophies · 25 tiers · endless quotes · one you
      </p>
    </div>
  );
}
