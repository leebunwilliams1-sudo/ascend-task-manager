"use client";

import { useCallback, useEffect, useState } from "react";
import { Modal } from "@/components/Bits";
import { DeployGuide, PhoneLinkCard, usePhoneLink } from "@/components/PhoneLink";
import { cn } from "@/lib/utils";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export type InstallState = {
  canPrompt: boolean;
  installed: boolean;
  platform: "ios" | "android" | "desktop";
  install: () => Promise<void>;
};

function detectPlatform(): InstallState["platform"] {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua))) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

export function useInstallPrompt(): InstallState {
  const [promptEvent, setPromptEvent] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<InstallState["platform"]>("desktop");

  useEffect(() => {
    queueMicrotask(() => {
      setPlatform(detectPlatform());
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
      setInstalled(standalone);
    });

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as PromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!promptEvent) return;
    await promptEvent.prompt();
    try {
      await promptEvent.userChoice;
    } catch {
      // ignored
    }
    setPromptEvent(null);
  }, [promptEvent]);

  return { canPrompt: promptEvent !== null, installed, platform, install };
}

const STEPS = [
  {
    icon: "📲",
    title: "Open Ascend in Safari",
    body: "Use Safari (not a private tab) on your iPhone or iPad.",
  },
  {
    icon: "⬆️",
    title: "Tap the Share button",
    body: "It's the square with an arrow, at the bottom of the screen.",
  },
  {
    icon: "➕",
    title: "Choose “Add to Home Screen”",
    body: "Scroll the share sheet if you don't see it, then tap Add.",
  },
  {
    icon: "🚀",
    title: "Launch from your home screen",
    body: "Ascend opens full screen. Your last cached board may be viewable offline; saving changes needs internet.",
  },
];

export function InstallSheet({
  open,
  onClose,
  state,
  url,
}: {
  open: boolean;
  onClose: () => void;
  state: InstallState;
  url: string;
}) {
  const [copied, setCopied] = useState(false);
  const phoneLink = usePhoneLink(open);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={state.installed ? "Ascend is installed" : "Use Ascend on your phone"}
      subtitle={
        state.installed
          ? "You're running the installed app. Everything saves automatically."
          : "Install it like a real app — full screen, own icon, and a cached offline view of your last board."
      }
      width="max-w-md"
    >
      <div className="space-y-4">
        <PhoneLinkCard link={phoneLink} currentOrigin={url} />
        {state.installed ? (
          <div className="rounded-2xl border border-emerald-300/25 bg-emerald-400/10 p-4 text-center">
            <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full bg-emerald-400/20 text-2xl">
              ✓
            </div>
            <p className="text-sm font-semibold text-white">Standalone mode active</p>
            <p className="mt-1 text-[12px] leading-relaxed text-emerald-100/70">
              Your board, XP and streak live on your account and sync on every open.
            </p>
          </div>
        ) : (
          <>
            {state.canPrompt && (
              <button
                type="button"
                onClick={() => void state.install()}
                className="w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-400 py-3 text-sm font-bold text-[#1a0f02] shadow-[0_14px_34px_-16px_rgba(251,146,60,0.9)] transition hover:brightness-110 active:scale-[0.99]"
              >
                ⬇ Install Ascend
              </button>
            )}

            {state.platform === "ios" ? (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">
                  On iPhone / iPad (Safari)
                </p>
                {STEPS.map((step, index) => (
                  <div
                    key={step.title}
                    className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-sm">
                      {step.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-white/85">
                        {index + 1}. {step.title}
                      </p>
                      <p className="text-[11px] leading-snug text-white/40">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">
                  On Android / desktop Chrome
                </p>
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3">
                  <p className="text-[12.5px] font-semibold text-white/85">
                    Open the browser menu (⋮)
                  </p>
                  <p className="text-[11px] leading-snug text-white/40">
                    Tap <span className="text-amber-200">Install app</span> or{" "}
                    <span className="text-amber-200">Add to Home screen</span>. On desktop Chrome
                    look for the install icon in the address bar.
                  </p>
                </div>
                {!state.canPrompt && (
                  <p className="text-[11px] leading-snug text-white/35">
                    If you don&apos;t see the option, this browser doesn&apos;t support installation —
                    open Ascend in Chrome, Edge or Safari instead. Your progress is saved either way.
                  </p>
                )}
              </div>
            )}
          </>
        )}

        <div className="rounded-xl border border-white/[0.08] bg-black/25 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/30">
            Or just bookmark this address
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-white/[0.05] px-2.5 py-2 text-[11.5px] text-white/70">
              {url}
            </code>
            <button
              type="button"
              onClick={() => void copyLink()}
              className={cn(
                "shrink-0 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition",
                copied
                  ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-200"
                  : "border-white/15 bg-white/[0.06] text-white/70 hover:text-white",
              )}
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[0.07] p-2.5">
          <span className="text-sm">☁️</span>
          <p className="text-[11px] leading-snug text-amber-100/70">
            <span className="font-semibold text-amber-100">Your progress is stored in the app&apos;s database</span>,
            not just this device. Quests, XP, tier, streak, trophies and saved quotes reload on any
            visit — phone, tablet or laptop.
          </p>
        </div>

        <DeployGuide compact />
      </div>
    </Modal>
  );
}

export function SavedBadge({
  savedAt,
  online,
  syncing,
  onClick,
}: {
  savedAt: number | null;
  online: boolean;
  syncing: boolean;
  onClick?: () => void;
}) {
  const [now, setNow] = useState<number>(savedAt ?? 0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 20000);
    return () => window.clearInterval(timer);
  }, []);

  const seconds = savedAt && now > savedAt ? Math.round((now - savedAt) / 1000) : 0;
  const label = !online
    ? "Offline copy"
    : syncing
      ? "Saving…"
      : savedAt === null
        ? "Autosave on"
        : seconds < 20
          ? "Saved ✓"
          : `Saved ${new Date(savedAt).toLocaleTimeString("en-US", {
              hour: "numeric",
              minute: "2-digit",
            })}`;

  return (
    <button
      type="button"
      onClick={onClick}
      title="All progress saves automatically to your account"
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[10.5px] font-medium transition",
        online
          ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-200/90 hover:border-emerald-300/45"
          : "border-amber-300/30 bg-amber-400/10 text-amber-200",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          syncing ? "animate-pulse bg-amber-300" : online ? "bg-emerald-400" : "bg-amber-400",
        )}
      />
      <span>{label}</span>
    </button>
  );
}
