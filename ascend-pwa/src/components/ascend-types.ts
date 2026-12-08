import type { AppState, Motivation, Priority, Reward, Task } from "@/lib/types";

export type TaskDraft = {
  title: string;
  notes: string;
  category: string;
  priority: Priority;
  points: number;
  dueDate: string | null;
};

export type Toast = {
  id: number;
  kind: "reward" | "achievement" | "bonus" | "error" | "info";
  title: string;
  body?: string;
  icon?: string;
};

export type ApiResult = {
  ok: boolean;
  state?: AppState;
  reward?: Reward | null;
  created?: Task;
  createdCount?: number;
  error?: string;
};

export type ChainState = {
  count: number;
  multiplier: number;
  expiresAt: number;
};

export type TabId = "today" | "board" | "tiers" | "quotes" | "stats";

export type TaskHandlers = {
  onComplete: (task: Task) => void;
  onUncomplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  busyIds: number[];
};

export type QuoteHandler = (quote: Motivation) => void;
