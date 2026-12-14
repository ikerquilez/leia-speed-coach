import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { signedThumbs } from "@/lib/clip-thumbs";
import type { Clip } from "@/lib/clips";
import { ChevronLeft } from "@/components/icons";
import { SortList, type SortItem } from "./sort-list";

export const metadata = { title: "Sort clips" };

async function SortContent({ searchParams }: { searchParams: PageProps<"/clips/sort">["searchParams"] }) {
  const { show } = await searchParams;
  const showAll = show === "all";
  const { supabase, userId, membership } = await getCurrentMembership();
  if (!membership || membership.role === "coach") redirect("/clips");
  const { athlete, role } = membership;

  let query = supabase
    .from("clips")
    .select("id, title, category, recorded_on, shared_with_coach, media_type, needs_review, thumb_path, created_by")
    .eq("athlete_id", athlete.id)
    .order("recorded_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (!showAll) query = query.eq("needs_review", true);
  // Only the admin can edit other people's uploads.
  if (role !== "admin") query = query.eq("created_by", userId);
  const { data } = await query;
  const clips = (data ?? []) as Pick<
    Clip,
    "id" | "title" | "category" | "recorded_on" | "shared_with_coach" | "media_type" | "needs_review" | "thumb_path"
  >[];
  const thumbs = await signedThumbs(supabase, clips);
  const items: SortItem[] = clips.map((c) => ({
    id: c.id,
    title: c.title,
    category: c.category,
    recorded_on: c.recorded_on,
    shared_with_coach: c.shared_with_coach,
    media_type: c.media_type,
    needs_review: c.needs_review,
    thumb: thumbs.get(c.id) ?? null,
  }));

  const tab = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${
      on ? "border-transparent bg-ink text-white dark:bg-white dark:text-ink" : "border-line text-muted hover:bg-surface-2"
    }`;

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-4">
        <div>
          <Link href="/clips" className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
            <ChevronLeft className="size-4" /> All clips
          </Link>
          <h1 className="page-title mt-1">{showAll ? "Edit several" : "To sort"}</h1>
          <p className="text-sm text-muted">Tick items, then set their category, date or sharing together. Tap a name to change it.</p>
        </div>
        <nav aria-label="Which items" className="flex gap-2">
          <Link href="/clips/sort" className={tab(!showAll)} aria-current={!showAll ? "page" : undefined}>
            To sort
          </Link>
          <Link href="/clips/sort?show=all" className={tab(showAll)} aria-current={showAll ? "page" : undefined}>
            {role === "admin" ? "All clips" : "All my uploads"}
          </Link>
        </nav>
        {items.length === 0 ? (
          <p className="card text-sm text-muted">
            {showAll ? "Nothing here yet." : "Nothing waiting to be sorted."}{" "}
            <Link href="/clips/new" className="link">
              Upload videos and photos
            </Link>
          </p>
        ) : (
          // Remount when the set of items changes so the list starts from fresh data.
          <SortList key={showAll ? "all" : "sort"} initial={items} canShare={role === "admin"} />
        )}
      </main>
    </>
  );
}

export default function SortPage(props: PageProps<"/clips/sort">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <SortContent searchParams={props.searchParams} />
    </Suspense>
  );
}
