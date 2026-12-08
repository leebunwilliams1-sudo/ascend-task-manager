"use client";

import { useEffect, useId, type ReactNode } from "react";
import type { Tier } from "@/lib/tiers";
import { cn, formatNumber } from "@/lib/utils";

export function TierEmblem({
  tier,
  size = 56,
  className,
  showRing = true,
}: {
  tier: Tier;
  size?: number;
  className?: string;
  showRing?: boolean;
}) {
  return (
    <div
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {showRing && (
        <div
          className="absolute inset-0 rounded-full opacity-70 blur-[10px] transition-all duration-700"
          style={{ background: `radial-gradient(circle, ${tier.glow}, transparent 68%)` }}
        />
      )}
      <div
        className="relative grid h-full w-full place-items-center rounded-full p-[2px]"
        style={{
          background: `conic-gradient(from 210deg, ${tier.from}, ${tier.to}, ${tier.from})`,
          boxShadow: `0 8px 24px -10px ${tier.glow}`,
        }}
      >
        <div className="grid h-full w-full place-items-center rounded-full bg-[#0a0a12]/90 [font-size:0]">
          <span style={{ fontSize: size * 0.42 }} className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
            {tier.icon}
          </span>
        </div>
      </div>
    </div>
  );
}

export function XpBar({
  tier,
  next,
  ratio,
  intoTier,
  span,
  totalPoints,
  compact = false,
}: {
  tier: Tier;
  next: Tier | null;
  ratio: number;
  intoTier: number;
  span: number;
  totalPoints: number;
  compact?: boolean;
}) {
  const percent = Math.round(ratio * 100);
  return (
    <div className="w-full">
      <div className="mb-2 flex items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: tier.from }}
          >
            {tier.name}
          </span>
          {!compact && next && <span className="text-[11px] text-white/35">→ {next.name}</span>}
        </div>
        <div className="font-mono text-[11px] tabular-nums text-white/55">
          {next ? (
            <>
              {formatNumber(intoTier)} / {formatNumber(span)} XP
            </>
          ) : (
            <>MAX TIER · {formatNumber(totalPoints)} XP</>
          )}
        </div>
      </div>
      <div
        className={cn(
          "relative overflow-hidden rounded-full bg-white/[0.06] ring-1 ring-inset ring-white/[0.08]",
          compact ? "h-2.5" : "h-4",
        )}
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progress to ${next?.name ?? "max tier"}`}
      >
        <div
          className="xp-fill relative h-full rounded-full transition-[width] duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            width: `${Math.max(percent, percent > 0 ? 2 : 0)}%`,
            background: `linear-gradient(90deg, ${tier.from}, ${tier.to})`,
            boxShadow: `0 0 18px -2px ${tier.glow}`,
          }}
        />
        {!compact &&
          [25, 50, 75].map((tick) => (
            <span
              key={tick}
              className="absolute top-0 h-full w-px bg-black/30"
              style={{ left: `${tick}%` }}
            />
          ))}
      </div>
      {!compact && (
        <div className="mt-2 flex justify-between text-[11px] text-white/35">
          <span>{next ? `${formatNumber(Math.max(0, span - intoTier))} XP to ${next.name}` : "Legend status"}</span>
          <span className="tabular-nums">{percent}%</span>
        </div>
      )}
    </div>
  );
}

export function Ring({
  value,
  max,
  size = 92,
  stroke = 8,
  color = "#fbbf24",
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const gradientId = useId();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.95" />
            <stop offset="100%" stopColor="#f472b6" stopOpacity="0.9" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm animate-[fadeIn_220ms_ease-out]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-white/10 bg-[#0d0d16]/95 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-20px_80px_rgba(0,0,0,0.6)] backdrop-blur-xl animate-[sheetUp_320ms_cubic-bezier(0.22,1,0.36,1)] sm:max-h-[88dvh] sm:rounded-3xl sm:p-6",
          width,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-white/45">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ProgressDots({ value, max }: { value: number; max: number }) {
  const shown = Math.min(max, 12);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {Array.from({ length: shown }, (_, index) => {
        const filled = index < Math.min(value, shown);
        return (
          <span
            key={index}
            className={cn(
              "h-2 rounded-full transition-all duration-500",
              filled ? "w-6 bg-gradient-to-r from-amber-300 to-pink-400" : "w-2 bg-white/15",
            )}
            style={{ transitionDelay: `${index * 40}ms` }}
          />
        );
      })}
      {max > shown && <span className="ml-1 text-[11px] text-white/40">+{max - shown}</span>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  accent = "from-white/10 to-white/5",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: string;
  accent?: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.05]">
      <div
        className={cn(
          "pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-gradient-to-br opacity-40 blur-2xl transition group-hover:opacity-70",
          accent,
        )}
      />
      <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">
        <span className="text-base">{icon}</span>
        {label}
      </div>
      <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-white">{value}</div>
      {hint && <div className="mt-1 text-[11px] text-white/35">{hint}</div>}
    </div>
  );
}

export function Confetti({ count = 46, seed = 1 }: { count?: number; seed?: number }) {
  const colors = ["#fbbf24", "#f472b6", "#a78bfa", "#34d399", "#38bdf8", "#fb7185", "#fde68a"];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, index) => {
        const pseudo = Math.abs(Math.sin((index + 1) * (seed + 12.9898)) * 43758.5453);
        const left = (pseudo % 1) * 100;
        const delay = ((pseudo * 7) % 1) * 0.9;
        const duration = 2.1 + ((pseudo * 13) % 1) * 1.7;
        const size = 5 + ((pseudo * 17) % 1) * 7;
        const drift = (((pseudo * 23) % 1) - 0.5) * 220;
        const rotate = ((pseudo * 29) % 1) * 720 - 360;
        return (
          <span
            key={index}
            className="confetti-piece"
            style={{
              left: `${left}%`,
              width: size,
              height: size * 1.6,
              background: colors[index % colors.length],
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
              ["--drift" as string]: `${drift}px`,
              ["--spin" as string]: `${rotate}deg`,
              borderRadius: index % 3 === 0 ? "2px" : "999px",
            }}
          />
        );
      })}
    </div>
  );
}
