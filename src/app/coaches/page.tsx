import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { CoachAvatar } from "@/components/coach-card";
import { ChevronRight } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import { COACHES, COACH_GROUPS } from "@/lib/coaches";

export const metadata = { title: "Coaches" };

async function CoachesContent() {
  const { membership } = await getCurrentMembership();
  if (!membership) redirect("/");
  const first = membership.athlete.name.split(" ")[0];

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role={membership.role} />
      <main className="page space-y-6">
        <div>
          <p className="eyebrow">The team</p>
          <h1 className="page-title">{first}&apos;s coaches and PT</h1>
          <p className="mt-1 text-sm text-muted">
            The people helping {first} get faster and stay healthy. Tap anyone to see their background.
          </p>
        </div>
        {COACH_GROUPS.map((g) => {
          const people = COACHES.filter((c) => c.group === g.id);
          if (!people.length) return null;
          return (
            <section key={g.id} className="space-y-3">
              <div>
                <h2 className="section-title">{g.title}</h2>
                <p className="text-sm text-muted">{g.blurb}</p>
              </div>
              <ul className="grid grid-cols-1 gap-3">
                {people.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/coaches/${c.slug}`} className="card flex items-center gap-4 hover:bg-surface-2">
                      <CoachAvatar coach={c} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="eyebrow block">{c.role}</span>
                        <span className="block font-display text-xl leading-tight font-bold">{c.name}</span>
                        {c.organization ? <span className="block text-sm text-muted">{c.organization}</span> : null}
                        {c.credentials[0] ? (
                          <span className="mt-1 block text-xs font-semibold text-accent-strong">{c.credentials[0]}</span>
                        ) : null}
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-muted" />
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

export default function CoachesPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <CoachesContent />
    </Suspense>
  );
}
