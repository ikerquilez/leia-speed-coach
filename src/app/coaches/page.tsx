import { Suspense } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { COACHES, initials, type Coach } from "@/lib/coaches";

export const metadata = { title: "Coaches" };

function Avatar({ coach }: { coach: Coach }) {
  if (coach.photo) {
    return (
      <Image
        src={coach.photo}
        alt={coach.name}
        width={96}
        height={96}
        className="size-20 shrink-0 rounded-2xl object-cover sm:size-24"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className="grid size-20 shrink-0 place-items-center rounded-2xl bg-ink font-display text-3xl font-bold text-accent sm:size-24"
    >
      {coach.monogram ?? initials(coach.name)}
    </div>
  );
}

function CoachCard({ coach }: { coach: Coach }) {
  return (
    <article className="card overflow-hidden p-0">
      {coach.actionPhoto ? (
        <Image
          src={coach.actionPhoto}
          alt={`${coach.name} racing`}
          width={437}
          height={395}
          sizes="(min-width: 768px) 720px, 100vw"
          className="aspect-[16/9] w-full object-cover object-[50%_25%]"
        />
      ) : null}
      <div className="flex items-center gap-4 p-4 sm:p-5">
        <Avatar coach={coach} />
        <div className="min-w-0">
          <p className="eyebrow">{coach.role}</p>
          <h2 className="font-display text-2xl leading-tight font-bold">{coach.name}</h2>
          {coach.organization ? <p className="text-sm text-muted">{coach.organization}</p> : null}
        </div>
      </div>

      <div className="space-y-4 border-t border-line px-4 py-4 sm:px-5">
        {coach.credentials.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {coach.credentials.map((c) => (
              <li key={c} className="rounded-xl bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-strong">
                {c}
              </li>
            ))}
          </ul>
        ) : null}
        {coach.bio ? (
          <p className="text-sm leading-relaxed whitespace-pre-line">{coach.bio}</p>
        ) : (
          <p className="text-sm text-muted italic">Bio coming soon.</p>
        )}

        <div>
          <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">Focus with Leia</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {coach.focus.map((f) => (
              <li key={f} className="chip bg-surface-2 text-foreground">
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl bg-surface-2 p-3 text-sm">
          <span className="font-semibold">In this app: </span>
          {coach.inApp}
        </div>

        {coach.links?.length ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {coach.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="link">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}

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
          <h1 className="page-title">{first}&apos;s coaches</h1>
          <p className="mt-1 text-sm text-muted">
            The people helping {first} get faster and stay healthy, and what each of them brings.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4">
          {COACHES.map((c) => (
            <CoachCard key={c.slug} coach={c} />
          ))}
        </div>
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
