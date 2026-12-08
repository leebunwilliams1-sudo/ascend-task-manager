import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { achievements, events, profiles, quoteLikes, tasks } from "@/db/schema";
import { ACHIEVEMENT_MAP, evaluateAchievements } from "@/lib/achievements";
import { tierForPoints } from "@/lib/tiers";
import type {
  AppState,
  LedgerEntry,
  Priority,
  Reward,
  Stats,
  Task,
  WeekDay,
} from "@/lib/types";
import { PRIORITIES } from "@/lib/types";

const PROFILE_ID = 1;

export function dayKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function pointsForPriority(priority: Priority): number {
  return PRIORITIES.find((p) => p.id === priority)?.points ?? 20;
}

function mapTask(row: typeof tasks.$inferSelect): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    category: row.category,
    priority: (row.priority as Priority) ?? "medium",
    points: row.points,
    awardedPoints: row.awardedPoints,
    dueDate: row.dueDate,
    completed: row.completed,
    completedAt: iso(row.completedAt),
    createdAt: row.createdAt.toISOString(),
  };
}

type SchemaGlobal = typeof globalThis & { __ascendSchemaReady?: Promise<void> };

/**
 * Creates the tables on first boot so a fresh deployment only needs DATABASE_URL.
 * Idempotent and mirrors src/db/schema.ts exactly; `drizzle-kit push` stays a no-op.
 */
