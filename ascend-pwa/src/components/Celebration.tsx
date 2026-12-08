"use client";

import { useEffect } from "react";
import { Confetti, TierEmblem } from "@/components/Bits";
import type { Reward } from "@/lib/types";
import type { Tier } from "@/lib/tiers";
import { formatNumber } from "@/lib/utils";

type Props = {
  tier: Tier;
  previous: Tier;
  reward: Reward;
  onClose: () => void;
};

export function Celebration({ tier, previous, reward, onClose }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-hidden px-4">
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md animate-[fadeIn_300ms_ease-out]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2 animate-spin-slow opacity-30"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, ${tier.glow}55 12deg, transparent 24deg, transparent 48deg, ${tier.glow}44 60deg, transparent 72deg, transparent 96deg, ${tier.glow}55 108deg, transparent 120deg, transparent 144deg, ${tier.glow}44 156deg, transparent 168deg, transparent 192deg, ${tier.glow}55 204deg, transparent 216deg, transparent 240deg, ${tier.glow}44 252deg, transparent 264deg, transparent 288deg, ${tier.glow}55 300deg, transparent 312deg, transparent 336deg, ${tier.glow}44 348deg, transparent 360deg)`,
          maskImage: "radial-gradient(circle, transparent 12%, black 30%, transparent 72%)",
        }}
        aria-hidden
      />
      <Confetti count={70} seed={tier.index + 3} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Tier up: ${tier.name}`}
        className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#0b0b14]/95 p-6 text-center shadow-[0_40px_120px_-20px_rgba(0,0,0,1)] animate-[popIn_560ms_cubic-bezier(0.22,1,0.36,1)] sm:p-8"
        style={{ boxShadow: `0 40px 120px -30px ${tier.glow}` }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 -top-24 h-48 opacity-70 blur-3xl"
          style={{ background: `radial-gradient(ellipse at center, ${tier.glow}88, transparent 70%)` }}
        />
        <p className="relative text-[10px] font-bold uppercase tracking-[0.38em] text-amber-200/80">
          Tier up
        </p>

        <div className="relative mx-auto mt-5 w-fit animate-float">
          <TierEmblem tier={tier} size={112} />
        </div>

        <h2
          className="tier-gradient-text relative mt-4 text-4xl font-semibold tracking-tight"
          style={{ ["--tier-a" as string]: tier.from, ["--tier-b" as string]: tier.to }}
        >
          {tier.name}
        </h2>
        <p className="relative mt-1 text-[11px] uppercase tracking-[0.2em] text-white/35">
          Tier {tier.index + 1} unlocked · was {previous.name}
        </p>
        <p className="relative mx-auto mt-3 max-w-xs text-sm leading-relaxed text-white/60">
          {tier.flavor}
        </p>

        <div className="relative mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5">
            <p className="font-mono text-lg font-semibold tabular-nums text-amber-200">
              +{formatNumber(reward.awarded)}
            </p>
            <p className="text-[9px] uppercase tracking-[0.12em] text-white/35">this quest</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5">
            <p className="font-mono text-lg font-semibold tabular-nums text-white">
              ×{reward.multiplier.toFixed(2)}
            </p>
            <p className="text-[9px] uppercase tracking-[0.12em] text-white/35">chain</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-2 py-2.5">
            <p className="font-mono text-lg font-semibold tabular-nums text-white">
              {formatNumber(reward.totalPoints)}
            </p>
            <p className="text-[9px] uppercase tracking-[0.12em] text-white/35">total XP</p>
          </div>
        </div>

        {reward.newAchievements.length > 0 && (
          <div className="relative mt-3 flex flex-wrap justify-center gap-1.5">
            {reward.newAchievements.slice(0, 3).map((code) => (
              <span
                key={code}
                className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2 py-0.5 text-[10px] text-amber-100"
              >
                🏆 {code.replaceAll("_", " ")}
              </span>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="relative mt-6 w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 py-3 text-sm font-bold text-[#1a0f02] transition hover:brightness-110 active:scale-[0.99]"
        >
          Keep climbing →
        </button>
        <p className="relative mt-2 text-[10px] tracking-wide text-white/30">
          Next stop: {reward.tierIndex + 2 <= 25 ? `tier ${reward.tierIndex + 2}` : "the summit"}
        </p>
      </div>
    </div>
  );
}
