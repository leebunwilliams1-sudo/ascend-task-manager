export type AchievementDef = {
  code: string;
  name: string;
  description: string;
  icon: string;
  group: "Milestones" | "Streaks" | "Tiers" | "Style";
  target: number;
};

export const ACHIEVEMENTS: AchievementDef[] = [
  { code: "first_step", name: "First Step", description: "Complete your very first quest", icon: "🌱", group: "Milestones", target: 1 },
  { code: "ten_done", name: "Getting Traction", description: "Complete 10 quests", icon: "🧱", group: "Milestones", target: 10 },
  { code: "twentyfive_done", name: "Momentum Machine", description: "Complete 25 quests", icon: "🚀", group: "Milestones", target: 25 },
  { code: "fifty_done", name: "Half Century", description: "Complete 50 quests", icon: "🏅", group: "Milestones", target: 50 },
  { code: "hundred_done", name: "Centurion", description: "Complete 100 quests", icon: "💯", group: "Milestones", target: 100 },
  { code: "twofifty_done", name: "Unstoppable", description: "Complete 250 quests", icon: "🌪️", group: "Milestones", target: 250 },
  { code: "streak_3", name: "Warm Up", description: "Reach a 3-day streak", icon: "🔥", group: "Streaks", target: 3 },
  { code: "streak_7", name: "Week Warrior", description: "Reach a 7-day streak", icon: "📅", group: "Streaks", target: 7 },
  { code: "streak_14", name: "Fortnight Fire", description: "Reach a 14-day streak", icon: "☄️", group: "Streaks", target: 14 },
  { code: "streak_30", name: "Unbroken", description: "Reach a 30-day streak", icon: "🗿", group: "Streaks", target: 30 },
  { code: "tier_5", name: "Out of the Rough", description: "Reach Steel tier", icon: "⚔️", group: "Tiers", target: 4 },
  { code: "tier_7", name: "Golden Hour", description: "Reach Gold tier", icon: "🥇", group: "Tiers", target: 6 },
  { code: "tier_11", name: "Deep Water", description: "Reach Amethyst tier", icon: "🔮", group: "Tiers", target: 10 },
  { code: "tier_16", name: "Under Pressure", description: "Reach Obsidian tier", icon: "🌑", group: "Tiers", target: 15 },
  { code: "tier_21", name: "Event Horizon", description: "Reach Quasar tier", icon: "🌀", group: "Tiers", target: 20 },
  { code: "tier_25", name: "Mythmaker", description: "Reach the final tier", icon: "🔱", group: "Tiers", target: 24 },
  { code: "daily_5", name: "Power Day", description: "Complete 5 quests in a single day", icon: "⚡", group: "Style", target: 5 },
  { code: "daily_8", name: "Blitz Mode", description: "Complete 8 quests in a single day", icon: "🌩️", group: "Style", target: 8 },
  { code: "chain_master", name: "Chain Reaction", description: "Stack an XP multiplier of 2x or more", icon: "🔗", group: "Style", target: 2 },
  { code: "epic_win", name: "Boss Slayer", description: "Complete an Epic priority quest", icon: "🐉", group: "Style", target: 1 },
  { code: "five_categories", name: "Life Balance", description: "Finish quests in 5 different areas", icon: "🧭", group: "Style", target: 5 },
  { code: "collector", name: "Wisdom Collector", description: "Save 10 motivational quotes", icon: "📚", group: "Style", target: 10 },
  { code: "planner", name: "Master Planner", description: "Create 10 quests", icon: "🗺️", group: "Style", target: 10 },
  { code: "early_bird", name: "Early Bird", description: "Finish a quest before 8am", icon: "🌅", group: "Style", target: 1 },
  { code: "night_owl", name: "Night Owl", description: "Finish a quest after 11pm", icon: "🌙", group: "Style", target: 1 },
  { code: "clean_sweep", name: "Clean Sweep", description: "Clear every open quest at once", icon: "🧹", group: "Style", target: 1 },
];

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((item) => [item.code, item]));

export type AchievementContext = {
  totalDone: number;
  bestStreak: number;
  tierIndex: number;
  maxDayDone: number;
  bestMultiplier: number;
  epicDone: number;
  distinctCategories: number;
  favoriteCount: number;
  createdCount: number;
  earlyBird: number;
  nightOwl: number;
  cleanSweep: boolean;
};

export function evaluateAchievements(ctx: AchievementContext): string[] {
  const earned: string[] = [];
  const add = (code: string, condition: boolean) => {
    if (condition) earned.push(code);
  };

  add("first_step", ctx.totalDone >= 1);
  add("ten_done", ctx.totalDone >= 10);
  add("twentyfive_done", ctx.totalDone >= 25);
  add("fifty_done", ctx.totalDone >= 50);
  add("hundred_done", ctx.totalDone >= 100);
  add("twofifty_done", ctx.totalDone >= 250);

  add("streak_3", ctx.bestStreak >= 3);
  add("streak_7", ctx.bestStreak >= 7);
  add("streak_14", ctx.bestStreak >= 14);
  add("streak_30", ctx.bestStreak >= 30);

  add("tier_5", ctx.tierIndex >= 4);
  add("tier_7", ctx.tierIndex >= 6);
  add("tier_11", ctx.tierIndex >= 10);
  add("tier_16", ctx.tierIndex >= 15);
  add("tier_21", ctx.tierIndex >= 20);
  add("tier_25", ctx.tierIndex >= 24);

  add("daily_5", ctx.maxDayDone >= 5);
  add("daily_8", ctx.maxDayDone >= 8);
  add("chain_master", ctx.bestMultiplier >= 2);
  add("epic_win", ctx.epicDone >= 1);
  add("five_categories", ctx.distinctCategories >= 5);
  add("collector", ctx.favoriteCount >= 10);
  add("planner", ctx.createdCount >= 10);
  add("early_bird", ctx.earlyBird >= 1);
  add("night_owl", ctx.nightOwl >= 1);
  add("clean_sweep", ctx.cleanSweep);

  return earned;
}
