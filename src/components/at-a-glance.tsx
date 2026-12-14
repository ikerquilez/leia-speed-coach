import Link from "next/link";
import type { createClient } from "@/lib/supabase/server";
import { ChevronRight } from "@/components/icons";
import {
  addDays,
  loadCheck,
  painLevel,
  todayISO,
  weekdayDate,
  weeklyLoads,
  weekStart,
  type SessionRow,
} from "@/lib/tracking";

const fmt = (n: number) => n.toLocaleString("en-US");

/** Home summary for the family and the PT: today's check-in, back pain this week, training this week. */
export async function AtAGlance({
  supabase,
  athleteId,
  canCheckIn,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  athleteId: string;
  canCheckIn: boolean;
}) {
  const today = todayISO();
  const [{ data: checkins }, { data: sessions }] = await Promise.all([
    supabase
      .from("checkins")
      .select("date, back_pain")
      .eq("athlete_id", athleteId)
      .gte("date", addDays(today, -6))
      .order("date", { ascending: true }),
    supabase
      .from("sessions")
      .select("id, date, kind, minutes, rpe, notes, created_by")
      .eq("athlete_id", athleteId)
      .gte("date", addDays(weekStart(today), -28)),
  ]);

  const week = (checkins ?? []) as { date: string; back_pain: number }[];
  const todays = week.find((c) => c.date === today) ?? null;
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const byDate = new Map(week.map((c) => [c.date, c.back_pain]));
  const avgPain = week.length ? Math.round((week.reduce((s, c) => s + c.back_pain, 0) / week.length) * 10) / 10 : null;
  const peak = week.reduce<{ date: string; back_pain: number } | null>((p, c) => (!p || c.back_pain > p.back_pain ? c : p), null);

  const weeks = weeklyLoads((sessions ?? []) as SessionRow[], today, 5);
  const current = weeks[weeks.length - 1];
  const { average, high } = loadCheck(weeks);

  return (
    <section aria-labelledby="glance-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="glance-title" className="section-title">
          At a glance
        </h2>
        <Link href="/log" className="link text-sm">
          Open log
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href={todays || !canCheckIn ? "/log" : "/log#checkin"} className="card flex items-center gap-3 hover:bg-surface-2">
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">Today&apos;s check-in</span>
            {todays ? (
              <span className="block font-display text-2xl font-bold">
                ✓ <span className="text-base font-sans font-medium">back pain {todays.back_pain}</span>
              </span>
            ) : (
              <span className="block font-medium text-accent">{canCheckIn ? "Not done yet · 20 sec" : "Not logged yet"}</span>
            )}
          </span>
          <ChevronRight className="size-5 text-muted" />
        </Link>

        <div className="card">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-muted">Back pain, last 7 days</span>
            {avgPain !== null ? <span className="text-xs text-muted">avg {avgPain}</span> : null}
          </div>
          {week.length === 0 ? (
            <p className="mt-1 text-sm text-muted">No check-ins yet.</p>
          ) : (
            <>
              <div className="mt-2 grid h-10 grid-cols-7 items-end gap-1" aria-hidden="true">
                {days.map((d) => {
                  const v = byDate.get(d);
                  return v === undefined ? (
                    <span key={d} className="mx-auto mb-0.5 size-1 rounded-full bg-line" title={`${weekdayDate(d)}: no check-in`} />
                  ) : (
                    <span
                      key={d}
                      title={`${weekdayDate(d)}: ${v}`}
                      className={`block rounded-t-[3px] ${painLevel(v) === "low" ? "bg-accent/45" : "bg-accent"}`}
                      style={{ height: `${Math.max(v * 10, 6)}%` }}
                    />
                  );
                })}
              </div>
              <p className="mt-1 text-xs text-muted">
                {peak && peak.back_pain >= 4
                  ? `⚠︎ ${peak.back_pain} on ${weekdayDate(peak.date)}`
                  : `${week.length} of 7 days logged, all low`}
              </p>
            </>
          )}
        </div>

        <div className="card">
          <span className="block text-xs text-muted">Training this week</span>
          <span className="block font-display text-2xl leading-tight font-bold tabular-nums">
            {current.minutes} <span className="font-sans text-base font-medium">min</span>
          </span>
          <span className="block text-xs text-muted">
            {current.sessions} session{current.sessions === 1 ? "" : "s"} · load {fmt(current.load)}
            {average !== null ? ` · avg ${fmt(average)}` : ""}
          </span>
          {high ? <span className="mt-1 block text-xs font-medium text-amber-700 dark:text-amber-300">⚠︎ Big jump vs her average</span> : null}
        </div>
      </div>
    </section>
  );
}
