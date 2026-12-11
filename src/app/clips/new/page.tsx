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
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
        <h1 className="text-lg font-semibold">Upload a clip</h1>
        <p className="text-sm text-neutral-500">
          Film 1080p at 60 or 120 fps from the same spot each time. Large files resume if the connection drops.
        </p>
        <UploadForm athleteId={membership.athlete.id} canShare={membership.role === "admin"} />
      </main>
    </>
  );
}

export default function NewClipPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">Loading…</p>}>
      <NewClipContent />
    </Suspense>
  );
}
