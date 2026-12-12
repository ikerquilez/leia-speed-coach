"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ANGLES, isCategory } from "@/lib/clips";

// Row-level security decides who may do each of these; a refused write changes nothing.

export async function addComment(clipId: string, atSeconds: number | null, body: string) {
  const text = body.trim();
  if (!text) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase
    .from("clip_comments")
    .insert({ clip_id: clipId, at_seconds: atSeconds === null ? null : Math.max(0, atSeconds), body: text });
  revalidatePath(`/clips/${clipId}`);
  return { ok: !error };
}

export async function deleteComment(form: FormData) {
  const supabase = await createClient();
  const clipId = String(form.get("clip_id"));
  await supabase.from("clip_comments").delete().eq("id", String(form.get("id")));
  revalidatePath(`/clips/${clipId}`);
}

export async function setShared(form: FormData) {
  const supabase = await createClient();
  const clipId = String(form.get("clip_id"));
  await supabase
    .from("clips")
    .update({ shared_with_coach: form.get("shared") === "true" })
    .eq("id", clipId);
  revalidatePath(`/clips/${clipId}`);
  revalidatePath("/clips");
}

export async function deleteClip(form: FormData) {
  const supabase = await createClient();
  const clipId = String(form.get("clip_id"));
  const { data: clip } = await supabase.from("clips").select("storage_path").eq("id", clipId).single();
  if (clip) {
    // Delete the video first (needs the row for the storage read policy), then the row.
    await supabase.storage.from("clips").remove([clip.storage_path]);
    await supabase.from("clips").delete().eq("id", clipId);
  }
  revalidatePath("/clips");
  redirect("/clips");
}

export type EditClipState = { ok: boolean; message: string } | null;

export async function updateClipDetails(_prev: EditClipState, form: FormData): Promise<EditClipState> {
  const clipId = String(form.get("clip_id"));
  const title = String(form.get("title") ?? "").trim();
  const category = form.get("category");
  const angle = String(form.get("camera_angle") ?? "");
  const recordedOn = String(form.get("recorded_on") ?? "");
  if (!title || title.length > 120) return { ok: false, message: "Give the clip a name (up to 120 characters)." };
  if (!isCategory(category)) return { ok: false, message: "Pick a category." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clips")
    .update({
      title,
      category,
      notes: String(form.get("notes") ?? "").trim() || null,
      camera_angle: (ANGLES as readonly string[]).includes(angle) ? angle : null,
      ...(/^\d{4}-\d{2}-\d{2}$/.test(recordedOn) ? { recorded_on: recordedOn } : {}),
    })
    .eq("id", clipId)
    .select("id");
  // RLS filters out clips the caller may not edit, so zero rows means "not allowed".
  if (error || !data?.length) return { ok: false, message: "You can only edit clips you uploaded." };

  revalidatePath(`/clips/${clipId}`);
  revalidatePath("/clips");
  revalidatePath("/");
  return { ok: true, message: "Saved." };
}
