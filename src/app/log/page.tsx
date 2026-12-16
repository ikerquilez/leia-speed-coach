import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ChevronRight } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import {
  addDays,
  fetchTrainingRows,
  painLevel,
  SESSION_CHIP,
  SESSION_LABEL,
  sessionLoad,
  todayISO,
  weekdayDate,
  weeklyLoads,
  weekStart,
  type CheckinRow,
  type SessionRow,
} from "@/lib/tracking";
import { CheckinForm } from "./checkin-form";
import { deleteSession } from "./actions";
import { LoadChart } from "./load-chart";

export const metadata = { title: "Log" };

const WEEKS = 6;
const PAIN_DAYS = 14;
const fmt = (n: number) => n.toLocaleString("en-US");

function Wrap({ href, title, children }: { href: string | null; title: string; children: ReactNode }) {
  const cls = "relative flex h-full flex-col justify-end rounded-sm";
  return href ? (
    <Link href={href} title={title} aria-label={title} className={`${cls} hover:bg-surface-2`}>
      {children}
    </Link>
  ) : (
    <div title={title} className={cls}>
      {children}
    </div>
  );
}

function PainChart({ checkins, today, canWrite }: { checkins: CheckinRow[]; today: string; canWrite: boolean }) {
  const byDate = new Map(checkins.map((c) => [c.date, c]));
  const days = Array.from({ length: PAIN_DAYS }, (_, i) => addDays(today, i - (PAIN_DAYS - 1)));
  const logged = checkins.filter((c) => days.includes(c.date));
  const peak = logged.reduce<CheckinRow | null>((p, c) => (!p || c.back_pain > p.back_pain ? c : p), null);

  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="section-title">Back pain</h2>
        <span className="text-xs text-muted">Last {PAIN_DAYS} days · 0-10</span>
      </div>
      {logged.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No check-ins yet. Each day&apos;s score shows up here.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">
            {logged.length} of {PAIN_DAYS} days logged
            {peak ? (
              <>
                {" "}
                · highest <strong className="text-foreground">{peak.back_pain}</strong> on {weekdayDate(peak.date)}
              </>
            ) : null}
          </p>
          <div className="mt-4 grid h-28 items-end gap-[2px]" style={{ gridTemplateColumns: `repeat(${PAIN_DAYS}, minmax(0, 1fr))` }}>
            {days.map((d) => {
              const c = byDate.get(d);
              const v = c?.back_pain;
              const label = c ? `${weekdayDate(d)}: back pain ${v}${c.note ? ` · ${c.note}` : ""}` : `${weekdayDate(d)}: no check-in`;
              return (
                <Wrap key={d} href={canWrite ? `/log/checkin?date=${d}` : null} title={label}>
                  {v === undefined ? (
                    <span className="mx-auto mb-0.5 block size-1 rounded-full bg-line" />
                  ) : (
                    <>
                      {v >= 4 || d === today ? (
                        <span className="mb-0.5 text-center text-[10px] font-semibold text-foreground tabular-nums">{v}</span>
                      ) : null}
                      <span
                        className={`block w-full rounded-t-[4px] ${painLevel(v) === "low" ? "bg-accent/45" : "bg-accent"}`}
                        style={{ height: `${Math.max(v * 10, 3)}%` }}
                      />
                    </>
                  )}
                </Wrap>
              );
            })}
          </div>
          <div className="mt-1 grid gap-[2px] border-t border-line pt-1 text-center text-[10px] text-muted" style={{ gridTemplateColumns: `repeat(${PAIN_DAYS}, minmax(0, 1fr))` }}>
            {days.map((d) => (
              <span key={d}>{new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" })}</span>
            ))}
          </div>
          {canWrite ? <p className="mt-2 text-xs text-muted">Tap a day to fill it in or change it.</p> : null}
          <table className="sr-only">
            <caption>Back pain by day</caption>
            <tbody>
              {logged.map((c) => (
                <tr key={c.date}>
                  <th scope="row">{c.date}</th>
                  <td>{c.back_pain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}

function MissedDayLink({ today }: { today: string }) {
  return (
    <Link href={`/log/checkin?date=${addDays(today, -1)}`} className="link mt-4 inline-block text-sm">
      Missed a day? Fill in an earlier check-in
    </Link>
  );
}

function TodayCheckin({
  athleteId,
  today,
  checkin,
  canWrite,
}: {
  athleteId: string;
  today: string;
  checkin: CheckinRow | null;
  canWrite: boolean;
}) {
  const summary = checkin ? (
    <span className="text-sm text-muted">
      Back pain <strong className="text-foreground">{checkin.back_pain}</strong>
      {checkin.soreness !== null ? ` · soreness ${checkin.soreness}` : ""}
      {checkin.fatigue !== null ? ` · tiredness ${checkin.fatigue}` : ""}
      {checkin.sleep_hours !== null ? ` · ${checkin.sleep_hours} h sleep` : ""}
    </span>
  ) : null;

  if (!canWrite) {
    return (
      <section className="card">
        <h2 className="section-title">Today&apos;s check-in</h2>
        <p className="mt-1">{summary ?? <span className="text-sm text-muted">Not logged yet today.</span>}</p>
      </section>
    );
  }

  if (checkin) {
    return (
      <details className="card group">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <span>
            <span className="section-title flex items-center gap-2">
              Today&apos;s check-in <span className="chip bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">✓ Done</span>
            </span>
            {summary}
          </span>
          <span className="link text-sm group-open:hidden">Edit</span>
        </summary>
        <div className="mt-4">
          <CheckinForm athleteId={athleteId} date={today} existing={checkin} />
        </div>
        <MissedDayLink today={today} />
      </details>
    );
  }

  return (
    <section id="checkin" className="card scroll-mt-4">
      <h2 className="section-title">Today&apos;s check-in</h2>
      <p className="mb-4 text-sm text-muted">Takes 20 seconds. Only the family and the PT see it.</p>
      <CheckinForm athleteId={athleteId} date={today} existing={null} />
      <MissedDayLink today={today} />
    </section>
  );
}

/**
 * Coaches see weekly load, the weekly summary and the plain-language version of
 * PT notes, but not check-in details, session notes or the PT's notes themselves.
 */
function CoachTraining({
  athleteName,
  weeks,
  ptSummaries,
}: {
  athleteName: string;
  weeks: ReturnType<typeof weeklyLoads>;
  ptSummaries: { date: string; plain_summary: string }[];
}) {
  const first = athleteName.split(" ")[0];
  return (
    <>
      <AppHeader athleteName={athleteName} role="coach" />
      <main className="page space-y-6">
        <div>
          <p className="eyebrow">{first}&apos;s training</p>
          <h1 className="page-title">Weekly load</h1>
        </div>
        <nav aria-label="More tracking" className="grid grid-cols-2 gap-3">
          <Link href="/tests" className="card flex items-center justify-between gap-2 py-3 hover:bg-surface-2">
            <span className="font-medium">Speed tests</span>
            <ChevronRight className="size-5 text-muted" />
          </Link>
          <Link href="/log/summary" className="card flex items-center justify-between gap-2 py-3 hover:bg-surface-2">
            <span className="font-medium">Weekly summary</span>
            <ChevronRight className="size-5 text-muted" />
          </Link>
        </nav>
        <LoadChart weeks={weeks} />
        <section>
          <h2 className="section-title mb-1">From the PT, in plain words</h2>
          <p className="mb-3 text-xs text-muted">Plain-language versions of the physical therapist&apos;s notes, newest first.</p>
          {ptSummaries.length === 0 ? (
            <p className="card text-sm text-muted">Nothing yet.</p>
          ) : (
            <ul className="space-y-3">
              {ptSummaries.map((n, i) => (
                <li key={`${n.date}-${i}`} className="card">
                  <span className="text-xs font-semibold tracking-wide text-muted uppercase">{weekdayDate(n.date)}</span>
                  <p className="mt-2 text-sm whitespace-pre-wrap">{n.plain_summary}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

async function LogContent() {
  const { supabase, userId, membership } = await getCurrentMembership();
  if (!membership) redirect("/");

  const { athlete, role } = membership;
  const today = todayISO();
  const from = addDays(weekStart(today), -7 * (WEEKS - 1));

  if (role === "coach") {
    const [rows, { data: ptSummaries }] = await Promise.all([
      fetchTrainingRows(supabase, athlete.id, from, today),
      supabase.rpc("pt_plain_summaries", { p_athlete: athlete.id }),
    ]);
    return (
      <CoachTraining
        athleteName={athlete.name}
        weeks={weeklyLoads(rows, today, WEEKS)}
        ptSummaries={((ptSummaries ?? []) as { date: string; plain_summary: string }[]).slice(0, 10)}
      />
    );
  }

  const [{ data: sessions }, { data: checkins }] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, date, kind, minutes, rpe, notes, created_by")
      .eq("athlete_id", athlete.id)
      .gte("date", from)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("checkins")
      .select("id, date, back_pain, soreness, fatigue, sleep_hours, note")
      .eq("athlete_id", athlete.id)
      .gte("date", addDays(today, -(PAIN_DAYS - 1)))
      .order("date", { ascending: false }),
  ]);

  const sessionRows = (sessions ?? []) as SessionRow[];
  const checkinRows = ((checkins ?? []) as CheckinRow[]).map((c) => ({
    ...c,
    sleep_hours: c.sleep_hours === null ? null : Number(c.sleep_hours),
  }));
  const todays = checkinRows.find((c) => c.date === today) ?? null;
  const recent = sessionRows.filter((s) => s.date >= addDays(today, -13));
  const first = athlete.name.split(" ")[0];

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-6">
        <div>
          <p className="eyebrow">{first}&apos;s log</p>
          <h1 className="page-title">Check-in and training</h1>
        </div>

        <nav aria-label="More tracking" className="grid grid-cols-2 gap-3">
          <Link href="/tests" className="card flex items-center justify-between gap-2 py-3 hover:bg-surface-2">
            <span className="font-medium">Speed tests</span>
            <ChevronRight className="size-5 text-muted" />
          </Link>
          {role === "admin" || role === "pt" ? (
            <>
              <Link href="/log/pt" className="card flex items-center justify-between gap-2 py-3 hover:bg-surface-2">
                <span className="font-medium">PT notes</span>
                <ChevronRight className="size-5 text-muted" />
              </Link>
              <Link href="/log/summary" className="card col-span-2 flex items-center justify-between gap-2 py-3 hover:bg-surface-2">
                <span>
                  <span className="block font-medium">Weekly summary</span>
                  <span className="block text-xs text-muted">Share with the PT, coach or family</span>
                </span>
                <ChevronRight className="size-5 text-muted" />
              </Link>
            </>
          ) : null}
        </nav>

        <TodayCheckin athleteId={athlete.id} today={today} checkin={todays} canWrite={role === "admin" || role === "athlete"} />
        <PainChart checkins={checkinRows} today={today} canWrite={role === "admin" || role === "athlete"} />
        <LoadChart weeks={weeklyLoads(sessionRows, today, WEEKS)} />

        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="section-title">Sessions</h2>
            <span className="text-xs text-muted">Last 2 weeks</span>
          </div>
          <Link href="/log/session" className="btn-primary mb-3 w-full sm:w-auto">
            + Log a session
          </Link>
          {recent.length === 0 ? (
            <p className="card text-sm text-muted">
              No sessions yet. Log practices, games, PT and training so the weekly load adds up.
            </p>
          ) : (
            <ul className="card divide-y divide-line p-0">
              {recent.map((s) => (
                <li key={s.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`chip ${SESSION_CHIP[s.kind] ?? ""}`}>{SESSION_LABEL[s.kind] ?? s.kind}</span>
                      <span className="text-xs text-muted">{weekdayDate(s.date)}</span>
                    </div>
                    <div className="mt-1 text-sm">
                      {s.minutes} min · effort {s.rpe} ·{" "}
                      <span className="text-muted">load {fmt(sessionLoad(s))}</span>
                    </div>
                    {s.notes ? <p className="mt-1 text-sm text-muted">{s.notes}</p> : null}
                  </div>
                  {role === "admin" || s.created_by === userId ? (
                    <div className="flex shrink-0 items-center gap-3">
                      <Link href={`/log/session?id=${s.id}`} className="link text-xs">
                        Edit
                      </Link>
                      <form action={deleteSession}>
                        <input type="hidden" name="id" value={s.id} />
                        <button type="submit" className="link-danger text-xs">
                          Delete
                        </button>
                      </form>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

export default function LogPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <LogContent />
    </Suspense>
  );
}
