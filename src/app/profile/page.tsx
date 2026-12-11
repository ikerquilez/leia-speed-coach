import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { SOURCE_LABEL, STATUSES, STATUS_CLASS, STATUS_LABEL, fileSize, type Source, type Status } from "@/lib/profile";
import { AddFilesButton, FindingForm } from "./finding-form";
import {
  deleteAttachment,
  deleteFinding,
  setAttachmentShared,
  setFindingShared,
  setFindingStatus,
  updateBio,
} from "./actions";

export const metadata = { title: "Profile" };

type Finding = {
  id: string;
  date: string;
  title: string;
  source: Source;
  status: Status;
  body: string | null;
  shared_with_coach: boolean;
};
type Attachment = {
  id: string;
  finding_id: string | null;
  storage_path: string;
  file_name: string;
  size_bytes: number | null;
  shared_with_coach: boolean;
  url?: string;
};

const field = "mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900";

function FileList({ items, canEdit }: { items: Attachment[]; canEdit: boolean }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {items.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-x-3">
          <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline dark:text-blue-400">
            {f.file_name}
          </a>
          <span className="text-xs text-neutral-500">{fileSize(f.size_bytes)}</span>
          {canEdit && f.finding_id === null ? (
            <form action={setAttachmentShared}>
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="shared" value={String(!f.shared_with_coach)} />
              <button className="text-xs underline">{f.shared_with_coach ? "Shared with coach · stop" : "Share with coach"}</button>
            </form>
          ) : null}
          {canEdit ? (
            <form action={deleteAttachment}>
              <input type="hidden" name="id" value={f.id} />
              <button className="text-xs text-red-600 underline">Delete</button>
            </form>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

async function ProfileContent() {
  const { supabase, membership } = await getCurrentMembership();
  if (!membership) return null;
  const { role } = membership;
  const canEdit = role === "admin" || role === "pt";
  const isCoach = role === "coach";

  const [{ data: athlete }, { data: findingRows }, { data: fileRows }] = await Promise.all([
    supabase
      .from("athletes")
      .select("id, name, sport, primary_event, goals, bio, birth_year")
      .eq("id", membership.athlete.id)
      .single(),
    supabase.from("findings").select("id, date, title, source, status, body, shared_with_coach").eq("athlete_id", membership.athlete.id).order("date", { ascending: false }),
    supabase.from("attachments").select("id, finding_id, storage_path, file_name, size_bytes, shared_with_coach").eq("athlete_id", membership.athlete.id).order("created_at"),
  ]);
  if (!athlete) return null;

  const files = (fileRows ?? []) as Attachment[];
  if (files.length) {
    const { data: signed } = await supabase.storage
      .from("documents")
      .createSignedUrls(files.map((f) => f.storage_path), 60 * 60);
    const byPath = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
    files.forEach((f) => (f.url = byPath.get(f.storage_path) ?? undefined));
  }
  const findings = (findingRows ?? []) as Finding[];
  const filesFor = (findingId: string | null) => files.filter((f) => f.finding_id === findingId);

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-10 p-4">
        <section className="space-y-3">
          <h1 className="text-lg font-semibold">About {athlete.name.split(" ")[0]}</h1>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div><dt className="text-neutral-500">Sport</dt><dd>{athlete.sport ?? "—"}</dd></div>
            <div><dt className="text-neutral-500">Event / position</dt><dd>{athlete.primary_event ?? "—"}</dd></div>
            <div><dt className="text-neutral-500">Born</dt><dd>{athlete.birth_year ?? "—"}</dd></div>
            <div className="col-span-2 sm:col-span-4"><dt className="text-neutral-500">Goals</dt><dd className="whitespace-pre-wrap">{athlete.goals ?? "—"}</dd></div>
            <div className="col-span-2 sm:col-span-4"><dt className="text-neutral-500">Background</dt><dd className="whitespace-pre-wrap">{athlete.bio ?? "—"}</dd></div>
          </dl>
          {role === "admin" ? (
            <details className="rounded-md border border-neutral-200 p-3 text-sm dark:border-neutral-800">
              <summary className="cursor-pointer">Edit profile</summary>
              <form action={updateBio} className="mt-3 space-y-3">
                <input type="hidden" name="athlete_id" value={athlete.id} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <label>Sport<input name="sport" defaultValue={athlete.sport ?? ""} className={field} /></label>
                  <label>Event / position<input name="primary_event" defaultValue={athlete.primary_event ?? ""} className={field} /></label>
                  <label>Birth year<input name="birth_year" type="number" min={1990} max={2030} defaultValue={athlete.birth_year ?? ""} className={field} /></label>
                </div>
                <label className="block">Goals<textarea name="goals" rows={2} defaultValue={athlete.goals ?? ""} className={field} /></label>
                <label className="block">
                  Background (the whole team, including the coach, sees this; put medical detail in a finding instead)
                  <textarea name="bio" rows={4} defaultValue={athlete.bio ?? ""} className={field} />
                </label>
                <button className="rounded-md bg-neutral-900 px-4 py-2 font-medium text-white dark:bg-white dark:text-neutral-900">Save</button>
              </form>
            </details>
          ) : null}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{isCoach ? "Findings shared with you" : "Initial issues and findings"}</h2>
          </div>
          {!isCoach ? (
            <p className="text-sm text-neutral-500">Private to family and the PT unless shared with the coach.</p>
          ) : null}
          {canEdit ? <FindingForm athleteId={athlete.id} /> : null}
          {findings.length === 0 ? <p className="text-sm text-neutral-500">Nothing recorded yet.</p> : null}
          <ul className="space-y-4">
            {findings.map((f) => (
              <li key={f.id} className="rounded-md border border-neutral-200 p-4 dark:border-neutral-800">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded px-2 py-0.5 ${STATUS_CLASS[f.status]}`}>{STATUS_LABEL[f.status]}</span>
                  <span className="text-neutral-500">{f.date} · {SOURCE_LABEL[f.source]}</span>
                  {!isCoach && f.shared_with_coach ? (
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800">Shared with coach</span>
                  ) : null}
                </div>
                <h3 className="mt-1 font-medium">{f.title}</h3>
                {f.body ? <p className="mt-1 whitespace-pre-wrap text-sm">{f.body}</p> : null}
                <FileList items={filesFor(f.id)} canEdit={canEdit} />
                {canEdit ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-neutral-100 pt-3 text-sm dark:border-neutral-900">
                    <AddFilesButton athleteId={athlete.id} findingId={f.id} shared={f.shared_with_coach} />
                    {STATUSES.filter((s) => s !== f.status).map((s) => (
                      <form key={s} action={setFindingStatus}>
                        <input type="hidden" name="id" value={f.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className="underline">Mark {STATUS_LABEL[s].toLowerCase()}</button>
                      </form>
                    ))}
                    <form action={setFindingShared}>
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="shared" value={String(!f.shared_with_coach)} />
                      <button className="underline">{f.shared_with_coach ? "Stop sharing" : "Share with coach"}</button>
                    </form>
                    <form action={deleteFinding}>
                      <input type="hidden" name="id" value={f.id} />
                      <button className="text-red-600 underline">Delete</button>
                    </form>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        {(filesFor(null).length > 0 || canEdit) ? (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Other files</h2>
              {canEdit ? <AddFilesButton athleteId={athlete.id} findingId={null} shared={false} /> : null}
            </div>
            {filesFor(null).length === 0 ? <p className="text-sm text-neutral-500">No other files.</p> : null}
            <FileList items={filesFor(null)} canEdit={canEdit} />
          </section>
        ) : null}
      </main>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-neutral-500">Loading…</p>}>
      <ProfileContent />
    </Suspense>
  );
}
