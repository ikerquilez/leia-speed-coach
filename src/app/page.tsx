import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";

const TEST_LABEL: Record<string, string> = {
  "10m": "10 m",
  "20m": "20 m",
  flying10m: "Flying 10 m",
  "40yd": "40 yd",
};

async function HomeContent() {
  const { supabase, membership } = await getCurrentMembership();

  if (!membership) {
    return (
      <main className="mx-auto max-w-sm flex-1 p-6">
        <h1 className="text-xl font-semibold">You&apos;re signed in</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Your account isn&apos;t linked to an athlete yet. Ask Iker to invite this email address.
        </p>
        <form action="/auth/signout" method="post" className="mt-4">
          <button type="submit" className="text-sm underline">
            Sign out
          </button>
        </form>
      </main>
    );
  }

  const { athlete, role } = membership;
  const [{ data: tests }, { data: restriction }, { data: recentClips }] = await Promise.all([
    supabase
      .from("speed_tests")
      .select("test, seconds, date")
      .eq("athlete_id", athlete.id)
      .order("date", { ascending: false })
      .limit(20),
    supabase.rpc("coach_restriction", { p_athlete: athlete.id }),
    supabase
      .from("clips")
      .select("id, drill, recorded_on")
      .eq("athlete_id", athlete.id)
      .order("recorded_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  // Latest result per test
  const latest = new Map<string, { seconds: number; date: string }>();
  for (const t of tests ?? []) if (!latest.has(t.test)) latest.set(t.test, t);

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 p-4">
        {restriction ? (
          <section className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <strong>Current restriction:</strong> {restriction as string}
          </section>
        ) : null}

        <section>
          <h2 className="mb-3 text-lg font-semibold">Latest speed tests</h2>
          {latest.size === 0 ? (
            <p className="text-sm text-neutral-500">No tests logged yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[...latest].map(([test, t]) => (
                <div key={test} className="rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
                  <div className="text-xs text-neutral-500">{TEST_LABEL[test] ?? test}</div>
                  <div className="text-2xl font-semibold tabular-nums">{Number(t.seconds).toFixed(2)} s</div>
                  <div className="text-xs text-neutral-500">{t.date}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">
            {role === "coach" ? "Clips to review" : "Clips"}
          </h2>
          {recentClips && recentClips.length > 0 ? (
            <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {recentClips.map((c) => (
                <li key={c.id}>
                  <Link href={`/clips/${c.id}`} className="block py-2">
                    {c.drill ?? "Clip"} <span className="text-sm text-neutral-500">· {c.recorded_on}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-neutral-500">
              {role === "coach" ? "Nothing shared for review yet." : "No clips yet."}
            </p>
          )}
          <Link href="/clips" className="mt-2 inline-block text-sm underline">
            {role === "coach" ? "All clips to review" : "All clips"}
          </Link>
        </section>
      </main>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">Loading…</p>}>
      <HomeContent />
    </Suspense>
  );
}
