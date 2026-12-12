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

const field = "field";

function FileList({ items, canEdit }: { items: Attachment[]; canEdit: boolean }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {items.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-x-3">
          <a href={f.url} target="_blank" rel="noopener noreferrer" className="link">
            {f.file_name}
          </a>
          <span className="text-xs text-muted">{fileSize(f.size_bytes)}</span>
          {canEdit && f.finding_id === null ? (
            <form action={setAttachmentShared}>
              <input type="hidden" name="id" value={f.id} />
              <input type="hidden" name="shared" value={String(!f.shared_with_coach)} />
              <button className="link text-xs">{f.shared_with_coach ? "Shared with coach · stop" : "Share with coach"}</button>
            </form>
          ) : null}
          {canEdit ? (
            <form action={deleteAttachment}>
              <input type="hidden" name="id" value={f.id} />
              <button className="text-xs link-danger">Delete</button>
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
      <main className="page space-y-10">
        <section className="space-y-3">
          <div>
            <p className="eyebrow">Profile</p>
            <h1 className="page-title">About {athlete.name.split(" ")[0]}</h1>
          </div>
          <dl className="card grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div><dt className="text-xs font-semibold tracking-wide text-muted uppercase">Sport</dt><dd>{athlete.sport ?? "—"}</dd></div>
            <div><dt className="text-xs font-semibold tracking-wide text-muted uppercase">Event / position</dt><dd>{athlete.primary_event ?? "—"}</dd></div>
            <div><dt className="text-xs font-semibold tracking-wide text-muted uppercase">Born</dt><dd>{athlete.birth_year ?? "—"}</dd></div>
            <div className="col-span-2 sm:col-span-4"><dt className="text-xs font-semibold tracking-wide text-muted uppercase">Goals</dt><dd className="whitespace-pre-wrap">{athlete.goals ?? "—"}</dd></div>
            <div className="col-span-2 sm:col-span-4"><dt className="text-xs font-semibold tracking-wide text-muted uppercase">Background</dt><dd className="whitespace-pre-wrap">{athlete.bio ?? "—"}</dd></div>
          </dl>
          {role === "admin" ? (
            <details className="card text-sm">
              <summary className="min-h-8 cursor-pointer font-semibold">Edit profile</summary>
              <form action={updateBio} className="mt-3 space-y-3">
                <input type="hidden" name="athlete_id" value={athlete.id} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="label">Sport<input name="sport" defaultValue={athlete.sport ?? ""} className={field} /></label>
                  <label className="label">Event / position<input name="primary_event" defaultValue={athlete.primary_event ?? ""} className={field} /></label>
                  <label className="label">Birth year<input name="birth_year" type="number" min={1990} max={2030} defaultValue={athlete.birth_year ?? ""} className={field} /></label>
                </div>
                <label className="block">Goals<textarea name="goals" rows={2} defaultValue={athlete.goals ?? ""} className={field} /></label>
                <label className="block">
                  Background (the whole team, including the coach, sees this; put medical detail in a finding instead)
                  <textarea name="bio" rows={4} defaultValue={athlete.bio ?? ""} className={field} />
                </label>
                <button className="btn-primary">Save</button>
              </form>
            </details>
          ) : null}
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="section-title">{isCoach ? "Findings shared with you" : "Initial issues and findings"}</h2>
          </div>
          {!isCoach ? (
            <p className="text-sm text-muted">Private to family and the PT unless shared with the coach.</p>
          ) : null}
          {canEdit ? <FindingForm athleteId={athlete.id} /> : null}
          {findings.length === 0 ? <p className="text-sm text-muted">Nothing recorded yet.</p> : null}
          <ul className="space-y-4">
            {findings.map((f) => (
              <li key={f.id} className="card">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`chip ${STATUS_CLASS[f.status]}`}>{STATUS_LABEL[f.status]}</span>
                  <span className="text-muted">{f.date} · {SOURCE_LABEL[f.source]}</span>
                  {!isCoach && f.shared_with_coach ? (
                    <span className="chip-shared">Shared with coach</span>
                  ) : null}
                </div>
                <h3 className="mt-2 font-semibold">{f.title}</h3>
                {f.body ? <p className="mt-1 whitespace-pre-wrap text-sm">{f.body}</p> : null}
                <FileList items={filesFor(f.id)} canEdit={canEdit} />
                {canEdit ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-sm">
                    <AddFilesButton athleteId={athlete.id} findingId={f.id} shared={f.shared_with_coach} />
                    {STATUSES.filter((s) => s !== f.status).map((s) => (
                      <form key={s} action={setFindingStatus}>
                        <input type="hidden" name="id" value={f.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className="link">Mark {STATUS_LABEL[s].toLowerCase()}</button>
                      </form>
                    ))}
                    <form action={setFindingShared}>
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="shared" value={String(!f.shared_with_coach)} />
                      <button className="link">{f.shared_with_coach ? "Stop sharing" : "Share with coach"}</button>
                    </form>
                    <form action={deleteFinding}>
                      <input type="hidden" name="id" value={f.id} />
                      <button className="link-danger">Delete</button>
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
              <h2 className="section-title">Other files</h2>
              {canEdit ? <AddFilesButton athleteId={athlete.id} findingId={null} shared={false} /> : null}
            </div>
            {filesFor(null).length === 0 ? <p className="text-sm text-muted">No other files.</p> : null}
            <FileList items={filesFor(null)} canEdit={canEdit} />
          </section>
        ) : null}
      </main>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted">Loading…</p>}>
      <ProfileContent />
    </Suspense>
  );
}
