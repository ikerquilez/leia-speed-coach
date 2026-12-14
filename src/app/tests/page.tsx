import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { redirect } from "next/navigation";
import { getCurrentMembership } from "@/lib/team";
import { METHOD_LABEL, shortDate, TEST_LABEL, TESTS, todayISO, weekdayDate, type TestKind, type TestRow } from "@/lib/tracking";
import { TestForm } from "./test-form";
import { deleteTest } from "./actions";

export const metadata = { title: "Speed tests" };

const s2 = (n: number) => n.toFixed(2);

/** Best time per day, oldest first. */
function bestPerDay(rows: TestRow[]) {
  const byDay = new Map<string, number>();
  for (const r of rows) byDay.set(r.date, Math.min(byDay.get(r.date) ?? Infinity, r.seconds));
  return [...byDay].map(([date, seconds]) => ({ date, seconds })).sort((a, b) => a.date.localeCompare(b.date));
}

function TrendChart({ points, label }: { points: { date: string; seconds: number }[]; label: string }) {
  const W = 320;
  const H = 120;
  const pad = { l: 34, r: 12, t: 12, b: 20 };
  const t0 = new Date(points[0].date).getTime();
  const t1 = new Date(points[points.length - 1].date).getTime();
  const lo = Math.min(...points.map((p) => p.seconds));
  const hi = Math.max(...points.map((p) => p.seconds));
  const span = Math.max(hi - lo, 0.1);
  const yMin = lo - span * 0.15;
  const yMax = hi + span * 0.15;
  const x = (d: string) =>
    t1 === t0 ? (pad.l + W - pad.r) / 2 : pad.l + ((new Date(d).getTime() - t0) / (t1 - t0)) * (W - pad.l - pad.r);
  // Lower time is better, so faster sits higher on the chart.
  const y = (s: number) => pad.t + ((s - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.seconds).toFixed(1)}`).join(" ");
  const ticks = [lo, hi].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`${label} best time per day`}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="stroke-line" strokeDasharray="2 3" />
          <text x={pad.l - 6} y={y(v) + 3} textAnchor="end" className="fill-muted text-[9px] tabular-nums">
            {s2(v)}
          </text>
        </g>
      ))}
      <text x={pad.l} y={H - 4} className="fill-muted text-[9px]">
        {shortDate(points[0].date)}
      </text>
      {points.length > 1 ? (
        <text x={W - pad.r} y={H - 4} textAnchor="end" className="fill-muted text-[9px]">
          {shortDate(points[points.length - 1].date)}
        </text>
      ) : null}
      {points.length > 1 ? <path d={path} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" /> : null}
      {points.map((p) => (
        <g key={p.date}>
          <circle cx={x(p.date)} cy={y(p.seconds)} r={4} className="fill-accent stroke-surface" strokeWidth={2} />
          <circle cx={x(p.date)} cy={y(p.seconds)} r={12} fill="transparent">
            <title>{`${weekdayDate(p.date)}: ${s2(p.seconds)} s`}</title>
          </circle>
        </g>
      ))}
    </svg>
  );
}

function TestCard({ test, rows }: { test: TestKind; rows: TestRow[] }) {
  const points = bestPerDay(rows);
  const latest = points[points.length - 1];
  const best = Math.min(...points.map((p) => p.seconds));
  const first = points[0];
  const change = latest.seconds - first.seconds;

  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="section-title">{TEST_LABEL[test]}</h2>
        <span className="text-xs text-muted">chart: up = faster</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-3">
        <div>
          <div className="text-xs text-muted">Latest</div>
          <div className="font-display text-3xl leading-none font-bold tabular-nums">
            {s2(latest.seconds)}
            <span className="ml-0.5 text-base text-muted">s</span>
          </div>
          <div className="text-xs text-muted">{shortDate(latest.date)}</div>
        </div>
        <div>
          <div className="text-xs text-muted">Best</div>
          <div className="font-display text-3xl leading-none font-bold tabular-nums">
            {s2(best)}
            <span className="ml-0.5 text-base text-muted">s</span>
          </div>
        </div>
        <div>
          <div className="text-xs text-muted">Since first</div>
          <div className="font-display text-3xl leading-none font-bold tabular-nums">
            {points.length > 1 ? `${change <= 0 ? "−" : "+"}${s2(Math.abs(change))}` : "–"}
          </div>
          {points.length > 1 ? (
            <div className="text-xs text-muted">{change < 0 ? "faster" : change > 0 ? "slower" : "same"}</div>
          ) : null}
        </div>
      </div>
      <TrendChart points={points} label={TEST_LABEL[test]} />
      <table className="sr-only">
        <caption>{TEST_LABEL[test]} best time per day</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}>
              <th scope="row">{p.date}</th>
              <td>{s2(p.seconds)} seconds</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

async function TestsContent() {
  const { supabase, membership } = await getCurrentMembership();
  if (!membership) redirect("/");
  const { athlete, role } = membership;

  const { data } = await supabase
    .from("speed_tests")
    .select("id, date, test, seconds, method, notes, created_by")
    .eq("athlete_id", athlete.id)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  const rows = ((data ?? []) as TestRow[]).map((r) => ({ ...r, seconds: Number(r.seconds) }));
  const canAdd = role !== "coach";
  const first = athlete.name.split(" ")[0];

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-6">
        <div>
          <p className="eyebrow">{first}&apos;s speed</p>
          <h1 className="page-title">Speed tests</h1>
        </div>

        {canAdd ? (
          <details className="card group" open={rows.length === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
              <span className="section-title">Add a result</span>
              <span className="link text-sm group-open:hidden">Open</span>
            </summary>
            <div className="mt-4">
              <TestForm athleteId={athlete.id} today={todayISO()} />
            </div>
          </details>
        ) : null}

        {rows.length === 0 ? (
          <p className="card text-sm text-muted">No results yet. Times show up here with a trend for each test.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {TESTS.filter((t) => rows.some((r) => r.test === t)).map((t) => (
              <TestCard key={t} test={t} rows={rows.filter((r) => r.test === t)} />
            ))}
          </div>
        )}

        {rows.length > 0 ? (
          <section>
            <h2 className="section-title mb-3">All results</h2>
            <ul className="card divide-y divide-line p-0">
              {rows.slice(0, 40).map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                  <span className="w-24 shrink-0 font-medium">{TEST_LABEL[r.test] ?? r.test}</span>
                  <span className="font-display text-xl font-bold tabular-nums">{s2(r.seconds)}</span>
                  <span className="min-w-0 flex-1 truncate text-muted">
                    {weekdayDate(r.date)}
                    {r.method ? ` · ${METHOD_LABEL[r.method]}` : ""}
                    {r.notes ? ` · ${r.notes}` : ""}
                  </span>
                  {role === "admin" ? (
                    <form action={deleteTest}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="link-danger text-xs">
                        Delete
                      </button>
                    </form>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </>
  );
}

export default function TestsPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <TestsContent />
    </Suspense>
  );
}
