import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ChevronLeft } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import { todayISO, type SessionRow } from "@/lib/tracking";
import { SessionForm } from "./session-form";

export const metadata = { title: "Log a session" };

// /log/session logs a new session; /log/session?id=… edits an existing one.
async function SessionContent({ searchParams }: { searchParams: PageProps<"/log/session">["searchParams"] }) {
  const { supabase, userId, membership } = await getCurrentMembership();
  if (!membership || membership.role === "coach") redirect("/");

  const raw = (await searchParams).id;
  let existing: SessionRow | null = null;
  if (typeof raw === "string" && raw) {
    const { data } = await supabase
      .from("sessions")
      .select("id, date, kind, minutes, rpe, notes, created_by")
      .eq("athlete_id", membership.athlete.id)
      .eq("id", raw)
      .maybeSingle();
    // Same rule as the Edit link on the Log: admins, or whoever logged it.
    if (!data || (membership.role !== "admin" && data.created_by !== userId)) redirect("/log");
    existing = data as SessionRow;
  }

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role={membership.role} />
      <main className="page space-y-4">
        <Link href="/log" className="link inline-flex items-center gap-1 text-sm">
          <ChevronLeft className="size-4" /> Log
        </Link>
        <div>
          <p className="eyebrow">Training log</p>
          <h1 className="page-title">{existing ? "Edit session" : "Log a session"}</h1>
        </div>
        <SessionForm key={existing?.id ?? "new"} athleteId={membership.athlete.id} today={todayISO()} existing={existing} />
      </main>
    </>
  );
}

export default function SessionPage(props: PageProps<"/log/session">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <SessionContent searchParams={props.searchParams} />
    </Suspense>
  );
}
