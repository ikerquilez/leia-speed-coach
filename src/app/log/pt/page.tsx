import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ChevronLeft } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import { todayISO, weekdayDate, type PtNoteRow } from "@/lib/tracking";
import { PtNoteForm } from "./pt-note-form";
import { deletePtNote, explainNote } from "./actions";
import { AiSummary, type SummaryStatus } from "@/components/ai-summary";

export const metadata = { title: "PT notes" };
// Plain-language explanations run as a server action from this page.
export const maxDuration = 300;

async function PtContent() {
  const { supabase, userId, membership } = await getCurrentMembership();
  if (!membership || (membership.role !== "admin" && membership.role !== "pt")) redirect("/log");
  const { athlete, role } = membership;

  const { data } = await supabase
    .from("pt_notes")
    .select("id, date, note, restrictions, share_restrictions_with_coach, created_by, plain_summary, plain_status, plain_error")
    .eq("athlete_id", athlete.id)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  const notes = (data ?? []) as (PtNoteRow & {
    plain_summary: string | null;
    plain_status: SummaryStatus;
    plain_error: string | null;
  })[];
  const latest = notes[0] ?? null;
  const current = latest?.restrictions?.trim() || null;
  const shared = !!(current && latest?.share_restrictions_with_coach);

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-6">
        <Link href="/log" className="link inline-flex items-center gap-1 text-sm">
          <ChevronLeft className="size-4" /> Log
        </Link>
        <div>
          <p className="eyebrow">Physical therapy</p>
          <h1 className="page-title">PT notes</h1>
        </div>

        <section
          className={`card ${current ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100" : ""}`}
        >
          <h2 className="section-title">Current restriction</h2>
          {current ? (
            <>
              <p className="mt-1 font-medium">
                <span aria-hidden="true">⚠︎ </span>
                {current}
              </p>
              <p className="mt-1 text-xs opacity-80">
                {shared ? "Coach Alvin sees this line." : "Not shown to the coach."} Set {weekdayDate(latest!.date)}.
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted">None. She&apos;s cleared for normal training.</p>
          )}
        </section>

        <details className="card group" open={notes.length === 0}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
            <span className="section-title">Add a note</span>
            <span className="link text-sm group-open:hidden">Open</span>
          </summary>
          <div className="mt-4">
            <PtNoteForm
              athleteId={athlete.id}
              today={todayISO()}
              currentRestriction={current}
              currentShared={shared}
              coachName="Coach Alvin"
            />
          </div>
        </details>

        <section>
          <h2 className="section-title mb-3">History</h2>
          {notes.length === 0 ? (
            <p className="card text-sm text-muted">No PT notes yet.</p>
          ) : (
            <ul className="space-y-3">
              {notes.map((n) => (
                <li key={n.id} className="card">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold tracking-wide text-muted uppercase">{weekdayDate(n.date)}</span>
                    {role === "admin" ? (
                      <form action={deletePtNote}>
                        <input type="hidden" name="id" value={n.id} />
                        <button type="submit" className="link-danger text-xs">
                          Delete
                        </button>
                      </form>
                    ) : null}
                  </div>
                  {n.note ? <p className="mt-2 text-sm whitespace-pre-line">{n.note}</p> : null}
                  {n.note?.trim() ? (
                    <AiSummary
                      run={explainNote}
                      id={n.id}
                      label="In plain words"
                      source="the PT's note"
                      summary={n.plain_summary}
                      status={n.plain_status}
                      error={n.plain_error}
                      canEdit={role === "admin" || n.created_by === userId}
                    />
                  ) : null}
                  <p className="mt-2 text-xs text-muted">
                    Restriction: {n.restrictions?.trim() ? n.restrictions : "none"}
                    {n.restrictions?.trim() && n.share_restrictions_with_coach ? " · shared with coach" : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

export default function PtNotesPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <PtContent />
    </Suspense>
  );
}
