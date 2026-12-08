export type Tier = {
  index: number;
  name: string;
  threshold: number;
  from: string;
  to: string;
  glow: string;
  icon: string;
  flavor: string;
};

const RAW: Omit<Tier, "index">[] = [
  { name: "Ember", threshold: 0, from: "#fb923c", to: "#f43f5e", glow: "#fb923c", icon: "🔥", flavor: "A spark. The first of many." },
  { name: "Copper", threshold: 60, from: "#f0a173", to: "#b45309", glow: "#e28a52", icon: "🟠", flavor: "You showed up. That is the whole trick." },
  { name: "Bronze", threshold: 150, from: "#d9a066", to: "#92400e", glow: "#cd7f32", icon: "🥉", flavor: "Momentum has a sound. It is yours." },
  { name: "Iron", threshold: 300, from: "#b6c2d1", to: "#475569", glow: "#94a3b8", icon: "⚙️", flavor: "Habits are being forged, not found." },
  { name: "Steel", threshold: 500, from: "#cbd5e1", to: "#64748b", glow: "#a5b4c8", icon: "🗡️", flavor: "Sharpened by repetition." },
  { name: "Silver", threshold: 800, from: "#f1f5f9", to: "#94a3b8", glow: "#e2e8f0", icon: "🥈", flavor: "The climb is starting to feel natural." },
  { name: "Gold", threshold: 1200, from: "#fde047", to: "#f59e0b", glow: "#fbbf24", icon: "🥇", flavor: "You are officially a finisher." },
  { name: "Platinum", threshold: 1700, from: "#e2e8f0", to: "#7dd3fc", glow: "#a5f3fc", icon: "💠", flavor: "Consistency is now your default." },
  { name: "Emerald", threshold: 2300, from: "#6ee7b7", to: "#059669", glow: "#34d399", icon: "💚", flavor: "Growth is visible from the outside now." },
  { name: "Sapphire", threshold: 3000, from: "#93c5fd", to: "#1d4ed8", glow: "#60a5fa", icon: "💙", flavor: "Deep focus, deep progress." },
  { name: "Amethyst", threshold: 3800, from: "#d8b4fe", to: "#7c3aed", glow: "#c084fc", icon: "💜", flavor: "Rare air. Keep breathing it." },
  { name: "Ruby", threshold: 4700, from: "#fda4af", to: "#be123c", glow: "#fb7185", icon: "❤️‍🔥", flavor: "You do not wait for motivation anymore." },
  { name: "Onyx", threshold: 5700, from: "#64748b", to: "#0f172a", glow: "#94a3b8", icon: "🖤", flavor: "Quiet, relentless, unstoppable." },
  { name: "Opal", threshold: 6800, from: "#fbcfe8", to: "#a5b4fc", glow: "#f9a8d4", icon: "🌈", flavor: "Your effort has become your identity." },
  { name: "Topaz", threshold: 8000, from: "#fef08a", to: "#d97706", glow: "#facc15", icon: "💛", flavor: "Sunlight energy. Every single day." },
  { name: "Obsidian", threshold: 9400, from: "#475569", to: "#020617", glow: "#818cf8", icon: "🌑", flavor: "Forged under pressure you chose." },
  { name: "Diamond", threshold: 10900, from: "#a5f3fc", to: "#38bdf8", glow: "#67e8f9", icon: "💎", flavor: "Pressure, meet your masterpiece." },
  { name: "Radiant", threshold: 12500, from: "#fef9c3", to: "#fb923c", glow: "#fde68a", icon: "☀️", flavor: "You are lighting the way for others." },
  { name: "Nebula", threshold: 14300, from: "#a5b4fc", to: "#c026d3", glow: "#a78bfa", icon: "🌌", flavor: "Whole new galaxies of possibility." },
  { name: "Nova", threshold: 16200, from: "#67e8f9", to: "#6366f1", glow: "#22d3ee", icon: "✨", flavor: "A bright burst nobody can ignore." },
  { name: "Quasar", threshold: 18300, from: "#f0abfc", to: "#4f46e5", glow: "#e879f9", icon: "🌀", flavor: "You bend your own gravity now." },
  { name: "Pulsar", threshold: 20600, from: "#fda4af", to: "#6d28d9", glow: "#f472b6", icon: "🛰️", flavor: "Rhythm that never misses a beat." },
  { name: "Celestial", threshold: 23100, from: "#fef3c7", to: "#38bdf8", glow: "#fde68a", icon: "🌠", flavor: "Your habits move the sky." },
  { name: "Ascendant", threshold: 25800, from: "#f5d0fe", to: "#f59e0b", glow: "#f0abfc", icon: "⚡", flavor: "The climb became a flight." },
  { name: "Mythic", threshold: 28700, from: "#fb7185", to: "#facc15", glow: "#fbbf24", icon: "🔱", flavor: "Stories get written about people like you." },
];

export const TIERS: Tier[] = RAW.map((tier, index) => ({ ...tier, index }));

export function tierForPoints(points: number): Tier {
  const safe = Math.max(0, points);
  let found = TIERS[0];
  for (const tier of TIERS) {
    if (safe >= tier.threshold) found = tier;
    else break;
  }
  return found;
}

export function nextTier(tier: Tier): Tier | null {
  return TIERS[tier.index + 1] ?? null;
}

export function tierProgress(points: number): {
  tier: Tier;
  next: Tier | null;
  intoTier: number;
  span: number;
  ratio: number;
  toNext: number;
  isMax: boolean;
} {
  const tier = tierForPoints(points);
  const next = nextTier(tier);
  if (!next) {
    return { tier, next: null, intoTier: points - tier.threshold, span: 1, ratio: 1, toNext: 0, isMax: true };
  }
  const span = next.threshold - tier.threshold;
  const intoTier = Math.max(0, points - tier.threshold);
  return {
    tier,
    next,
    intoTier,
    span,
    ratio: Math.min(1, intoTier / span),
    toNext: Math.max(0, next.threshold - points),
    isMax: false,
  };
}
