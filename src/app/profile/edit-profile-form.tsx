"use client";

import { useActionState } from "react";
import { updateBio, type SaveState } from "./actions";

type Athlete = {
  id: string;
  sport: string | null;
  primary_event: string | null;
  goals: string | null;
  bio: string | null;
  birth_year: number | null;
};

export function EditProfileForm({ athlete }: { athlete: Athlete }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(updateBio, null);
  // Remount the fields when saved values change, so they show what's stored.
  const key = [athlete.sport, athlete.primary_event, athlete.birth_year, athlete.goals, athlete.bio].join("|");

  return (
    <form key={key} action={action} className="mt-3 space-y-3">
      <input type="hidden" name="athlete_id" value={athlete.id} />
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="label">
          Sport
          <input name="sport" defaultValue={athlete.sport ?? ""} className="field" />
        </label>
        <label className="label">
          Position
          <input name="primary_event" defaultValue={athlete.primary_event ?? ""} placeholder="e.g. Winger" className="field" />
        </label>
        <label className="label">
          Birth year
          <input
            name="birth_year"
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
            placeholder="e.g. 2016"
            defaultValue={athlete.birth_year ?? ""}
            className="field"
          />
        </label>
      </div>
      <label className="label">
        Goals
        <textarea name="goals" rows={2} defaultValue={athlete.goals ?? ""} className="field" />
      </label>
      <label className="label">
        Background (the whole team, including the coach, sees this; put medical detail in a finding instead)
        <textarea name="bio" rows={4} defaultValue={athlete.bio ?? ""} className="field" />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save"}
        </button>
        {state ? (
          <p role="status" className={`text-sm ${state.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
