import { Suspense } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { CATEGORIES, CATEGORY_LABEL, isCategory, type Clip } from "@/lib/clips";
import { ChevronRight, UploadIcon } from "@/components/icons";
import { signedThumbs } from "@/lib/clip-thumbs";
import { ClipList } from "./clip-list";

export const metadata = { title: "Clips" };

async function ClipsContent({ searchParams }: { searchParams: PageProps<"/clips">["searchParams"] }) {
  const { category: rawCategory } = await searchParams;
  const active = isCategory(rawCategory) ? rawCategory : null;
  const { supabase, membership } = await getCurrentMembership();
  if (!membership) return null;
  const { athlete, role } = membership;

  const { data } = await supabase
    .from("clips")
    .select("id, title, category, recorded_on, camera_angle, notes, shared_with_coach, media_type, needs_review, thumb_path, clip_comments(count)")
    .eq("athlete_id", athlete.id)
    .order("recorded_on", { ascending: false })
    .order("created_at", { ascending: false });
  const all = (data ?? []) as unknown as (Clip & { clip_comments: { count: number }[] })[];
  const counts = new Map<string, number>();
  for (const c of all) counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
  const clips = active ? all.filter((c) => c.category === active) : all;
  const thumbs = await signedThumbs(supabase, clips);
  const toSort = role === "coach" ? 0 : all.filter((c) => c.needs_review).length;
  const filterChip = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
      on ? "border-transparent bg-ink text-white dark:bg-white dark:text-ink" : "border-line text-muted hover:bg-surface-2"
    }`;

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{all.length} clip{all.length === 1 ? "" : "s"}</p>
            <h1 className="page-title">{role === "coach" ? "Clips to review" : "Clips"}</h1>
          </div>
          {role !== "coach" ? (
            <Link href="/clips/new" className="btn-primary">
              <UploadIcon className="size-5" /> Upload
            </Link>
          ) : null}
        </div>
        {toSort > 0 ? (
          <Link href="/clips/sort" className="card flex items-center justify-between gap-3 border-amber-300 bg-amber-50 text-sm font-medium text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
            <span>
              {toSort} new item{toSort === 1 ? "" : "s"} to name and tag
            </span>
            <ChevronRight className="size-5 shrink-0" />
          </Link>
        ) : null}
        {all.length > 0 ? (
          <nav aria-label="Filter by category" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Link href="/clips" className={filterChip(!active)} aria-current={!active ? "page" : undefined}>
              All · {all.length}
            </Link>
            {CATEGORIES.filter((c) => counts.has(c)).map((c) => (
              <Link
                key={c}
                href={`/clips?category=${c}`}
                className={filterChip(active === c)}
                aria-current={active === c ? "page" : undefined}
              >
                {CATEGORY_LABEL[c]} · {counts.get(c)}
              </Link>
            ))}
            {role !== "coach" ? (
              <Link href="/clips/sort?show=all" className={filterChip(false)}>
                Edit several
              </Link>
            ) : null}
          </nav>
        ) : null}
        {clips.length === 0 ? (
          <p className="card text-sm text-muted">
            {role === "coach" ? "Nothing shared for review yet." : "No clips yet. Film a rep or take a photo and upload it here."}
          </p>
        ) : (
          <ClipList
            isCoach={role === "coach"}
            clips={clips.map((c) => ({
              id: c.id,
              title: c.title,
              category: c.category,
              recorded_on: c.recorded_on,
              camera_angle: c.camera_angle,
              shared_with_coach: c.shared_with_coach,
              media_type: c.media_type,
              needs_review: c.needs_review,
              comments: c.clip_comments?.[0]?.count ?? 0,
              thumb: thumbs.get(c.id) ?? null,
            }))}
          />
        )}
      </main>
    </>
  );
}

export default function ClipsPage(props: PageProps<"/clips">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <ClipsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
