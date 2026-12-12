import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ChevronLeft } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import { addDays, todayISO, weekdayDate, type CheckinRow } from "@/lib/tracking";
import { CheckinForm } from "../checkin-form";

export const metadata = { title: "Check-in" };

async function CheckinContent({ searchParams }: { searchParams: PageProps<"/log/checkin">["searchParams"] }) {
  const { supabase, membership } = await getCurrentMembership();
  if (!membership || (membership.role !== "admin" && membership.role !== "athlete")) redirect("/log");

  const today = todayISO();
  const raw = (await searchParams).date;
  const asked = typeof raw === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : today;
  const date = asked > today ? today : asked;

  const { data } = await supabase
    .from("checkins")
    .select("id, date, back_pain, soreness, fatigue, sleep_hours, note")
    .eq("athlete_id", membership.athlete.id)
    .eq("date", date)
    .maybeSingle();
  const existing = data ? ({ ...data, sleep_hours: data.sleep_hours === null ? null : Number(data.sleep_hours) } as CheckinRow) : null;

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role={membership.role} />
      <main className="page space-y-4">
        <Link href="/log" className="link inline-flex items-center gap-1 text-sm">
          <ChevronLeft className="size-4" /> Log
        </Link>
        <div>
          <p className="eyebrow">Check-in</p>
          <h1 className="page-title">{date === today ? "Today" : weekdayDate(date)}</h1>
        </div>

        <form className="card flex flex-wrap items-end gap-3">
          <label className="label">
            Day
            <input name="date" type="date" defaultValue={date} max={today} className="field" />
          </label>
          <button type="submit" className="btn-secondary">
            Go
          </button>
          <span className="flex gap-2">
            {[1, 2].map((n) => (
              <Link key={n} href={`/log/checkin?date=${addDays(today, -n)}`} className="btn-secondary btn-sm">
                {n === 1 ? "Yesterday" : "2 days ago"}
              </Link>
            ))}
          </span>
        </form>

        <section className="card">
          <p className="mb-4 text-sm text-muted">
            {existing ? "Already logged for this day. Change anything and save to update it." : "Nothing logged for this day yet."}
          </p>
          <CheckinForm key={date} athleteId={membership.athlete.id} date={date} existing={existing} />
        </section>
      </main>
    </>
  );
}

export default function CheckinPage(props: PageProps<"/log/checkin">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <CheckinContent searchParams={props.searchParams} />
    </Suspense>
  );
}
