"use client";

import { useRef } from "react";
import { TierEmblem, XpBar } from "@/components/Bits";
import type { AppState } from "@/lib/types";
import { TIERS, tierProgress } from "@/lib/tiers";
import { cn, formatNumber } from "@/lib/utils";

export function TierPathView({ state }: { state: AppState }) {
  const progress = tierProgress(state.stats.totalPoints);
  const currentTier = progress.tier;
  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const jumpTo = (index: number) => {
    cardRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="space-y-6">
      <section
        className="glass animate-fade-up relative overflow-hidden rounded-3xl p-5 sm:p-7"
        style={{ ["--tier-a" as string]: currentTier.from, ["--tier-b" as string]: currentTier.to }}
      >
        <div
          className="animate-glow pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full blur-3xl"
          style={{ background: `radial-gradient(circle, ${currentTier.glow}40, transparent 68%)` }}
        />
        <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <div
              className="absolute -inset-6 rounded-full opacity-30 animate-spin-slow"
              style={{
                background: `conic-gradient(from 0deg, transparent, ${currentTier.glow}, transparent 65%)`,
                filter: "blur(14px)",
              }}
            />
            <div className="animate-float relative">
              <TierEmblem tier={currentTier} size={104} />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/40">
              The ascent · tier {currentTier.index + 1} of {TIERS.length}
            </p>
            <h1 className="tier-gradient-text mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
              {currentTier.name}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-white/50">{currentTier.flavor}</p>
            <div className="mt-4 max-w-xl">
              <XpBar
                tier={currentTier}
                next={progress.next}
                ratio={progress.ratio}
                intoTier={progress.intoTier}
                span={progress.span}
                totalPoints={state.stats.totalPoints}
              />
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-1">
            <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-center">
              <p className="font-mono text-xl font-semibold tabular-nums text-white">
                {formatNumber(state.stats.totalPoints)}
              </p>
              <p className="text-[10px] uppercase tracking-[0.14em] text-white/35">lifetime XP</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-center">
              <p className="font-mono text-xl font-semibold tabular-nums text-amber-200">
                {formatNumber(progress.toNext)}
              </p>
              <p className="text-[10px] uppercase tracking-[0.14em] text-white/35">XP to next</p>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex gap-1.5 overflow-x-auto pb-1 hide-scrollbar">
          {TIERS.map((tier) => {
            const unlocked = tier.index <= currentTier.index;
            const isCurrent = tier.index === currentTier.index;
            return (
              <button
                key={tier.index}
                type="button"
                onClick={() => jumpTo(tier.index)}
                title={`${tier.name} · ${formatNumber(tier.threshold)} XP`}
                className={cn(
                  "group flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 transition",
                  isCurrent
                    ? "border-white/30 bg-white/10"
                    : unlocked
                      ? "border-white/10 bg-white/[0.04] hover:border-white/25"
                      : "border-white/[0.06] bg-white/[0.015] opacity-60 hover:opacity-100",
                )}
              >
                <span className="text-xs">{unlocked ? tier.icon : "🔒"}</span>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    isCurrent ? "text-white" : unlocked ? "text-white/60" : "text-white/35",
                  )}
                >
                  {tier.index + 1}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">All 25 tiers</h2>
            <p className="text-[12px] text-white/40">
              Every quest you finish pushes the bar. No resets, no shortcuts.
            </p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] text-white/45">
            {TIERS.filter((tier) => tier.index <= currentTier.index).length} unlocked
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {TIERS.map((tier) => {
            const unlocked = tier.index <= currentTier.index;
            const isCurrent = tier.index === currentTier.index;
            const isNext = progress.next?.index === tier.index;
            const ratio = isCurrent ? progress.ratio : unlocked ? 1 : 0;
            return (
              <div
                key={tier.index}
                ref={(node) => {
                  cardRefs.current[tier.index] = node;
                }}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border p-3.5 transition-all duration-300",
                  isCurrent
                    ? "border-white/25 bg-white/[0.07] shadow-[0_20px_50px_-30px_rgba(0,0,0,1)]"
                    : isNext
                      ? "border-amber-300/25 bg-amber-400/[0.06]"
                      : unlocked
                        ? "border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:border-white/25"
                        : "tier-locked border-white/[0.06] bg-white/[0.015] hover:-translate-y-0.5",
                )}
                style={isCurrent ? { boxShadow: `0 18px 50px -32px ${tier.glow}` } : undefined}
              >
                {isCurrent && (
                  <div
                    className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl"
                    style={{ background: `radial-gradient(circle, ${tier.glow}66, transparent 70%)` }}
                  />
                )}
                <div className="relative flex items-start gap-3">
                  <TierEmblem tier={tier} size={44} showRing={isCurrent || isNext} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] tabular-nums text-white/30">
                        {String(tier.index + 1).padStart(2, "0")}
                      </span>
                      <h3
                        className={cn(
                          "truncate text-[14px] font-semibold",
                          unlocked ? "text-white" : "text-white/55",
                        )}
                      >
                        {tier.name}
                      </h3>
                      {isCurrent && (
                        <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-white">
                          you
                        </span>
                      )}
                      {isNext && (
                        <span className="rounded-full bg-amber-300/20 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.14em] text-amber-200">
                          next
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-white/40">{tier.flavor}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] tabular-nums text-white/45">
                        {formatNumber(tier.threshold)} XP
                      </span>
                      <span className="text-[10px] text-white/30">
                        {unlocked ? "unlocked" : isNext ? `${formatNumber(Math.max(0, tier.threshold - state.stats.totalPoints))} to go` : "locked"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full transition-[width] duration-1000"
                        style={{
                          width: `${Math.max(ratio * 100, isCurrent ? 3 : 0)}%`,
                          background: `linear-gradient(90deg, ${tier.from}, ${tier.to})`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="glass rounded-2xl p-4">
        <h3 className="text-sm font-semibold text-white">Fastest ways to climb</h3>
        <ul className="mt-2 grid gap-2 text-[12px] text-white/50 sm:grid-cols-3">
          <li className="rounded-xl border border-white/[0.07] bg-black/20 p-2.5">
            <span className="text-amber-200">⚡ Chain quests.</span> Finish within 5 minutes of each other for up to 2.5× XP.
          </li>
          <li className="rounded-xl border border-white/[0.07] bg-black/20 p-2.5">
            <span className="text-emerald-200">🎯 Hit the daily goal.</span> Every full day adds a +25 XP bonus.
          </li>
          <li className="rounded-xl border border-white/[0.07] bg-black/20 p-2.5">
            <span className="text-violet-200">🐉 Take the epic ones.</span> Epic quests bank 60 XP before multipliers.
          </li>
        </ul>
      </section>
    </div>
  );
}
