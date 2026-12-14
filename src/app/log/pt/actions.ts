"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/tracking";
import { explainPtNote } from "@/lib/pdf-summary";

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

// Plain-language explanation of a PT note for parents and trainers, written by
// the Claude API. Runs automatically the first time an editor sees a note
// without one; `redo` asks for a fresh one. RLS decides who may save it.
export async function explainNote(id: string, redo = false): Promise<void> {
  const supabase = await createClient();
  const { data: n } = await supabase
    .from("pt_notes")
    .select("id, note, restrictions, plain_status, plain_updated_at")
    .eq("id", id)
    .single();
  if (!n || !n.note?.trim()) return;

  const startedAt = n.plain_updated_at ? new Date(n.plain_updated_at).getTime() : 0;
  const stalePending = n.plain_status === "pending" && Date.now() - startedAt > 5 * 60 * 1000;
  if (!redo && n.plain_status !== null && !stalePending) return;
  if (redo && n.plain_status === "pending" && !stalePending) return;

  const save = (fields: Record<string, unknown>) =>
    supabase
      .from("pt_notes")
      .update({ ...fields, plain_updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");

  const { data: claimed } = await save({ plain_status: "pending", plain_error: null });
  if (!claimed?.length) return;

  const result = await explainPtNote(n.note, n.restrictions?.trim() || null);
  await save(
    result.ok
      ? { plain_status: "done", plain_summary: result.text, plain_error: null }
      : { plain_status: "failed", plain_error: result.error },
  );
  revalidatePath("/log/pt");
}
