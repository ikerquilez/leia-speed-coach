"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, type Status } from "@/lib/profile";
import { PHOTO_BUCKET } from "@/lib/athlete-photo";
import { SUMMARY_MAX_BYTES, summarizePdf } from "@/lib/pdf-summary";

// Row-level security decides who may do each of these.

function text(form: FormData, key: string) {
  const v = String(form.get(key) ?? "").trim();
  return v || null;
}

export type SaveState = { ok: boolean; message: string } | null;

export async function updateBio(_prev: SaveState, form: FormData): Promise<SaveState> {
  const supabase = await createClient();
  const raw = String(form.get("birth_year") ?? "").trim();
  const year = Number(raw);
  if (raw && !(Number.isInteger(year) && year >= 1990 && year <= 2030)) {
    return { ok: false, message: "Birth year should be a year between 1990 and 2030." };
  }
  const { data, error } = await supabase
    .from("athletes")
    .update({
      sport: text(form, "sport"),
      primary_event: text(form, "primary_event"),
      goals: text(form, "goals"),
      bio: text(form, "bio"),
      birth_year: raw ? year : null,
    })
    .eq("id", String(form.get("athlete_id")))
    .select("id");
  if (error || !data?.length) return { ok: false, message: "Couldn't save the profile. Try again." };
  revalidatePath("/profile");
  revalidatePath("/");
  return { ok: true, message: "Saved." };
}

// Points the athlete at a newly uploaded photo and removes the old file.
export async function setAthletePhoto(athleteId: string, path: string): Promise<string | null> {
  if (!path.startsWith(`${athleteId}/`)) return "Invalid photo.";
  const supabase = await createClient();
  const { data: before } = await supabase.from("athletes").select("photo_path").eq("id", athleteId).single();
  const { data, error } = await supabase
    .from("athletes")
    .update({ photo_path: path })
    .eq("id", athleteId)
    .select("id");
  if (error || !data?.length) return "Couldn't save the photo.";
  if (before?.photo_path && before.photo_path !== path) {
    await supabase.storage.from(PHOTO_BUCKET).remove([before.photo_path]);
  }
  revalidatePath("/profile");
  revalidatePath("/");
  return null;
}

export async function setFindingStatus(form: FormData) {
  const status = String(form.get("status")) as Status;
  if (!STATUSES.includes(status)) return;
  const supabase = await createClient();
  await supabase.from("findings").update({ status }).eq("id", String(form.get("id")));
  revalidatePath("/profile");
}

export async function setFindingShared(form: FormData) {
  const supabase = await createClient();
  const id = String(form.get("id"));
  const shared = form.get("shared") === "true";
  await supabase.from("findings").update({ shared_with_coach: shared }).eq("id", id);
  // Files attached to a finding follow its sharing.
  await supabase.from("attachments").update({ shared_with_coach: shared }).eq("finding_id", id);
  revalidatePath("/profile");
}

export async function deleteFinding(form: FormData) {
  const supabase = await createClient();
  const id = String(form.get("id"));
  const { data: files } = await supabase.from("attachments").select("id, storage_path").eq("finding_id", id);
  if (files?.length) {
    await supabase.storage.from("documents").remove(files.map((f) => f.storage_path));
    await supabase.from("attachments").delete().in("id", files.map((f) => f.id));
  }
  await supabase.from("findings").delete().eq("id", id);
  revalidatePath("/profile");
}

export async function setAttachmentShared(form: FormData) {
  const supabase = await createClient();
  await supabase
    .from("attachments")
    .update({ shared_with_coach: form.get("shared") === "true" })
    .eq("id", String(form.get("id")));
  revalidatePath("/profile");
}

export async function deleteAttachment(form: FormData) {
  const supabase = await createClient();
  const id = String(form.get("id"));
  const { data: file } = await supabase.from("attachments").select("storage_path").eq("id", id).single();
  if (file) {
    await supabase.storage.from("documents").remove([file.storage_path]);
    await supabase.from("attachments").delete().eq("id", id);
  }
  revalidatePath("/profile");
}

function isPdf(f: { content_type: string | null; file_name: string }) {
  return f.content_type === "application/pdf" || f.file_name.toLowerCase().endsWith(".pdf");
}

// Writes a plain-language summary of a PDF attachment with the Claude API.
// Runs automatically the first time an admin or the PT sees a PDF without one;
// `redo` asks for a fresh summary. RLS limits who can save it to admin and PT.
export async function summarizeAttachment(id: string, redo = false): Promise<void> {
  const supabase = await createClient();
  const { data: file } = await supabase
    .from("attachments")
    .select("id, storage_path, file_name, content_type, size_bytes, summary_status, summary_updated_at")
    .eq("id", id)
    .single();
  if (!file || !isPdf(file)) return;

  // Someone else (another tab) may already be on it; give a stuck run 5 minutes.
  const startedAt = file.summary_updated_at ? new Date(file.summary_updated_at).getTime() : 0;
  const stalePending = file.summary_status === "pending" && Date.now() - startedAt > 5 * 60 * 1000;
  if (!redo && file.summary_status !== null && !stalePending) return;
  if (redo && file.summary_status === "pending" && !stalePending) return;

  const save = (fields: Record<string, unknown>) =>
    supabase
      .from("attachments")
      .update({ ...fields, summary_updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");

  const { data: claimed } = await save({ summary_status: "pending", summary_error: null });
  if (!claimed?.length) return; // not allowed to edit this file

  if ((file.size_bytes ?? 0) > SUMMARY_MAX_BYTES) {
    await save({ summary_status: "skipped", summary_error: "This PDF is too large to summarize (over 22 MB)." });
    revalidatePath("/profile");
    return;
  }

  const { data: blob, error: dlErr } = await supabase.storage.from("documents").download(file.storage_path);
  const result = dlErr || !blob
    ? ({ ok: false, error: "Couldn't open the file from storage." } as const)
    : await summarizePdf(await blob.arrayBuffer(), file.file_name);

  await save(
    result.ok
      ? { summary_status: "done", summary: result.text, summary_error: null }
      : { summary_status: "failed", summary_error: result.error },
  );
  revalidatePath("/profile");
}
