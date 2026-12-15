"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addDays, isSessionKind, todayISO } from "@/lib/tracking";

// Row-level security decides who may write each of these; a refused write changes nothing.

export type FormState = { ok: boolean; message: string } | null;

// A real date, not in the future. Leaves a day of slack for time zones.
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && v <= addDays(todayISO(), 1);

function scale(form: FormData, key: string) {
  const raw = form.get(key);
  if (raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 10 ? n : undefined;
}

export async function saveCheckin(_prev: FormState, form: FormData): Promise<FormState> {
  const athleteId = String(form.get("athlete_id"));
  const date = String(form.get("date") ?? "");
  const backPain = scale(form, "back_pain");
  const soreness = scale(form, "soreness");
  const fatigue = scale(form, "fatigue");
  const sleepRaw = String(form.get("sleep_hours") ?? "").trim();
  const sleep = sleepRaw === "" ? null : Number(sleepRaw);

  if (!isDate(date)) return { ok: false, message: "Pick a date that isn't in the future." };
  if (backPain === null || backPain === undefined) return { ok: false, message: "Tap a back pain number, 0 if none." };
  if (soreness === undefined || fatigue === undefined) return { ok: false, message: "Scores go from 0 to 10." };
  if (sleep !== null && !(sleep >= 0 && sleep <= 24)) return { ok: false, message: "Sleep is hours between 0 and 24." };

  const supabase = await createClient();
  const { error } = await supabase.from("checkins").upsert(
    {
      athlete_id: athleteId,
      date,
      back_pain: backPain,
      soreness,
      fatigue,
      sleep_hours: sleep === null ? null : Math.round(sleep * 10) / 10,
      note: String(form.get("note") ?? "").trim() || null,
    },
    { onConflict: "athlete_id,date" },
  );
  if (error) return { ok: false, message: "Couldn't save the check-in. Only Iker or Leia can log one." };

  revalidatePath("/log", "layout");
  revalidatePath("/");
  return { ok: true, message: "Check-in saved." };
}

// Adds a session, or updates one when the form carries its id.
export async function saveSession(_prev: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("id") ?? "").trim();
  const athleteId = String(form.get("athlete_id"));
  const date = String(form.get("date") ?? "");
  const kind = form.get("kind");
  const minutes = Number(form.get("minutes"));
  const rpe = Number(form.get("rpe"));

  if (!isDate(date)) return { ok: false, message: "Pick a date that isn't in the future." };
  if (!isSessionKind(kind)) return { ok: false, message: "Pick what kind of session it was." };
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600)
    return { ok: false, message: "Minutes should be between 1 and 600." };
  if (!Number.isInteger(rpe) || rpe < 1 || rpe > 10) return { ok: false, message: "Tap an effort from 1 to 10." };

  const fields = { date, kind, minutes, rpe, notes: String(form.get("notes") ?? "").trim() || null };
  const supabase = await createClient();

  if (id) {
    // A write refused by row-level security updates no rows rather than erroring, so ask for the row back.
    const { data, error } = await supabase.from("sessions").update(fields).eq("id", id).select("id");
    if (error || !data?.length)
      return { ok: false, message: "Couldn't update the session. Only Iker or whoever logged it can change it." };
  } else {
    const { error } = await supabase.from("sessions").insert({ athlete_id: athleteId, ...fields });
    if (error) return { ok: false, message: "Couldn't save the session." };
  }

  revalidatePath("/log", "layout");
  revalidatePath("/");
  redirect("/log");
}

export async function deleteSession(form: FormData) {
  const supabase = await createClient();
  await supabase.from("sessions").delete().eq("id", String(form.get("id")));
  revalidatePath("/log");
  revalidatePath("/");
}
