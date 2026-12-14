import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { getCurrentMembership } from "@/lib/team";
import { SOURCE_LABEL, STATUSES, STATUS_CLASS, STATUS_LABEL, fileSize, type Source, type Status } from "@/lib/profile";
import { AddFilesButton, FindingForm } from "./finding-form";
import { EditProfileForm } from "./edit-profile-form";
import { PhotoUpload } from "./photo-upload";
import { AiSummary, type SummaryStatus } from "@/components/ai-summary";
import { AthleteHero } from "@/components/athlete-hero";
import { ageLabel, athletePhotoUrl } from "@/lib/athlete-photo";
import {
  deleteAttachment,
  deleteFinding,
  setAttachmentShared,
  setFindingShared,
  setFindingStatus,
  summarizeAttachment,
} from "./actions";

export const metadata = { title: "Profile" };
// PDF summaries run as a server action from this page and can take a minute.
export const maxDuration = 300;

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
  content_type: string | null;
  size_bytes: number | null;
  shared_with_coach: boolean;
  summary: string | null;
  summary_status: SummaryStatus;
  summary_error: string | null;
  url?: string;
};

const isPdf = (f: Attachment) =>
  f.content_type === "application/pdf" || f.file_name.toLowerCase().endsWith(".pdf");


function FileList({ items, canEdit }: { items: Attachment[]; canEdit: boolean }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 space-y-2 text-sm">
      {items.map((f) => (
        <li key={f.id}>
          <div className="flex flex-wrap items-center gap-x-3">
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
          </div>
          {isPdf(f) ? (
            <AiSummary
              run={summarizeAttachment}
              id={f.id}
              summary={f.summary}
              status={f.summary_status}
              error={f.summary_error}
              canEdit={canEdit}
            />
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
      .select("id, name, sport, primary_event, goals, bio, birth_year, photo_path")
      .eq("id", membership.athlete.id)
      .single(),
    supabase.from("findings").select("id, date, title, source, status, body, shared_with_coach").eq("athlete_id", membership.athlete.id).order("date", { ascending: false }),
    supabase.from("attachments").select("id, finding_id, storage_path, file_name, content_type, size_bytes, shared_with_coach, summary, summary_status, summary_error").eq("athlete_id", membership.athlete.id).order("created_at"),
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
  const photoUrl = await athletePhotoUrl(supabase, athlete.photo_path);
  const filesFor = (findingId: string | null) => files.filter((f) => f.finding_id === findingId);

  return (
    <>
      <AppHeader athleteName={athlete.name} role={role} />
      <main className="page space-y-10">
        <section className="space-y-4">
          <AthleteHero
            name={athlete.name}
            photoUrl={photoUrl}
            sport={athlete.sport}
            position={athlete.primary_event}
            age={ageLabel(athlete.birth_year)}
            eyebrow="Athlete profile"
            action={role === "admin" ? <PhotoUpload athleteId={athlete.id} hasPhoto={Boolean(athlete.photo_path)} /> : undefined}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Goals</h2>
              <p className="mt-1 text-sm whitespace-pre-wrap">{athlete.goals ?? "No goals written yet."}</p>
            </div>
            <div className="card">
              <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">Background</h2>
              <p className="mt-1 text-sm whitespace-pre-wrap">{athlete.bio ?? "Nothing here yet."}</p>
            </div>
          </div>
          {role === "admin" ? (
            <details className="card text-sm">
              <summary className="min-h-8 cursor-pointer font-semibold">Edit profile</summary>
              <EditProfileForm athlete={athlete} />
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
