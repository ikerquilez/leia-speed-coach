"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { STATUSES, type Status } from "@/lib/profile";

// Row-level security decides who may do each of these.

function text(form: FormData, key: string) {
  const v = String(form.get(key) ?? "").trim();
  return v || null;
}

export async function updateBio(form: FormData) {
  const supabase = await createClient();
  const year = Number(form.get("birth_year"));
  await supabase
    .from("athletes")
    .update({
      sport: text(form, "sport"),
      primary_event: text(form, "primary_event"),
      goals: text(form, "goals"),
      bio: text(form, "bio"),
      birth_year: Number.isInteger(year) && year > 0 ? year : null,
    })
    .eq("id", String(form.get("athlete_id")));
  revalidatePath("/profile");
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
