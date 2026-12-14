"use client";

import { useActionState } from "react";
import { addPtNote, type FormState } from "./actions";

export function PtNoteForm({
  athleteId,
  today,
  currentRestriction,
  currentShared,
  coachName,
}: {
  athleteId: string;
  today: string;
  currentRestriction: string | null;
  currentShared: boolean;
  coachName: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(addPtNote, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="athlete_id" value={athleteId} />
      <label className="label">
        Date
        <input name="date" type="date" required defaultValue={today} max={today} className="field sm:w-48" />
      </label>
      <label className="label">
        Note <span className="font-normal text-muted">(only Iker and the PT see this)</span>
        <textarea
          name="note"
          rows={4}
          maxLength={4000}
          placeholder="Session summary, progress, exercises to keep doing at home"
          className="field"
        />
      </label>
      <label className="label">
        Current restriction <span className="font-normal text-muted">(one line; leave blank if none)</span>
        <input
          name="restrictions"
          maxLength={200}
          defaultValue={currentRestriction ?? ""}
          placeholder="e.g. No max-effort sprints until Jan 15"
          className="field"
        />
        <span className="mt-1 block text-xs font-normal text-muted">
          Carried over from the last note. Clear it when she&apos;s cleared.
        </span>
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="share" defaultChecked={currentShared} className="mt-0.5 size-5 accent-[var(--accent)]" />
        <span>
          Show this restriction to {coachName}
          <span className="block text-xs text-muted">Only the one line. Notes are never shown to the coach.</span>
        </span>
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save note"}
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
