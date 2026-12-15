import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { CategoryChip } from "@/components/category-chip";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import type { Category } from "@/lib/clips";
import { CompareView } from "./compare-view";
import { MAX_COMPARE } from "./limits";

export const metadata = { title: "Compare clips" };

const SIGNED_URL_SECONDS = 60 * 60;

type Row = { id: string; title: string; category: Category; recorded_on: string; storage_path: string };

async function CompareContent({ searchParams }: { searchParams: PageProps<"/clips/compare">["searchParams"] }) {
  const { supabase, membership } = await getCurrentMembership();
  if (!membership) redirect("/");
  const { athlete, role } = membership;
  const sp = await searchParams;
  const aId = typeof sp.a === "string" ? sp.a : null;
  const bId = typeof sp.b === "string" ? sp.b : null;
  // Picked from the Clips tab: ?ids=x,y,z (2 to MAX_COMPARE). The older ?a=&b= links still work.
  const ids =
    typeof sp.ids === "string"
      ? [...new Set(sp.ids.split(",").filter(Boolean))].slice(0, MAX_COMPARE)
      : aId && bId
        ? [aId, bId]
        : [];

  // Row-level security limits this to clips the viewer may see (shared ones for the coach).
  const { data } = await supabase
    .from("clips")
    .select("id, title, category, recorded_on, storage_path")
    .eq("athlete_id", athlete.id)
    .eq("media_type", "video")
    .order("recorded_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  const clips = (data ?? []) as Row[];
  const a = clips.find((c) => c.id === aId) ?? null;

  const header = (
    <>
      <Link href={a ? `/clips/${a.id}` : "/clips"} className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
        <ChevronLeft className="size-4" /> {a ? a.title : "Clips"}
      </Link>
      <h1 className="page-title mt-1">Compare clips</h1>
    </>
  );

  const chosen = ids.map((id) => clips.find((c) => c.id === id)).filter((c): c is Row => !!c);

  if (chosen.length >= 2) {
    const signed = await Promise.all(
      chosen.map((c) => supabase.storage.from("clips").createSignedUrl(c.storage_path, SIGNED_URL_SECONDS)),
    );
    const sides = chosen.map((c, i) => ({ title: c.title, date: c.recorded_on, src: signed[i].data?.signedUrl ?? "" }));
    const fromClip = chosen.length === 2 && !sp.ids;
    return (
      <>
        <AppHeader athleteName={athlete.name} role={role} />
        <main className="page space-y-4 md:max-w-6xl">
          <div>
            <Link href={fromClip ? `/clips/${chosen[0].id}` : "/clips"} className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
              <ChevronLeft className="size-4" /> {fromClip ? chosen[0].title : "Clips"}
            </Link>
            <h1 className="page-title mt-1">Compare clips</h1>
            {ids.length > chosen.length ? (
              <p className="mt-1 text-sm text-muted">One of the picked clips isn&apos;t available, so it was left out.</p>
            ) : null}
            {fromClip ? (
              <Link href={`/clips/compare?a=${chosen[0].id}`} className="link text-sm">
                Pick a different clip to compare
              </Link>
            ) : null}
          </div>
          {sides.every((s) => s.src) ? (
            <CompareView sides={sides} />
          ) : (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
              One of the videos couldn&apos;t be loaded.
            </p>
          )}
        </main>
      </>
    );
  }

  // Picking: first clip, then the one to compare it with (same category first).
  const options = a
    ? [...clips.filter((c) => c.id !== a.id)].sort(
        (x, y) => Number(y.category === a.category) - Number(x.category === a.category),
      )
    : clips;

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-4">
        <div>
          {header}
          <p className="mt-1 text-sm text-muted">
            {a ? (
              <>
                Pick a clip to play next to <strong className="text-foreground">{a.title}</strong>. Same kind of clip is listed first.
              </>
            ) : (
              "Pick the first clip."
            )}
          </p>
        </div>
        {options.length === 0 ? (
          <p className="card text-sm text-muted">There are no other videos to compare yet.</p>
        ) : (
          <ul className="card divide-y divide-line p-0">
            {options.map((c) => (
              <li key={c.id}>
                <Link
                  href={a ? `/clips/compare?a=${a.id}&b=${c.id}` : `/clips/compare?a=${c.id}`}
                  className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.title}</span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <CategoryChip category={c.category} /> {c.recorded_on}
                    </span>
                  </span>
                  <ChevronRight className="size-5 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

export default function ComparePage(props: PageProps<"/clips/compare">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <CompareContent searchParams={props.searchParams} />
    </Suspense>
  );
}
