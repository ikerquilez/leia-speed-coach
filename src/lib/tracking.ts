import type { SupabaseClient } from "@supabase/supabase-js";
import { CATEGORY_CHIP } from "@/lib/clips";

// The family is in Los Angeles. Dates are stored as plain dates, so "today"
// must be the family's today, not the server's (UTC).
export const APP_TIME_ZONE = "America/Los_Angeles";

export function todayISO(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(now); // YYYY-MM-DD
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week that contains `iso`. */
export function weekStart(iso: string) {
  const day = new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(iso, -((day + 6) % 7));
}

export function shortDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function weekdayDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export const SESSION_KINDS = [
  "practice",
  "game",
  "drill",
  "personal_training",
  "physical_therapy",
  "corrective",
  "other",
] as const;
export type SessionKind = (typeof SESSION_KINDS)[number];

export const SESSION_LABEL: Record<SessionKind, string> = {
  practice: "Team practice",
  game: "Game",
  drill: "Speed & drills",
  personal_training: "Personal training",
  physical_therapy: "Physical therapy",
  corrective: "Corrective exercise",
  other: "Other",
};

export const SESSION_CHIP: Record<SessionKind, string> = {
  practice: "bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-200",
  game: CATEGORY_CHIP.game,
  drill: CATEGORY_CHIP.drill,
  personal_training: CATEGORY_CHIP.personal_training,
  physical_therapy: CATEGORY_CHIP.physical_therapy,
  corrective: CATEGORY_CHIP.corrective,
  other: "bg-stone-200 text-stone-800 dark:bg-stone-800 dark:text-stone-200",
};

export function isSessionKind(v: unknown): v is SessionKind {
  return typeof v === "string" && (SESSION_KINDS as readonly string[]).includes(v);
}

// Session effort on the CR-10 scale used for session RPE.
export const EFFORT_LABEL: Record<number, string> = {
  1: "Very easy",
  2: "Easy",
  3: "Moderate",
  4: "Somewhat hard",
  5: "Hard",
  6: "Hard",
  7: "Very hard",
  8: "Very hard",
  9: "Very hard",
  10: "Max effort",
};

export type SessionRow = {
  id: string;
  date: string;
  kind: SessionKind;
  minutes: number;
  rpe: number;
  notes: string | null;
  created_by: string | null;
};

/** Session load = minutes × effort (session-RPE method). */
export const sessionLoad = (s: Pick<SessionRow, "minutes" | "rpe">) => s.minutes * s.rpe;

export type WeekLoad = {
  start: string;
  load: number;
  minutes: number;
  sessions: number;
  /** Days with at least one session. */
  days: number;
  /** Minutes-weighted average effort, or null with no sessions. */
  avgEffort: number | null;
  hardest: { date: string; kind: SessionKind; load: number } | null;
  byKind: { kind: SessionKind; minutes: number; load: number; sessions: number }[];
};

/** Load per Monday-to-Sunday week, oldest first, ending with the week of `today`. */
export function weeklyLoads(sessions: SessionRow[], today: string, weeks: number): WeekLoad[] {
  const current = weekStart(today);
  const out: WeekLoad[] = [];
  for (let i = weeks - 1; i >= 0; i--)
    out.push({
      start: addDays(current, -7 * i),
      load: 0,
      minutes: 0,
      sessions: 0,
      days: 0,
      avgEffort: null,
      hardest: null,
      byKind: [],
    });
  const byStart = new Map(out.map((w) => [w.start, { week: w, days: new Set<string>(), kinds: new Map<SessionKind, WeekLoad["byKind"][number]>() }]));
  for (const s of sessions) {
    const acc = byStart.get(weekStart(s.date));
    if (!acc) continue;
    const { week: w } = acc;
    const load = sessionLoad(s);
    w.load += load;
    w.minutes += s.minutes;
    w.sessions += 1;
    acc.days.add(s.date);
    if (!w.hardest || load > w.hardest.load) w.hardest = { date: s.date, kind: s.kind, load };
    const k = acc.kinds.get(s.kind) ?? { kind: s.kind, minutes: 0, load: 0, sessions: 0 };
    k.minutes += s.minutes;
    k.load += load;
    k.sessions += 1;
    acc.kinds.set(s.kind, k);
  }
  for (const { week: w, days, kinds } of byStart.values()) {
    w.days = days.size;
    w.avgEffort = w.minutes > 0 ? Math.round((w.load / w.minutes) * 10) / 10 : null;
    w.byKind = [...kinds.values()].sort((a, b) => b.minutes - a.minutes);
  }
  return out;
}

/**
 * Compares this week with the average of the four weeks before it. Only
 * speaks up once there are at least two earlier weeks with training logged,
 * so a first week of logging doesn't look like a spike.
 */
export function loadCheck(weeks: WeekLoad[]) {
  const current = weeks[weeks.length - 1];
  const previous = weeks.slice(-5, -1).filter((w) => w.load > 0);
  if (previous.length < 2) return { average: null, ratio: null, high: false };
  const average = Math.round(previous.reduce((sum, w) => sum + w.load, 0) / previous.length);
  const ratio = average > 0 ? current.load / average : null;
  return { average, ratio, high: ratio !== null && ratio >= 1.3 };
}

export type CheckinRow = {
  id: string;
  date: string;
  back_pain: number;
  soreness: number | null;
  fatigue: number | null;
  sleep_hours: number | null;
  note: string | null;
};

/** 0-3 low, 4-6 moderate, 7-10 high. */
export function painLevel(v: number) {
  return v >= 7 ? "high" : v >= 4 ? "moderate" : "low";
}

export const TESTS = ["10m", "20m", "flying10m", "40yd"] as const;
export type TestKind = (typeof TESTS)[number];

export const TEST_LABEL: Record<TestKind, string> = {
  "10m": "10 m",
  "20m": "20 m",
  flying10m: "Flying 10 m",
  "40yd": "40 yd",
};

export const TEST_HELP: Record<TestKind, string> = {
  "10m": "Standing start, acceleration",
  "20m": "Standing start, acceleration into speed",
  flying10m: "10 m timed after a 20 m run-in, top speed",
  "40yd": "Standing start, 36.6 m",
};

export const METHODS = ["hand", "video", "gates"] as const;
export type Method = (typeof METHODS)[number];
export const METHOD_LABEL: Record<Method, string> = { hand: "Stopwatch", video: "Video", gates: "Timing gates" };

export function isTest(v: unknown): v is TestKind {
  return typeof v === "string" && (TESTS as readonly string[]).includes(v);
}

export type TestRow = {
  id: string;
  date: string;
  test: TestKind;
  seconds: number;
  method: Method | null;
  notes: string | null;
  created_by: string | null;
};

export type PtNoteRow = {
  id: string;
  date: string;
  note: string | null;
  restrictions: string | null;
  share_restrictions_with_coach: boolean;
  created_by: string | null;
};

export function hoursMinutes(min: number) {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/**
 * Sessions as weekly-load rows, read through training_minutes(), which every
 * team member can call (coaches included) and which leaves out notes.
 */
export async function fetchTrainingRows(
  supabase: SupabaseClient,
  athleteId: string,
  from: string,
  to: string,
): Promise<SessionRow[]> {
  const { data } = await supabase.rpc("training_minutes", { p_athlete: athleteId, p_from: from, p_to: to });
  return ((data ?? []) as { date: string; kind: SessionKind; minutes: number; rpe: number }[]).map((s, i) => ({
    id: `${s.date}-${i}`,
    date: s.date,
    kind: s.kind,
    minutes: s.minutes,
    rpe: s.rpe,
    notes: null,
    created_by: null,
  }));
}
