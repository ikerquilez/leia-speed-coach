import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { UploadForm } from "./upload-form";

export const metadata = { title: "Upload clip" };

async function NewClipContent() {
  const { membership } = await getCurrentMembership();
  if (!membership || membership.role === "coach") redirect("/");

  return (
    <>
      <AppHeader athleteName={membership.athlete.name} role={membership.role} />
      <main className="page space-y-4">
        <div>
          <p className="eyebrow">New clip</p>
          <h1 className="page-title">Upload a clip</h1>
        </div>
        <p className="text-sm text-muted">
          Film 1080p at 60 or 120 fps from the same spot each time. Large files resume if the connection drops.
        </p>
        <UploadForm athleteId={membership.athlete.id} canShare={membership.role === "admin"} />
      </main>
    </>
  );
}

export default function NewClipPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <NewClipContent />
    </Suspense>
  );
}
