"use client";

import { useActionState } from "react";
import { ANGLES, ANGLE_LABEL, type Clip } from "@/lib/clips";
import { updateClipDetails, type EditClipState } from "../actions";
import { CategoryAndTitle } from "../clip-fields";

export function EditDetails({ clip }: { clip: Clip }) {
  const [state, action, pending] = useActionState<EditClipState, FormData>(updateClipDetails, null);

  return (
    <details className="card">
      <summary className="cursor-pointer text-sm font-semibold">Edit name and details</summary>
      <form action={action} className="mt-4 grid gap-4 sm:grid-cols-3">
        <input type="hidden" name="clip_id" value={clip.id} />
        <CategoryAndTitle defaultCategory={clip.category} defaultTitle={clip.title} />
        <label className="label">
          Date filmed
          <input name="recorded_on" type="date" defaultValue={clip.recorded_on} required className="field" />
        </label>
        <label className="label">
          Camera angle
          <select name="camera_angle" defaultValue={clip.camera_angle ?? ""} className="field">
            <option value="">—</option>
            {ANGLES.map((a) => (
              <option key={a} value={a}>
                {ANGLE_LABEL[a]}
              </option>
            ))}
          </select>
        </label>
        <label className="label sm:col-span-3">
          Notes
          <textarea name="notes" rows={2} defaultValue={clip.notes ?? ""} className="field" />
        </label>
        <div className="flex items-center gap-3 sm:col-span-3">
          <button disabled={pending} className="btn-primary">
            {pending ? "Saving…" : "Save changes"}
          </button>
          {state ? <p className={`text-sm ${state.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{state.message}</p> : null}
        </div>
      </form>
    </details>
  );
}
