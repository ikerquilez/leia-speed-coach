"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
