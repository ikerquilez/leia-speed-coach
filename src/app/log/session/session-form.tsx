"use client";

import { useActionState, useState } from "react";
import { saveSession, type FormState } from "../actions";
import { ScalePicker } from "../scale-picker";
import {
  addDays,
  EFFORT_LABEL,
  SESSION_CHIP,
  SESSION_KINDS,
  SESSION_LABEL,
  type SessionKind,
  type SessionRow,
} from "@/lib/tracking";

const QUICK_MINUTES = [30, 45, 60, 90];

/** Logs a new session, or edits `existing` when given. */
export function SessionForm({
  athleteId,
  today,
  existing = null,
}: {
  athleteId: string;
  today: string;
  existing?: SessionRow | null;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSession, null);
  const [kind, setKind] = useState<SessionKind>(existing?.kind ?? "practice");
  const [minutes, setMinutes] = useState(String(existing?.minutes ?? 60));
  const [date, setDate] = useState(existing?.date ?? today);
  const quickDays = [
    { label: "Today", value: today },
    { label: "Yesterday", value: addDays(today, -1) },
    { label: "2 days ago", value: addDays(today, -2) },
  ];

  return (
    <form action={action} className="card space-y-5">
      <input type="hidden" name="athlete_id" value={athleteId} />
      {existing ? <input type="hidden" name="id" value={existing.id} /> : null}
      <fieldset>
        <legend className="label mb-2">What was it?</legend>
        <div className="flex flex-wrap gap-2">
          {SESSION_KINDS.map((k) => (
            <label
              key={k}
              className={`cursor-pointer rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                kind === k ? `border-transparent ${SESSION_CHIP[k]}` : "border-line text-muted hover:bg-surface-2"
              }`}
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => setKind(k)}
                className="sr-only"
              />
              {SESSION_LABEL[k]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="session-date">
            Date <span className="font-normal text-muted">(any earlier day works)</span>
          </label>
          <input
            id="session-date"
            name="date"
            type="date"
            required
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="field"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {quickDays.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setDate(d.value)}
                className={`btn-sm btn border ${date === d.value ? "border-transparent bg-accent-soft text-accent" : "border-line"}`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="minutes">
            Minutes
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="minutes"
              name="minutes"
              type="number"
              inputMode="numeric"
              min="1"
              max="600"
              required
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="field mt-0 w-24"
            />
            {QUICK_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMinutes(String(m))}
                className={`btn-sm btn border ${minutes === String(m) ? "border-transparent bg-accent-soft text-accent" : "border-line"}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ScalePicker
        name="rpe"
        label="How hard was it overall?"
        hint="1 = very easy, 10 = max"
        min={1}
        max={10}
        defaultValue={existing?.rpe ?? null}
        required
        describe={(v) => EFFORT_LABEL[v]}
      />

      <label className="label">
        Notes <span className="font-normal text-muted">(optional)</span>
        <textarea
          name="notes"
          rows={2}
          maxLength={1000}
          defaultValue={existing?.notes ?? ""}
          placeholder="What you worked on, how the back felt"
          className="field"
        />
      </label>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : existing ? "Save changes" : "Save session"}
        </button>
        {state && !state.ok ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
