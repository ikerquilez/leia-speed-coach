import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { CoachProfile } from "@/components/coach-card";
import { ChevronLeft } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import { COACHES } from "@/lib/coaches";

export async function generateMetadata({ params }: PageProps<"/coaches/[slug]">) {
  const { slug } = await params;
  return { title: COACHES.find((c) => c.slug === slug)?.name ?? "Coach" };
}

async function CoachContent({ params }: { params: PageProps<"/coaches/[slug]">["params"] }) {
  const { slug } = await params;
  const coach = COACHES.find((c) => c.slug === slug);
  if (!coach) notFound();
  const { membership } = await getCurrentMembership();
  if (!membership) redirect("/");

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role={membership.role} />
      <main className="page space-y-4">
        <Link href="/coaches" className="-ml-1 inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground">
          <ChevronLeft className="size-4" /> Coaches and PT
        </Link>
        <CoachProfile coach={coach} />
      </main>
    </>
  );
}

export default function CoachPage(props: PageProps<"/coaches/[slug]">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <CoachContent params={props.params} />
    </Suspense>
  );
}
