"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type TunnelPayload = {
  ok: boolean;
  status: "disabled" | "starting" | "ready" | "error" | "stopped";
  url: string | null;
  message: string;
};

export function usePhoneLink(active: boolean): TunnelPayload | null {
  const [payload, setPayload] = useState<TunnelPayload | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let timer: number | null = null;

    const poll = async () => {
      try {
        const response = await fetch("/api/tunnel", { cache: "no-store" });
        const data = (await response.json()) as TunnelPayload;
        if (cancelled) return;
        setPayload(data);
        if (data.status === "starting") timer = window.setTimeout(() => void poll(), 3000);
        else if (data.status === "ready") timer = window.setTimeout(() => void poll(), 30000);
      } catch {
        if (!cancelled) timer = window.setTimeout(() => void poll(), 6000);
      }
    };
    void poll();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [active]);

  return payload;
}

export function PhoneLinkCard({
  link,
  compact = false,
  currentOrigin,
}: {
  link: TunnelPayload | null;
  compact?: boolean;
  currentOrigin: string;
}) {
  const [copied, setCopied] = useState(false);
  if (!link || link.status === "disabled") return null;

  const onThisLink = link.url !== null && currentOrigin === link.url;
  const ready = link.status === "ready" && link.url;

  const copy = async () => {
    if (!link.url) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-2xl border border-sky-300/20 bg-gradient-to-br from-sky-400/[0.08] to-violet-500/[0.06] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200/80">
            Phone link · this session
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-white/45">
            {onThisLink
              ? "You're already on it — install from here."
              : "Scan with your phone camera to open Ascend there."}
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider",
            ready
              ? "bg-emerald-400/15 text-emerald-200"
              : link.status === "starting"
                ? "bg-amber-400/15 text-amber-200"
                : "bg-rose-400/15 text-rose-200",
          )}
        >
          {ready ? "live" : link.status === "starting" ? "preparing" : "offline"}
        </span>
      </div>

      <div className={cn("mt-3 flex gap-3", compact ? "items-center" : "items-start")}>
        <div
          className={cn(
            "grid shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-black/40",
            compact ? "h-24 w-24" : "h-36 w-36",
          )}
        >
          {link.url ? (
            // Server-generated SVG; refreshes with the link.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={link.url}
              src={`/api/tunnel/qr?u=${encodeURIComponent(link.url)}`}
              alt="QR code for your phone link"
              className="h-[88%] w-[88%]"
            />
          ) : (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/15 border-t-sky-300" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          {link.url ? (
            <>
              <code className="block truncate rounded-lg bg-black/35 px-2.5 py-2 text-[11px] text-white/80">
                {link.url.replace(/^https:\/\//, "")}
              </code>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => void copy()}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition",
                    copied
                      ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-200"
                      : "border-white/15 bg-white/[0.06] text-white/70 hover:text-white",
                  )}
                >
                  {copied ? "Copied ✓" : "Copy link"}
                </button>
                <a
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-[11px] font-medium text-white/70 transition hover:text-white"
                >
                  Open ↗
                </a>
              </div>
            </>
          ) : (
            <p className="text-[11.5px] text-white/55">{link.message}</p>
          )}
          <p className="mt-2 text-[10px] leading-snug text-white/35">
            {ready ? link.message : link.status === "starting" ? "Usually ready within a minute of the app starting." : link.message}
          </p>
        </div>
      </div>

      <p className="mt-3 rounded-lg border border-amber-300/20 bg-amber-300/[0.07] px-2.5 py-2 text-[10.5px] leading-snug text-amber-100/70">
        ⚠ This link changes whenever the workspace restarts, so the icon you install from it stops
        working after a restart. For a permanent app, deploy Ascend once (steps below) — your data
        is already in a database and nothing else changes.
      </p>
    </div>
  );
}

export function DeployGuide({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={open}
      >
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
            Permanent link · deploy once (free)
          </p>
          <p className="mt-0.5 text-[11px] text-white/35">
            About 10 minutes. Then install from your own URL forever.
          </p>
        </div>
        <span className={cn("text-white/40 transition-transform", open && "rotate-180")}>⌄</span>
      </button>
      {open && (
        <ol className="mt-3 space-y-2 text-[11.5px] leading-snug text-white/60">
          <li className="flex gap-2">
            <span className="shrink-0 font-mono text-amber-200">1.</span>
            <span>
              Put this project in a GitHub repo (download the code from the workspace and upload it,
              or push with git).
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-mono text-amber-200">2.</span>
            <span>
              Create a free Postgres database at <span className="text-white/85">neon.tech</span> and
              copy its connection string.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-mono text-amber-200">3.</span>
            <span>
              At <span className="text-white/85">vercel.com/new</span> import the repo, add one
              environment variable <code className="rounded bg-black/40 px-1 text-sky-200">DATABASE_URL</code>{" "}
              = that connection string, and press Deploy.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="shrink-0 font-mono text-amber-200">4.</span>
            <span>
              Open <span className="text-white/85">https://your-app.vercel.app</span> on your phone →
              Share → <span className="text-white/85">Add to Home Screen</span>. Tables are created
              automatically on first load; use Export/Restore here to carry quests over.
            </span>
          </li>
        </ol>
      )}
    </div>
  );
}
