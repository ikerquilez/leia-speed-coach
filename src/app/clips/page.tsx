import { Suspense } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { ANGLE_LABEL, type Clip } from "@/lib/clips";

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
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">{role === "coach" ? "Clips to review" : "Clips"}</h1>
          {role !== "coach" ? (
            <Link href="/clips/new" className="rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900">
              Upload
            </Link>
          ) : null}
        </div>
        {clips.length === 0 ? (
          <p className="text-sm text-neutral-500">
            {role === "coach" ? "Nothing shared for review yet." : "No clips yet."}
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {clips.map((c) => {
              const comments = c.clip_comments?.[0]?.count ?? 0;
              return (
                <li key={c.id}>
                  <Link href={`/clips/${c.id}`} className="flex items-center justify-between gap-3 py-3">
                    <span>
                      <span className="font-medium">{c.drill ?? "Clip"}</span>
                      <span className="text-sm text-neutral-500">
                        {" "}
                        · {c.recorded_on}
                        {c.camera_angle ? ` · ${ANGLE_LABEL[c.camera_angle]}` : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-neutral-500">
                      {role !== "coach" && c.shared_with_coach ? (
                        <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800">Shared with coach</span>
                      ) : null}
                      {comments} comment{comments === 1 ? "" : "s"}
                    </span>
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
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">Loading…</p>}>
      <ClipsContent />
    </Suspense>
  );
}