export function ensureSchema(): Promise<void> {
  const g = globalThis as SchemaGlobal;
  if (!g.__ascendSchemaReady) {
    g.__ascendSchemaReady = (async () => {
      await db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(918274)`);
        await tx.execute(sql`
          create table if not exists "profiles" (
            "id" serial primary key,
            "name" text not null default 'Achiever',
            "daily_goal" integer not null default 5,
            "sound_on" boolean not null default true,
            "created_at" timestamp with time zone not null default now()
          )`);
        await tx.execute(sql`
          create table if not exists "tasks" (
            "id" serial primary key,
            "profile_id" integer not null default 1,
            "title" text not null,
            "notes" text,
            "category" text not null default 'Work',
            "priority" text not null default 'medium',
            "points" integer not null default 20,
            "awarded_points" integer not null default 0,
            "due_date" text,
            "completed" boolean not null default false,
            "completed_at" timestamp with time zone,
            "created_at" timestamp with time zone not null default now()
          )`);
        await tx.execute(sql`create index if not exists "tasks_profile_idx" on "tasks" ("profile_id")`);
        await tx.execute(sql`
          create table if not exists "events" (
            "id" serial primary key,
            "profile_id" integer not null default 1,
            "task_id" integer,
            "kind" text not null,
            "label" text not null default '',
            "points" integer not null default 0,
            "day" text not null,
            "created_at" timestamp with time zone not null default now()
          )`);
        await tx.execute(sql`create index if not exists "events_profile_idx" on "events" ("profile_id")`);
        await tx.execute(sql`
          create table if not exists "achievements" (
            "id" serial primary key,
            "profile_id" integer not null default 1,
            "code" text not null,
            "unlocked_at" timestamp with time zone not null default now()
          )`);
        await tx.execute(
          sql`create unique index if not exists "achievements_profile_code_idx" on "achievements" ("profile_id", "code")`,
        );
        await tx.execute(sql`
          create table if not exists "quote_likes" (
            "id" serial primary key,
            "profile_id" integer not null default 1,
            "quote_key" text not null,
            "quote_text" text not null,
            "author" text not null default 'Unknown',
            "created_at" timestamp with time zone not null default now()
          )`);
        await tx.execute(
          sql`create unique index if not exists "quote_likes_profile_key_idx" on "quote_likes" ("profile_id", "quote_key")`,
        );
      });
    })().catch((error) => {
      g.__ascendSchemaReady = undefined;
      throw error;
    });
  }
  return g.__ascendSchemaReady;
}

export async function ensureSeed(): Promise<void> {
  await ensureSchema();
  const existing = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, PROFILE_ID))
    .limit(1);

  if (existing.length > 0) return;

  await db.transaction(async (tx) => {
    // Serialize first-run bootstrap so two requests cannot race.
    await tx.execute(sql`select pg_advisory_xact_lock(918273)`);

    const again = await tx
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, PROFILE_ID))
      .limit(1);
    if (again.length > 0) return;

    await tx
      .insert(profiles)
      .values({ id: PROFILE_ID, name: "Achiever", dailyGoal: 3, soundOn: true })
      .onConflictDoNothing();

    await tx.execute(
      sql`select setval(pg_get_serial_sequence('profiles','id'), greatest(coalesce((select max(id) from profiles), 1), 1))`,
    );
  });
}

/** Validates a client-supplied local calendar day (YYYY-MM-DD). */
export function normalizeDay(value: unknown): string | undefined {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function shiftDay(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round(
    (new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86_400_000,
  );
}

function buildWeek(completeEvents: { day: string; points: number }[], todayKeyValue: string): WeekDay[] {
  const today = new Date(`${todayKeyValue}T00:00:00Z`);
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = dayKey(date);
    const dayEvents = completeEvents.filter((event) => event.day === key);
    return {
      day: key,
      label: labels[date.getUTCDay()],
      count: dayEvents.length,
      points: dayEvents.reduce((sum, event) => sum + event.points, 0),
    };
  });
}

export async function getAppState(todayOverride?: string): Promise<AppState> {
  await ensureSeed();

  const [profileRows, taskRows, eventRows, achievementRows, likeRows] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.id, PROFILE_ID)).limit(1),
    db
      .select()
      .from(tasks)
      .where(eq(tasks.profileId, PROFILE_ID))
      .orderBy(asc(tasks.completed), asc(tasks.dueDate), desc(tasks.points), desc(tasks.createdAt)),
    db
      .select()
      .from(events)
      .where(eq(events.profileId, PROFILE_ID))
      .orderBy(desc(events.id))
      .limit(1200),
    db.select().from(achievements).where(eq(achievements.profileId, PROFILE_ID)),
    db.select().from(quoteLikes).where(eq(quoteLikes.profileId, PROFILE_ID)),
  ]);

  const profileRow = profileRows[0] ?? {
    id: PROFILE_ID,
    name: "Achiever",
    dailyGoal: 3,
    soundOn: true,
    createdAt: new Date(),
  };

  const taskList = taskRows.map(mapTask);
  const taskById = new Map(taskList.map((task) => [task.id, task]));
  const taskPoints = new Map(taskList.map((task) => [task.id, task.points]));
  const today = normalizeDay(todayOverride) ?? dayKey();

  const rawCompletions = eventRows
    .filter((event) => event.kind === "complete" && event.points > 0)
    .map((event) => ({
      id: event.id,
      day: event.day,
      points: event.points,
      createdAt: event.createdAt,
      taskId: event.taskId,
    }));

  // Only the most recent completion of a quest that is *still* completed counts.
  // Reopening a quest (or re-completing it) must not inflate the streak or today's tally.
  const latestCompletion = new Map<number, { id: number; at: number }>();
  for (const event of rawCompletions) {
    if (!event.taskId) continue;
    const current = latestCompletion.get(event.taskId);
    const at = event.createdAt.getTime();
    if (!current || at >= current.at) latestCompletion.set(event.taskId, { id: event.id, at });
  }

  const completeEvents = rawCompletions.filter((event) => {
    if (!event.taskId) return true;
    const task = taskById.get(event.taskId);
    if (!task || !task.completed) return false;
    return latestCompletion.get(event.taskId)?.id === event.id;
  });

  const allSignedEvents = eventRows.map((event) => ({
    id: event.id,
    taskId: event.taskId,
    kind: event.kind,
    label: event.label,
    points: event.points,
    day: event.day,
    createdAt: event.createdAt.toISOString(),
  }));

  const totalPoints = Math.max(
    0,
    eventRows.reduce((sum, event) => sum + event.points, 0),
  );

  const daySet = new Set(completeEvents.map((event) => event.day));
  const sortedDays = [...daySet].sort();

  // Best streak: longest run of consecutive active days in history.
  let bestStreak = 0;
  let running = 0;
  let previous: string | null = null;
  for (const day of sortedDays) {
    running = previous && daysBetween(previous, day) === 1 ? running + 1 : 1;
    bestStreak = Math.max(bestStreak, running);
    previous = day;
  }

  // Live streak: consecutive active days ending today, or ending yesterday
  // (still alive until the current day is over).
  const yesterday = shiftDay(today, -1);
  const anchor = daySet.has(today) ? today : daySet.has(yesterday) ? yesterday : null;
  let streak = 0;
  if (anchor) {
    for (let i = 0; i < 4000; i += 1) {
      const cursor = shiftDay(anchor, -i);
      if (!daySet.has(cursor)) break;
      streak += 1;
    }
  }

  const streakAtRisk = streak > 0 && !daySet.has(today);
  const week = buildWeek(completeEvents, today);

  const completedToday = completeEvents.filter((event) => event.day === today).length;
  const pointsToday = eventRows
    .filter((event) => event.day === today)
    .reduce((sum, event) => sum + event.points, 0);

  const perDay = new Map<string, number>();
  for (const event of completeEvents) {
    perDay.set(event.day, (perDay.get(event.day) ?? 0) + 1);
  }
  const maxDayDone = Math.max(0, ...perDay.values());

  let bestMultiplier = 1;
  for (const event of completeEvents) {
    if (!event.taskId) continue;
    const base = taskPoints.get(event.taskId);
    if (base && base > 0) bestMultiplier = Math.max(bestMultiplier, event.points / base);
  }

  const earlyBirdCount = completeEvents.filter(
    (event) => event.createdAt.getUTCHours() < 8,
  ).length;
  const nightOwlCount = completeEvents.filter(
    (event) => event.createdAt.getUTCHours() >= 23,
  ).length;

  const open = taskList.filter((task) => !task.completed);
  const categoryMap = new Map<string, { category: string; total: number; done: number }>();
  for (const task of taskList) {
    const entry = categoryMap.get(task.category) ?? {
      category: task.category,
      total: 0,
      done: 0,
    };
    entry.total += 1;
    if (task.completed) entry.done += 1;
    categoryMap.set(task.category, entry);
  }

  const stats: Stats = {
    totalPoints,
    completedTotal: completeEvents.length,
    completedToday,
    pointsToday,
    openCount: open.length,
    dueTodayCount: open.filter((task) => task.dueDate === today).length,
    overdueCount: open.filter((task) => task.dueDate !== null && task.dueDate < today).length,
    streak,
    bestStreak,
    streakAtRisk,
    today,
    week,
    favoriteCount: likeRows.length,
    activeDays: daySet.size,
    maxDayDone,
    bestMultiplier,
    earlyBirdCount,
    nightOwlCount,
    categoryCounts: [...categoryMap.values()].sort((a, b) => b.total - a.total),
  };

  const ledger: LedgerEntry[] = allSignedEvents.slice(0, 14);

  return {
    profile: {
      id: profileRow.id,
      name: profileRow.name,
      dailyGoal: profileRow.dailyGoal,
      soundOn: profileRow.soundOn,
    },
    tasks: taskList,
    ledger,
    achievements: achievementRows.map((row) => ({
      code: row.code,
      unlockedAt: row.unlockedAt.toISOString(),
    })),
    likes: likeRows.map((row) => ({
      quoteKey: row.quoteKey,
      quoteText: row.quoteText,
      author: row.author,
    })),
    stats,
  };
}

export type MutationResult = {
  state: AppState;
  reward?: Reward | null;
  created?: Task;
  createdCount?: number;
};

async function countRecentCompletions(now: Date): Promise<number> {
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(events)
    .where(
      and(
        eq(events.profileId, PROFILE_ID),
        eq(events.kind, "complete"),
        gte(events.createdAt, fiveMinutesAgo),
      ),
    );
  return Number(rows[0]?.count ?? 0);
}

async function syncAchievements(state: AppState): Promise<string[]> {
  const completedTasks = state.tasks.filter((task) => task.completed);
  const categories = new Set(completedTasks.map((task) => task.category));

  const earned = evaluateAchievements({
    totalDone: Math.max(state.stats.completedTotal, completedTasks.length),
    bestStreak: state.stats.bestStreak,
    tierIndex: tierForPoints(state.stats.totalPoints).index,
    maxDayDone: state.stats.maxDayDone,
    bestMultiplier: state.stats.bestMultiplier,
    epicDone: completedTasks.filter((task) => task.priority === "epic").length,
    distinctCategories: categories.size,
    favoriteCount: state.stats.favoriteCount,
    createdCount: state.tasks.length,
    earlyBird: state.stats.earlyBirdCount,
    nightOwl: state.stats.nightOwlCount,
    cleanSweep: state.stats.openCount === 0 && state.tasks.length > 0,
  });

  const known = new Set(state.achievements.map((item) => item.code));
  const fresh = earned.filter((code) => !known.has(code) && ACHIEVEMENT_MAP.has(code));
  if (fresh.length === 0) return [];

  await db
    .insert(achievements)
    .values(fresh.map((code) => ({ profileId: PROFILE_ID, code })))
    .onConflictDoNothing();

  return fresh;
}

/** Fetches state and persists any newly earned achievements. */
export async function getSyncedState(todayOverride?: string): Promise<AppState> {
  const state = await getAppState(todayOverride);
  const fresh = await syncAchievements(state);
  if (fresh.length === 0) return state;
  const now = new Date().toISOString();
  return {
    ...state,
    achievements: [...state.achievements, ...fresh.map((code) => ({ code, unlockedAt: now }))],
  };
}

export async function completeTask(
  taskId: number,
  todayOverride?: string,
): Promise<MutationResult | null> {
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.profileId, PROFILE_ID)))
    .limit(1);
  const task = rows[0];
  if (!task) return null;

  const before = await getAppState(todayOverride);
  if (task.completed) return { state: before, reward: null };

  const now = new Date();
  const day = normalizeDay(todayOverride) ?? dayKey(now);
  const chain = await countRecentCompletions(now);
  const multiplier = 1 + Math.min(chain, 6) * 0.25;
  const awarded = Math.max(1, Math.round(task.points * multiplier));

  await db.insert(events).values({
    profileId: PROFILE_ID,
    taskId: task.id,
    kind: "complete",
    label: task.title,
    points: awarded,
    day,
    createdAt: now,
  });

  await db
    .update(tasks)
    .set({ completed: true, completedAt: now, awardedPoints: awarded })
    .where(eq(tasks.id, task.id));

  const profileRows = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, PROFILE_ID))
    .limit(1);
  const goal = profileRows[0]?.dailyGoal ?? 3;

  const completionsTodayRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(events)
    .where(
      and(
        eq(events.profileId, PROFILE_ID),
        eq(events.kind, "complete"),
        eq(events.day, day),
      ),
    );
  const completionsToday = Number(completionsTodayRows[0]?.count ?? 0);

  const bonusRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(events)
    .where(and(eq(events.profileId, PROFILE_ID), eq(events.kind, "bonus"), eq(events.day, day)));
  const bonusAlreadyGranted = Number(bonusRows[0]?.count ?? 0) > 0;

  let dailyBonus: number | null = null;
  let dailyBonusLabel: string | null = null;
  if (completionsToday >= goal && !bonusAlreadyGranted) {
    dailyBonus = 25;
    dailyBonusLabel = `Daily goal smashed — ${goal} quests today`;
    await db.insert(events).values({
      profileId: PROFILE_ID,
      taskId: null,
      kind: "bonus",
      label: dailyBonusLabel,
      points: dailyBonus,
      day,
      createdAt: now,
    });
  }

  const previousTier = tierForPoints(before.stats.totalPoints);
  const state = await getAppState(day);
  const newAchievements = await syncAchievements(state);
  const finalState = await getAppState(day);
  const currentTier = tierForPoints(finalState.stats.totalPoints);

  return {
    state: finalState,
    reward: {
      awarded,
      basePoints: task.points,
      multiplier,
      chain: chain + 1,
      totalPoints: finalState.stats.totalPoints,
      previousTierIndex: previousTier.index,
      tierIndex: currentTier.index,
      dailyBonus,
      dailyBonusLabel,
      newAchievements,
      goalReached: completionsToday >= goal,
    },
  };
}

export async function uncompleteTask(
  taskId: number,
  todayOverride?: string,
): Promise<MutationResult | null> {
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.profileId, PROFILE_ID)))
    .limit(1);
  const task = rows[0];
  if (!task) return null;

  if (task.completed) {
    const clawback = task.awardedPoints > 0 ? task.awardedPoints : task.points;
    await db.insert(events).values({
      profileId: PROFILE_ID,
      taskId: task.id,
      kind: "uncomplete",
      label: `Reopened: ${task.title}`,
      points: -clawback,
      day: normalizeDay(todayOverride) ?? dayKey(),
    });
    await db
      .update(tasks)
      .set({ completed: false, completedAt: null, awardedPoints: 0 })
      .where(eq(tasks.id, task.id));
  }

  return { state: await getAppState(todayOverride), reward: null };
}

export type TaskInput = {
  title: string;
  notes?: string | null;
  category?: string;
  priority?: Priority;
  points?: number;
  dueDate?: string | null;
};

function normalizeTaskInput(input: TaskInput) {
  const title = String(input.title ?? "").trim().slice(0, 180);
  if (!title) return null;
  const priority: Priority = (["low", "medium", "high", "epic"] as Priority[]).includes(
    input.priority ?? "medium",
  )
    ? (input.priority as Priority)
    : "medium";
  const points =
    typeof input.points === "number" && Number.isFinite(input.points)
      ? Math.max(5, Math.min(200, Math.round(input.points)))
      : pointsForPriority(priority);
  const category = String(input.category ?? "Personal").trim().slice(0, 40) || "Personal";
  const dueDate =
    typeof input.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.dueDate)
      ? input.dueDate
      : null;
  return {
    title,
    notes: input.notes ? String(input.notes).trim().slice(0, 800) : null,
    priority,
    points,
    category,
    dueDate,
  };
}

export async function createTask(
  input: TaskInput,
  todayOverride?: string,
): Promise<MutationResult | null> {
  const data = normalizeTaskInput(input);
  if (!data) return null;
  const [created] = await db
    .insert(tasks)
    .values({
      profileId: PROFILE_ID,
      title: data.title,
      notes: data.notes,
      category: data.category,
      priority: data.priority,
      points: data.points,
      dueDate: data.dueDate,
    })
    .returning({ id: tasks.id });

  const state = await getSyncedState(todayOverride);
  return { state, created: state.tasks.find((task) => task.id === created.id) };
}

export async function updateTask(
  taskId: number,
  input: TaskInput,
  todayOverride?: string,
): Promise<MutationResult | null> {
  const data = normalizeTaskInput(input);
  if (!data) return null;
  await db
    .update(tasks)
    .set({
      title: data.title,
      notes: data.notes,
      category: data.category,
      priority: data.priority,
      points: data.points,
      dueDate: data.dueDate,
    })
    .where(and(eq(tasks.id, taskId), eq(tasks.profileId, PROFILE_ID)));
  return { state: await getSyncedState(todayOverride) };
}

export async function deleteTask(taskId: number, todayOverride?: string): Promise<MutationResult> {
  await db.delete(tasks).where(and(eq(tasks.id, taskId), eq(tasks.profileId, PROFILE_ID)));
  return { state: await getSyncedState(todayOverride) };
}

export async function clearCompleted(todayOverride?: string): Promise<MutationResult> {
  await db.delete(tasks).where(and(eq(tasks.profileId, PROFILE_ID), eq(tasks.completed, true)));
  return { state: await getSyncedState(todayOverride) };
}

export async function updateProfile(
  input: {
    name?: string;
    dailyGoal?: number;
    soundOn?: boolean;
  },
  todayOverride?: string,
): Promise<MutationResult> {
  const patch: Partial<{ name: string; dailyGoal: number; soundOn: boolean }> = {};
  if (typeof input.name === "string") {
    const name = input.name.trim().slice(0, 40);
    if (name) patch.name = name;
  }
  if (typeof input.dailyGoal === "number" && Number.isFinite(input.dailyGoal)) {
    patch.dailyGoal = Math.max(1, Math.min(20, Math.round(input.dailyGoal)));
  }
  if (typeof input.soundOn === "boolean") patch.soundOn = input.soundOn;
  if (Object.keys(patch).length > 0) {
    await db.update(profiles).set(patch).where(eq(profiles.id, PROFILE_ID));
  }
  return { state: await getSyncedState(todayOverride) };
}

export async function toggleQuoteLike(
  input: {
    quoteKey: string;
    quoteText: string;
    author: string;
  },
  todayOverride?: string,
): Promise<MutationResult> {
  const quoteKey = String(input.quoteKey ?? "").slice(0, 120);
  if (!quoteKey) return { state: await getSyncedState(todayOverride) };
  const existing = await db
    .select({ id: quoteLikes.id })
    .from(quoteLikes)
    .where(and(eq(quoteLikes.profileId, PROFILE_ID), eq(quoteLikes.quoteKey, quoteKey)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(quoteLikes).where(eq(quoteLikes.id, existing[0].id));
  } else {
    await db
      .insert(quoteLikes)
      .values({
        profileId: PROFILE_ID,
        quoteKey,
        quoteText: String(input.quoteText ?? "").slice(0, 400),
        author: String(input.author ?? "Unknown").slice(0, 120),
      })
      .onConflictDoNothing();
  }

  return { state: await getSyncedState(todayOverride) };
}

/** Wipes every quest, XP event, trophy and saved quote — a true fresh start. */
export async function resetAll(todayOverride?: string): Promise<MutationResult> {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(918273)`);
    await tx.delete(events).where(eq(events.profileId, PROFILE_ID));
    await tx.delete(achievements).where(eq(achievements.profileId, PROFILE_ID));
    await tx.delete(quoteLikes).where(eq(quoteLikes.profileId, PROFILE_ID));
    await tx.delete(tasks).where(eq(tasks.profileId, PROFILE_ID));
  });
  return { state: await getSyncedState(todayOverride) };
}

export async function createTasksBulk(
  inputs: TaskInput[],
  todayOverride?: string,
): Promise<MutationResult> {
  const rows = inputs
    .slice(0, 80)
    .map(normalizeTaskInput)
    .filter((item): item is NonNullable<ReturnType<typeof normalizeTaskInput>> => item !== null)
    .map((item) => ({
      profileId: PROFILE_ID,
      title: item.title,
      notes: item.notes,
      category: item.category,
      priority: item.priority,
      points: item.points,
      dueDate: item.dueDate,
    }));

  if (rows.length === 0) {
    return { state: await getSyncedState(todayOverride), createdCount: 0 };
  }

  await db.insert(tasks).values(rows);
  return { state: await getSyncedState(todayOverride), createdCount: rows.length };
}
