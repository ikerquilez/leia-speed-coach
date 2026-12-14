import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ChevronLeft } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import {
  addDays,
  hoursMinutes,
  loadCheck,
  SESSION_LABEL,
  shortDate,
  TEST_LABEL,
  TESTS,
  todayISO,
  weekdayDate,
  weeklyLoads,
  weekStart,
  type SessionRow,
  type TestKind,
} from "@/lib/tracking";
import { ShareButtons } from "./share-buttons";

export const metadata = { title: "Weekly summary" };

const fmt = (n: number) => n.toLocaleString("en-US");

async function SummaryContent({ searchParams }: { searchParams: PageProps<"/log/summary">["searchParams"] }) {
  const { supabase, membership } = await getCurrentMembership();
  if (!membership || (membership.role !== "admin" && membership.role !== "pt")) redirect("/log");
  const { athlete, role } = membership;

  const today = todayISO();
  const raw = (await searchParams).week;
  const thisWeek = weekStart(today);
  const start = typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw <= thisWeek ? weekStart(raw) : thisWeek;
  const end = addDays(start, 6);
  const first = athlete.name.split(" ")[0];

  const [{ data: sessions }, { data: checkins }, { data: tests }, { data: clips }, { data: restriction }] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, date, kind, minutes, rpe, notes, created_by")
      .eq("athlete_id", athlete.id)
      .gte("date", addDays(start, -28))
      .lte("date", end),
    supabase
      .from("checkins")
      .select("date, back_pain, soreness, fatigue, sleep_hours")
      .eq("athlete_id", athlete.id)
      .gte("date", start)
      .lte("date", end),
    supabase.from("speed_tests").select("date, test, seconds").eq("athlete_id", athlete.id).lte("date", end),
    supabase
      .from("clips")
      .select("title, recorded_on")
      .eq("athlete_id", athlete.id)
      .gte("recorded_on", start)
      .lte("recorded_on", end)
      .order("recorded_on"),
    // Only the line the PT chose to share; PT notes never go in a summary.
    supabase.rpc("coach_restriction", { p_athlete: athlete.id }),
  ]);

  // Training, with the four weeks before for comparison
  const weeks = weeklyLoads((sessions ?? []) as SessionRow[], end, 5);
  const w = weeks[weeks.length - 1];
  const { average } = loadCheck(weeks);

  // Check-ins
  const ci = (checkins ?? []).map((c) => ({ ...c, sleep_hours: c.sleep_hours === null ? null : Number(c.sleep_hours) }));
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);
  const painAvg = avg(ci.map((c) => c.back_pain));
  const painPeak = ci.reduce<(typeof ci)[number] | null>((p, c) => (!p || c.back_pain > p.back_pain ? c : p), null);
  const sleepAvg = avg(ci.flatMap((c) => (c.sleep_hours === null ? [] : [c.sleep_hours])));

  // Speed tests this week vs her best before this week
  const rows = (tests ?? []).map((t) => ({ ...t, seconds: Number(t.seconds) })) as { date: string; test: TestKind; seconds: number }[];
  const testLines = TESTS.flatMap((t) => {
    const inWeek = rows.filter((r) => r.test === t && r.date >= start);
    if (!inWeek.length) return [];
    const best = Math.min(...inWeek.map((r) => r.seconds));
    const before = rows.filter((r) => r.test === t && r.date < start).map((r) => r.seconds);
    const prevBest = before.length ? Math.min(...before) : null;
    return [{ test: t, best, prevBest, pb: prevBest === null || best < prevBest }];
  });

  const clipList = clips ?? [];
  const title = `${first}'s week, ${shortDate(start)} – ${shortDate(end)}`;

  // Plain text for messages and email
  const lines: string[] = [title, ""];
  lines.push(
    w.sessions
      ? `Training: ${hoursMinutes(w.minutes)} over ${w.sessions} session${w.sessions === 1 ? "" : "s"} on ${w.days} day${w.days === 1 ? "" : "s"}, average effort ${w.avgEffort}/10.`
      : "Training: no sessions logged.",
  );
  for (const k of w.byKind) lines.push(`  - ${SESSION_LABEL[k.kind]}: ${k.minutes} min (${k.sessions}×)`);
  if (w.sessions && average) lines.push(`  Load ${fmt(w.load)}, ${Math.round((w.load / average) * 100)}% of her 4-week average.`);
  lines.push("");
  lines.push(
    ci.length
      ? `Back pain: average ${painAvg}/10 over ${ci.length} check-in${ci.length === 1 ? "" : "s"}${painPeak ? `, highest ${painPeak.back_pain} on ${weekdayDate(painPeak.date)}` : ""}.${sleepAvg !== null ? ` Sleep about ${sleepAvg} h.` : ""}`
      : "Back pain: no check-ins logged.",
  );
  if (testLines.length) {
    lines.push("");
    lines.push("Speed tests:");
    for (const t of testLines)
      lines.push(
        `  - ${TEST_LABEL[t.test]}: ${t.best.toFixed(2)} s${t.prevBest === null ? "" : t.pb ? ` (new best, was ${t.prevBest.toFixed(2)})` : ` (best ${t.prevBest.toFixed(2)})`}`,
      );
  }
  if (clipList.length) {
    lines.push("");
    lines.push(`Clips: ${clipList.length} new: ${clipList.map((c) => c.title).join(", ")}`);
  }
  if (restriction) {
    lines.push("");
    lines.push(`Current restriction: ${restriction as string}`);
  }
  const text = lines.join("\n");

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-5">
        <div className="print:hidden">
          <Link href="/log" className="link inline-flex items-center gap-1 text-sm">
            <ChevronLeft className="size-4" /> Log
          </Link>
        </div>
        <div>
          <p className="eyebrow">Weekly summary</p>
          <h1 className="page-title">{title}</h1>
          <nav className="mt-2 flex gap-3 text-sm print:hidden" aria-label="Week">
            <Link href={`/log/summary?week=${addDays(start, -7)}`} className="link">
              ← Previous week
            </Link>
            {start < thisWeek ? (
              <Link href={`/log/summary?week=${addDays(start, 7)}`} className="link">
                Next week →
              </Link>
            ) : null}
          </nav>
        </div>

        <ShareButtons title={title} text={text} />
        <p className="text-xs text-muted print:hidden">
          Includes training, back pain, speed tests and clip names. PT notes are never included; the restriction line only
          if the PT shared it with the coach.
        </p>

        <pre className="card font-sans text-sm leading-relaxed whitespace-pre-wrap">{text}</pre>
      </main>
    </>
  );
}

export default function SummaryPage(props: PageProps<"/log/summary">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <SummaryContent searchParams={props.searchParams} />
    </Suspense>
  );
}
