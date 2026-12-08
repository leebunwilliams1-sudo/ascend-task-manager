import type { Priority } from "@/lib/types";

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function dayOffset(key: string, today: string): number {
  const a = new Date(`${key}T00:00:00Z`).getTime();
  const b = new Date(`${today}T00:00:00Z`).getTime();
  return Math.round((a - b) / 86_400_000);
}

export function dueLabel(dueDate: string | null, today: string): string {
  if (!dueDate) return "No date";
  const diff = dayOffset(dueDate, today);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < -1) return `${Math.abs(diff)}d overdue`;
  if (diff < 7) {
    return new Date(`${dueDate}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long" });
  }
  return new Date(`${dueDate}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function priorityMeta(priority: Priority) {
  switch (priority) {
    case "epic":
      return {
        label: "Epic",
        text: "text-rose-200",
        chip: "bg-rose-500/15 text-rose-200 ring-rose-400/30",
        dot: "bg-rose-400",
      };
    case "high":
      return {
        label: "High",
        text: "text-amber-200",
        chip: "bg-amber-500/15 text-amber-200 ring-amber-400/30",
        dot: "bg-amber-400",
      };
    case "low":
      return {
        label: "Low",
        text: "text-sky-200",
        chip: "bg-sky-500/15 text-sky-200 ring-sky-400/30",
        dot: "bg-sky-400",
      };
    default:
      return {
        label: "Medium",
        text: "text-violet-200",
        chip: "bg-violet-500/15 text-violet-200 ring-violet-400/30",
        dot: "bg-violet-400",
      };
  }
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysKey(days: number, base: string = todayKey()): string {
  const date = new Date(`${base}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Late-night grind";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
