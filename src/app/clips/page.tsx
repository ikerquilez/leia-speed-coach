import { Suspense } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { ANGLE_LABEL, type Clip } from "@/lib/clips";
import { ChatIcon, ChevronRight, ClipsIcon, UploadIcon } from "@/components/icons";

export const metadata = { title: "Clips" };

async function ClipsContent() {
  const { supabase, membership } = await getCurrentMembership();
  if (!membership) return null;
  const { athlete, role } = membership;

  const { data } = await supabase
    .from("clips")
    .select("id, recorded_on, drill, camera_angle, notes, shared_with_coach, clip_comments(count)")
    .eq("athlete_id", athlete.id)
    .order("recorded_on", { ascending: false })
    .order("created_at", { ascending: false });
  const clips = (data ?? []) as unknown as (Clip & { clip_comments: { count: number }[] })[];

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{clips.length} clip{clips.length === 1 ? "" : "s"}</p>
            <h1 className="page-title">{role === "coach" ? "Clips to review" : "Clips"}</h1>
          </div>
          {role !== "coach" ? (
            <Link href="/clips/new" className="btn-primary">
              <UploadIcon className="size-5" /> Upload
            </Link>
          ) : null}
        </div>
        {clips.length === 0 ? (
          <p className="card text-sm text-muted">
            {role === "coach" ? "Nothing shared for review yet." : "No clips yet. Film a rep and upload it here."}
          </p>
        ) : (
          <ul className="card divide-y divide-line p-0">
            {clips.map((c) => {
              const comments = c.clip_comments?.[0]?.count ?? 0;
              return (
                <li key={c.id}>
                  <Link href={`/clips/${c.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                      <ClipsIcon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{c.drill ?? "Clip"}</span>
                      <span className="block text-xs text-muted">
                        {c.recorded_on}
                        {c.camera_angle ? ` · ${ANGLE_LABEL[c.camera_angle]}` : ""}
                      </span>
                      {role !== "coach" && c.shared_with_coach ? (
                        <span className="chip-shared mt-1">Shared with coach</span>
                      ) : null}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 text-xs text-muted" aria-label={`${comments} comments`}>
                      <ChatIcon className="size-4" />
                      {comments}
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}

export default function ClipsPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <ClipsContent />
    </Suspense>
  );
}
