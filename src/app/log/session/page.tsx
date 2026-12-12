import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { ChevronLeft } from "@/components/icons";
import { getCurrentMembership } from "@/lib/team";
import { todayISO } from "@/lib/tracking";
import { SessionForm } from "./session-form";

export const metadata = { title: "Log a session" };

async function NewSessionContent() {
  const { membership } = await getCurrentMembership();
  if (!membership || membership.role === "coach") redirect("/");

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role={membership.role} />
      <main className="page space-y-4">
        <Link href="/log" className="link inline-flex items-center gap-1 text-sm">
          <ChevronLeft className="size-4" /> Log
        </Link>
        <div>
          <p className="eyebrow">Training log</p>
          <h1 className="page-title">Log a session</h1>
        </div>
        <SessionForm athleteId={membership.athlete.id} today={todayISO()} />
      </main>
    </>
  );
}

export default function NewSessionPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <NewSessionContent />
    </Suspense>
  );
}
