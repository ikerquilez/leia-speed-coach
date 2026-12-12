"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DOC_ACCEPT, SOURCES, SOURCE_LABEL, STATUSES, STATUS_LABEL } from "@/lib/profile";
import { uploadDocuments } from "./upload-docs";

const field = "field";

export function FindingForm({ athleteId }: { athleteId: string }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    const shared = form.get("share") === "on";
    const supabase = createClient();
    const { data: finding, error: insErr } = await supabase
      .from("findings")
      .insert({
        athlete_id: athleteId,
        date: String(form.get("date")),
        title: String(form.get("title")).trim(),
        source: String(form.get("source")),
        status: String(form.get("status")),
        body: String(form.get("body") || "").trim() || null,
        shared_with_coach: shared,
      })
      .select("id")
      .single();
    if (insErr || !finding) {
      setBusy(false);
      return setError("Couldn't save the finding.");
    }
    const files = (form.getAll("files") as File[]).filter((f) => f.size > 0);
    const upErr = await uploadDocuments(supabase, athleteId, files, { findingId: finding.id, shared });
    setBusy(false);
    if (upErr) return setError(upErr);
    formRef.current?.reset();
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-primary">
        Add finding
      </button>
    );
  }

  const today = new Date().toLocaleDateString("en-CA");
  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-3 card">
      <label className="label">
        Title
        <input name="title" required maxLength={200} placeholder="e.g. Lower back pain on extension" className={field} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="label">
          Date
          <input name="date" type="date" defaultValue={today} required className={field} />
        </label>
        <label className="label">
          Source
          <select name="source" defaultValue="pt_evaluation" className={field}>
            {SOURCES.map((s) => (
              <option key={s} value={s}>{SOURCE_LABEL[s]}</option>
            ))}
          </select>
        </label>
        <label className="label">
          Status
          <select name="status" defaultValue="active" className={field}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="label">
        Details
        <textarea name="body" rows={4} placeholder="What was found, by whom, what was recommended" className={field} />
      </label>
      <label className="label">
        Attach files (PDF, photos, docs, short videos; up to 100 MB each)
        <input name="files" type="file" multiple accept={DOC_ACCEPT} className={field} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="share" /> Share this finding and its files with the coach
      </label>
      <div className="flex gap-3">
        <button disabled={busy} className="btn-primary">
          {busy ? "Saving…" : "Save finding"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="link text-sm">Cancel</button>
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}

export function AddFilesButton({ athleteId, findingId, shared }: { athleteId: string; findingId: string | null; shared: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setBusy(true);
    setError(null);
    const err = await uploadDocuments(createClient(), athleteId, files, { findingId, shared });
    setBusy(false);
    e.target.value = "";
    if (err) setError(err);
    router.refresh();
  }

  return (
    <span className="text-sm">
      <label className="link cursor-pointer">
        {busy ? "Uploading…" : "Attach files"}
        <input type="file" multiple accept={DOC_ACCEPT} onChange={onChange} disabled={busy} className="hidden" />
      </label>
      {error ? <span className="ml-2 text-red-600">{error}</span> : null}
    </span>
  );
}
