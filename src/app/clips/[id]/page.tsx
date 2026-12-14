import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { ANGLE_LABEL, type Clip } from "@/lib/clips";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { ChevronLeft } from "@/components/icons";
import { deleteClip, setShared } from "../actions";
import { ClipReview, type ReviewComment } from "./clip-review";
import { EditDetails } from "./edit-details";
import { CategoryChip } from "@/components/category-chip";

export const metadata = { title: "Clip" };

const SIGNED_URL_SECONDS = 60 * 60;

async function ClipContent({ params }: { params: PageProps<"/clips/[id]">["params"] }) {
  const { id } = await params;
  const { supabase, userId, membership } = await getCurrentMembership();
  if (!membership) notFound();
  const { athlete, role } = membership;

  const { data: clip } = await supabase
    .from("clips")
    .select("id, athlete_id, storage_path, title, category, created_by, recorded_on, drill, camera_angle, notes, shared_with_coach, created_at, media_type, needs_review, thumb_path")
    .eq("id", id)
    .maybeSingle<Clip>();
  if (!clip) notFound();

  const [{ data: signed }, { data: rawComments }, { data: team }] = await Promise.all([
    supabase.storage.from("clips").createSignedUrl(clip.storage_path, SIGNED_URL_SECONDS),
    supabase
      .from("clip_comments")
      .select("id, author_id, at_seconds, body, created_at")
      .eq("clip_id", clip.id)
      .order("created_at"),
    supabase.rpc("team_directory", { p_athlete: athlete.id }),
  ]);

  const names = new Map<string, string>(
    ((team ?? []) as { user_id: string; display_name: string | null; role: Role }[]).map((m) => [
      m.user_id,
      m.display_name ?? ROLE_LABEL[m.role],
    ]),
  );
  const comments: ReviewComment[] = (rawComments ?? []).map((c) => ({
    id: c.id,
    at_seconds: c.at_seconds === null ? null : Number(c.at_seconds),
    body: c.body,
    author: names.get(c.author_id) ?? "Former team member",
    mine: c.author_id === userId,
  }));

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-4">
        <div>
          <Link href="/clips" className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
            <ChevronLeft className="size-4" /> {role === "coach" ? "Clips to review" : "All clips"}
          </Link>
          <h1 className="page-title mt-1">{clip.title}</h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <CategoryChip category={clip.category} />
            {clip.recorded_on}
            {clip.camera_angle ? ` · ${ANGLE_LABEL[clip.camera_angle]}` : ""}
          </p>
          {clip.notes ? <p className="mt-2 text-sm">{clip.notes}</p> : null}
        </div>

        {signed?.signedUrl ? (
          <ClipReview
            clipId={clip.id}
            src={signed.signedUrl}
            photo={clip.media_type === "photo"}
            alt={clip.title}
            comments={comments}
            allowDownload={role !== "coach"}
            canModerate={role === "admin"}
          />
        ) : (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">The file couldn&apos;t be loaded.</p>
        )}

        {clip.media_type !== "photo" ? (
          <Link href={`/clips/compare?a=${clip.id}`} className="btn-secondary w-full sm:w-auto">
            Compare side by side with another clip
          </Link>
        ) : null}

        {role === "admin" || (clip.created_by === userId && role !== "coach") ? <EditDetails clip={clip} /> : null}

        {role === "admin" ? (
          <section className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <form action={setShared}>
              <input type="hidden" name="clip_id" value={clip.id} />
              <input type="hidden" name="shared" value={String(!clip.shared_with_coach)} />
              <button className="btn-secondary">
                {clip.shared_with_coach ? "Stop sharing with coach" : "Share with coach"}
              </button>
            </form>
            <form action={deleteClip}>
              <input type="hidden" name="clip_id" value={clip.id} />
              <button className="link-danger min-h-11 text-sm">{clip.media_type === "photo" ? "Delete photo" : "Delete clip"}</button>
            </form>
          </section>
        ) : null}
      </main>
    </>
  );
}

export default function ClipPage(props: PageProps<"/clips/[id]">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <ClipContent params={props.params} />
    </Suspense>
  );
}
