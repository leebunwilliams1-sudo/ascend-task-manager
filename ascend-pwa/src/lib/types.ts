export type Priority = "low" | "medium" | "high" | "epic";

export const PRIORITIES: { id: Priority; label: string; points: number; hint: string }[] = [
  { id: "low", label: "Low", points: 10, hint: "Quick wins" },
  { id: "medium", label: "Medium", points: 20, hint: "Daily driver" },
  { id: "high", label: "High", points: 35, hint: "Real progress" },
  { id: "epic", label: "Epic", points: 60, hint: "Boss level" },
];

export const CATEGORIES = [
  "Work",
  "Personal",
  "Health",
  "Learning",
  "Home",
  "Creative",
  "Errand",
] as const;

export type Task = {
  id: number;
  title: string;
  notes: string | null;
  category: string;
  priority: Priority;
  points: number;
  awardedPoints: number;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
};

export type Profile = {
  id: number;
  name: string;
  dailyGoal: number;
  soundOn: boolean;
};

export type LedgerEntry = {
  id: number;
  taskId: number | null;
  kind: string;
  label: string;
  points: number;
  day: string;
  createdAt: string;
};

export type WeekDay = {
  day: string;
  label: string;
  count: number;
  points: number;
};

export type Stats = {
  totalPoints: number;
  completedTotal: number;
  completedToday: number;
  pointsToday: number;
  openCount: number;
  dueTodayCount: number;
  overdueCount: number;
  streak: number;
  bestStreak: number;
  streakAtRisk: boolean;
  today: string;
  week: WeekDay[];
  favoriteCount: number;
  activeDays: number;
  maxDayDone: number;
  bestMultiplier: number;
  earlyBirdCount: number;
  nightOwlCount: number;
  categoryCounts: { category: string; total: number; done: number }[];
};

export type AchievementState = {
  code: string;
  unlockedAt: string;
};

export type QuoteLike = {
  quoteKey: string;
  quoteText: string;
  author: string;
};

export type AppState = {
  profile: Profile;
  tasks: Task[];
  ledger: LedgerEntry[];
  achievements: AchievementState[];
  likes: QuoteLike[];
  stats: Stats;
};

export type Reward = {
  awarded: number;
  basePoints: number;
  multiplier: number;
  chain: number;
  totalPoints: number;
  previousTierIndex: number;
  tierIndex: number;
  dailyBonus: number | null;
  dailyBonusLabel: string | null;
  newAchievements: string[];
  goalReached: boolean;
};

export type Motivation = {
  key: string;
  text: string;
  author: string;
  tag: string;
};
