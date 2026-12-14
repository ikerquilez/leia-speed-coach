import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { AthleteHero } from "@/components/athlete-hero";
import { ageLabel, athletePhotoUrl } from "@/lib/athlete-photo";
import { COACHES, COACH_GROUPS, initials } from "@/lib/coaches";
import { ChevronRight, ClipsIcon, LogIcon, UploadIcon } from "@/components/icons";
import { TEST_LABEL, todayISO } from "@/lib/tracking";


async function HomeContent() {
  const { supabase, membership } = await getCurrentMembership();

  if (!membership) {
    return (
      <main className="mx-auto max-w-sm flex-1 p-6">
        <h1 className="page-title">You&apos;re signed in</h1>
        <p className="mt-2 text-sm text-muted">
          Your account isn&apos;t linked to an athlete yet. Ask Iker to invite this email address.
        </p>
        <form action="/auth/signout" method="post" className="mt-4">
          <button type="submit" className="btn-secondary">
            Sign out
          </button>
        </form>
      </main>
    );
  }

  const { athlete, role } = membership;
  const [{ data: tests }, { data: restriction }, { data: recentClips }, { data: details }] = await Promise.all([
    supabase
      .from("speed_tests")
      .select("test, seconds, date")
      .eq("athlete_id", athlete.id)
      .order("date", { ascending: false })
      .limit(20),
    supabase.rpc("coach_restriction", { p_athlete: athlete.id }),
    supabase
      .from("clips")
      .select("id, title, recorded_on")
      .eq("athlete_id", athlete.id)
      .order("recorded_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("athletes").select("photo_path, birth_year").eq("id", athlete.id).maybeSingle(),
  ]);
  const photoUrl = await athletePhotoUrl(supabase, details?.photo_path);
  const today = todayISO();
  const { data: todaysCheckin } =
    role === "coach"
      ? { data: null }
      : await supabase
          .from("checkins")
          .select("back_pain")
          .eq("athlete_id", athlete.id)
          .eq("date", today)
          .maybeSingle();

  // Latest result per test
  const latest = new Map<string, { seconds: number; date: string }>();
  for (const t of tests ?? []) if (!latest.has(t.test)) latest.set(t.test, t);

  const first = athlete.name.split(" ")[0];

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-8">
        <AthleteHero
          name={athlete.name}
          photoUrl={photoUrl}
          sport={athlete.sport}
          position={athlete.primary_event}
          age={ageLabel(details?.birth_year)}
          eyebrow={role === "coach" ? `Reviewing ${first}` : `${first}'s progress`}
          compact
        />

        {restriction ? (
          <section className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
            <span aria-hidden="true" className="text-lg leading-none">⚠︎</span>
            <p>
              <strong className="block">Current restriction</strong>
              {restriction as string}
            </p>
          </section>
        ) : null}

        {role !== "coach" ? (
          <Link href="/log" className="card flex items-center gap-3 hover:bg-surface-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <LogIcon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">
                {todaysCheckin ? "Today's check-in done" : "Today's check-in"}
              </span>
              <span className="block text-xs text-muted">
                {todaysCheckin
                  ? `Back pain ${todaysCheckin.back_pain} · log a session or see the weekly load`
                  : role === "pt"
                    ? "Not logged yet today"
                    : "Back pain, soreness, sleep · 20 seconds"}
              </span>
            </span>
            <ChevronRight className="size-5 text-muted" />
          </Link>
        ) : null}

        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="section-title">Latest speed tests</h2>
            <Link href="/tests" className="link text-sm">
              {role === "coach" ? "Trends" : "Trends & add"}
            </Link>
          </div>
          {latest.size === 0 ? (
            <p className="card text-sm text-muted">No tests logged yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[...latest].map(([test, t]) => (
                <div key={test} className="card relative overflow-hidden">
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-accent" />
                  <div className="text-xs font-semibold tracking-wide text-muted uppercase">{TEST_LABEL[test as keyof typeof TEST_LABEL] ?? test}</div>
                  <div className="mt-1 font-display text-4xl leading-none font-bold tabular-nums">
                    {Number(t.seconds).toFixed(2)}
                    <span className="ml-0.5 text-lg text-muted">s</span>
                  </div>
                  <div className="mt-1 text-xs text-muted">{t.date}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <h2 className="section-title">{role === "coach" ? "Clips to review" : "Recent clips"}</h2>
            <Link href="/clips" className="link text-sm">
              See all
            </Link>
          </div>
          {recentClips && recentClips.length > 0 ? (
            <ul className="card divide-y divide-line p-0">
              {recentClips.map((c) => (
                <li key={c.id}>
                  <Link href={`/clips/${c.id}`} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                      <ClipsIcon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{c.title}</span>
                      <span className="block text-xs text-muted">{c.recorded_on}</span>
                    </span>
                    <ChevronRight className="size-5 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="card text-sm text-muted">
              {role === "coach" ? "Nothing shared for review yet." : "No clips yet."}
            </p>
          )}
          {role !== "coach" ? (
            <Link href="/clips/new" className="btn-primary mt-3 w-full sm:w-auto">
              <UploadIcon className="size-5" /> Upload a clip
            </Link>
          ) : null}
        </section>

        {COACH_GROUPS.map((g) => {
          const people = COACHES.filter((c) => c.group === g.id);
          if (!people.length) return null;
          return (
            <section key={g.id}>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 className="section-title">{g.title}</h2>
                  <p className="text-xs text-muted">{g.blurb}</p>
                </div>
                <Link href="/coaches" className="link shrink-0 text-sm">
                  See all
                </Link>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {people.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/coaches/${c.slug}`} className="card flex items-center gap-3 hover:bg-surface-2">
                      {c.photo ? (
                        <Image src={c.photo} alt="" width={44} height={44} className="size-11 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink font-display text-lg font-bold text-accent">
                          {c.monogram ?? initials(c.name)}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block leading-snug font-medium">{c.name}</span>
                        <span className="block text-xs text-muted">{c.organization ?? c.role}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <HomeContent />
    </Suspense>
  );
}
