"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { quoteBatch, quoteOfTheDay } from "@/lib/quotes";
import type { AppState, Motivation } from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";

type Props = {
  state: AppState;
  onToggleLike: (quote: Motivation) => void;
};

const ACCENTS = [
  "from-amber-400/20 via-orange-500/10",
  "from-violet-400/20 via-fuchsia-500/10",
  "from-emerald-400/20 via-teal-500/10",
  "from-sky-400/20 via-indigo-500/10",
  "from-rose-400/20 via-pink-500/10",
];

export function QuotesView({ state, onToggleLike }: Props) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 99991) + 11);
  const [quotes, setQuotes] = useState<Motivation[]>(() => quoteBatch(0, seed, 9));
  const [cursor, setCursor] = useState(9);
  const [loading, setLoading] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  const savedKeys = useMemo(() => new Set(state.likes.map((like) => like.quoteKey)), [state.likes]);
  const daily = quoteOfTheDay(state.stats.today);
  const savedQuotes: Motivation[] = state.likes.map((like) => ({
    key: like.quoteKey,
    text: like.quoteText,
    author: like.author,
    tag: "Saved",
  }));

  const loadMore = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const response = await fetch(
        `/api/quotes?cursor=${cursor}&seed=${seed}&count=9`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as {
        ok: boolean;
        quotes?: Motivation[];
        nextCursor?: number;
      };
      if (data.ok && data.quotes) {
        setQuotes((current) => [...current, ...data.quotes!]);
        setCursor(data.nextCursor ?? cursor + 9);
      }
    } catch {
      // Keep the feed usable offline — nothing to do.
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [cursor, seed]);

  useEffect(() => {
    if (savedOnly) return;
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, savedOnly]);

  const shuffle = () => {
    const nextSeed = Math.floor(Math.random() * 99991) + 11;
    setSeed(nextSeed);
    setQuotes(quoteBatch(0, nextSeed, 9));
    setCursor(9);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const copyQuote = async (quote: Motivation) => {
    try {
      await navigator.clipboard.writeText(`“${quote.text}” — ${quote.author}`);
      setCopiedKey(quote.key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const feed = savedOnly ? savedQuotes : quotes;

  return (
    <div className="space-y-6">
      <section className="animate-fade-up flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/35">
            Infinite fuel
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Motivation vault
          </h1>
          <p className="mt-1 text-sm text-white/45">
            Scroll forever. Every quote is a small push toward the next tier.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSavedOnly((value) => !value)}
            className={cn(
              "rounded-xl border px-3 py-2 text-xs font-medium transition",
              savedOnly
                ? "border-rose-300/40 bg-rose-400/15 text-rose-100"
                : "border-white/10 bg-white/[0.03] text-white/55 hover:border-white/25 hover:text-white",
            )}
          >
            ♥ Saved · {formatNumber(state.likes.length)}
          </button>
          <button
            type="button"
            onClick={shuffle}
            className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-300/20"
          >
            ⤨ Shuffle
          </button>
        </div>
      </section>

      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/20 via-[#0c0c16] to-amber-500/15 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full bg-amber-400/20 blur-3xl animate-glow" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl animate-glow" />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
              Quote of the day
            </span>
            <span className="text-[10px] uppercase tracking-[0.16em] text-white/35">{daily.tag}</span>
          </div>
          <blockquote className="mt-5 max-w-3xl text-xl font-medium leading-relaxed tracking-tight text-white sm:text-[28px] sm:leading-snug">
            <span className="mr-1 text-amber-300/70">“</span>
            {daily.text}
            <span className="ml-0.5 text-amber-300/70">”</span>
          </blockquote>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-white/55">— {daily.author}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void copyQuote(daily)}
                className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[11px] text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                {copiedKey === daily.key ? "Copied ✓" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => onToggleLike(daily)}
                aria-pressed={savedKeys.has(daily.key)}
                className={cn(
                  "grid h-8 w-8 place-items-center rounded-lg border text-sm transition",
                  savedKeys.has(daily.key)
                    ? "border-rose-300/40 bg-rose-400/20 text-rose-200"
                    : "border-white/15 bg-white/[0.06] text-white/60 hover:text-rose-200",
                )}
                aria-label="Save quote of the day"
              >
                ♥
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-black/25 py-2">
        <div className="animate-ticker flex w-max gap-8 whitespace-nowrap text-[11px] uppercase tracking-[0.2em] text-white/30">
          {[...quotes.slice(0, 6), ...quotes.slice(0, 6)].map((quote, index) => (
            <span key={`${quote.key}-ticker-${index}`}>
              {quote.text.length > 60 ? `${quote.text.slice(0, 60)}…` : quote.text}
              <span className="mx-3 text-amber-300/50">✦</span>
            </span>
          ))}
        </div>
      </div>

      {savedOnly && savedQuotes.length === 0 ? (
        <section className="glass rounded-2xl px-6 py-14 text-center">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-rose-400/15 text-xl">
            ♡
          </div>
          <p className="text-sm font-semibold text-white">No saved quotes yet</p>
          <p className="mt-1 text-xs text-white/40">
            Tap the heart on any quote to build your personal rally cry.
          </p>
        </section>
      ) : (
        <section className="columns-1 gap-3 sm:columns-2 xl:columns-3 [&>*]:mb-3">
          {feed.map((quote, index) => {
            const saved = savedKeys.has(quote.key);
            return (
              <article
                key={`${quote.key}-${index}`}
                className="quote-card group relative break-inside-avoid rounded-2xl border border-white/[0.08] bg-white/[0.028] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.05] hover:shadow-[0_24px_50px_-32px_rgba(0,0,0,1)]"
              >
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b to-transparent opacity-60",
                    ACCENTS[index % ACCENTS.length],
                  )}
                />
                <div className="relative flex items-start justify-between gap-2">
                  <span className="rounded-full border border-white/10 bg-black/25 px-2 py-0.5 text-[9.5px] uppercase tracking-[0.14em] text-white/45">
                    {quote.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleLike(quote)}
                    aria-pressed={saved}
                    aria-label={saved ? "Remove saved quote" : "Save quote"}
                    className={cn(
                      "grid h-7 w-7 place-items-center rounded-full border text-xs transition",
                      saved
                        ? "border-rose-300/40 bg-rose-400/20 text-rose-200"
                        : "border-white/10 bg-black/20 text-white/35 hover:border-rose-300/40 hover:text-rose-200",
                    )}
                  >
                    {saved ? "♥" : "♡"}
                  </button>
                </div>
                <p className="relative mt-3 text-[14.5px] leading-relaxed text-white/85">
                  “{quote.text}”
                </p>
                <div className="relative mt-3 flex items-center justify-between gap-2">
                  <p className="text-[11.5px] text-white/40">— {quote.author}</p>
                  <button
                    type="button"
                    onClick={() => void copyQuote(quote)}
                    className="text-[10px] uppercase tracking-[0.12em] text-white/25 opacity-0 transition group-hover:opacity-100 hover:text-white/70"
                  >
                    {copiedKey === quote.key ? "copied" : "copy"}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {!savedOnly && (
        <div ref={sentinelRef} className="flex flex-col items-center gap-2 py-6">
          {loading ? (
            <div className="flex items-center gap-2 text-[11px] text-white/40">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-amber-300" />
              Summoning more motivation…
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-xs text-white/55 transition hover:border-white/25 hover:text-white"
            >
              Load more fuel ↓
            </button>
          )}
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/20">The feed never ends</p>
        </div>
      )}
    </div>
  );
}
