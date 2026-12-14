"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/tracking";

export type FormState = { ok: boolean; message: string } | null;

export async function addPtNote(_prev: FormState, form: FormData): Promise<FormState> {
  const athleteId = String(form.get("athlete_id"));
  const date = String(form.get("date") ?? "");
  const note = String(form.get("note") ?? "").trim();
  const restrictions = String(form.get("restrictions") ?? "").trim();
  const share = form.get("share") === "on";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > addDays(todayISO(), 1))
    return { ok: false, message: "Pick a date that isn't in the future." };
  if (!note && !restrictions) return { ok: false, message: "Write a note or a restriction." };
  if (restrictions.length > 200) return { ok: false, message: "Keep the restriction to one short line." };

  const supabase = await createClient();
  const { error } = await supabase.from("pt_notes").insert({
    athlete_id: athleteId,
    date,
    note: note || null,
    restrictions: restrictions || null,
    share_restrictions_with_coach: share && !!restrictions,
  });
  if (error) return { ok: false, message: "Couldn't save. Only Iker and the PT can write PT notes." };

  revalidatePath("/log/pt");
  revalidatePath("/log");
  revalidatePath("/");
  return { ok: true, message: "Saved." };
}

export async function deletePtNote(form: FormData) {
  const supabase = await createClient();
  await supabase.from("pt_notes").delete().eq("id", String(form.get("id")));
  revalidatePath("/log/pt");
  revalidatePath("/");
}
