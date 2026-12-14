"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { addDays, isTest, METHODS, todayISO } from "@/lib/tracking";

export type FormState = { ok: boolean; message: string } | null;

export async function addTest(_prev: FormState, form: FormData): Promise<FormState> {
  const athleteId = String(form.get("athlete_id"));
  const date = String(form.get("date") ?? "");
  const test = form.get("test");
  const seconds = Number(String(form.get("seconds") ?? "").replace(",", "."));
  const method = String(form.get("method") ?? "");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > addDays(todayISO(), 1))
    return { ok: false, message: "Pick a date that isn't in the future." };
  if (!isTest(test)) return { ok: false, message: "Pick which test it was." };
  if (!(seconds > 0 && seconds < 60)) return { ok: false, message: "Enter the time in seconds, e.g. 3.85." };

  const supabase = await createClient();
  const { error } = await supabase.from("speed_tests").insert({
    athlete_id: athleteId,
    date,
    test,
    seconds: Math.round(seconds * 1000) / 1000,
    method: (METHODS as readonly string[]).includes(method) ? method : null,
    notes: String(form.get("notes") ?? "").trim() || null,
  });
  if (error) return { ok: false, message: "Couldn't save the result." };

  revalidatePath("/tests");
  revalidatePath("/");
  return { ok: true, message: `Saved ${seconds.toFixed(2)} s.` };
}

export async function deleteTest(form: FormData) {
  const supabase = await createClient();
  await supabase.from("speed_tests").delete().eq("id", String(form.get("id")));
  revalidatePath("/tests");
  revalidatePath("/");
}
