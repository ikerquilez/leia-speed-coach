"use client";

import { useActionState } from "react";
import { saveCheckin, type FormState } from "./actions";
import { ScalePicker } from "./scale-picker";
import type { CheckinRow } from "@/lib/tracking";

const PAIN_WORDS = ["None", "Barely", "Mild", "Mild", "Moderate", "Moderate", "Moderate", "Strong", "Strong", "Severe", "Worst"];

export function CheckinForm({
  athleteId,
  date,
  existing,
}: {
  athleteId: string;
  date: string;
  existing: CheckinRow | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCheckin, null);

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="athlete_id" value={athleteId} />
      <input type="hidden" name="date" value={date} />
      <ScalePicker
        name="back_pain"
        label="Back pain"
        hint="0 = none"
        required
        defaultValue={existing?.back_pain ?? null}
        describe={(v) => PAIN_WORDS[v]}
      />
      <ScalePicker name="soreness" label="Muscle soreness" hint="0 = none" defaultValue={existing?.soreness ?? null} />
      <ScalePicker name="fatigue" label="Tiredness" hint="0 = fresh" defaultValue={existing?.fatigue ?? null} />
      <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
        <label className="label">
          Sleep last night <span className="font-normal text-muted">(hours)</span>
          <input
            name="sleep_hours"
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            max="24"
            defaultValue={existing?.sleep_hours ?? ""}
            className="field"
          />
        </label>
        <label className="label">
          Note <span className="font-normal text-muted">(optional)</span>
          <input
            name="note"
            maxLength={500}
            defaultValue={existing?.note ?? ""}
            placeholder="e.g. tight after practice"
            className="field"
          />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : existing ? "Update check-in" : "Save check-in"}
        </button>
        {state ? (
          <p role="status" className={`text-sm ${state.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-600 dark:text-red-400"}`}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
