"use client";

import { useActionState, useState } from "react";
import { addTest, type FormState } from "./actions";
import { addDays, METHOD_LABEL, METHODS, TEST_HELP, TEST_LABEL, TESTS, type TestKind } from "@/lib/tracking";

export function TestForm({ athleteId, today }: { athleteId: string; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addTest, null);
  const [test, setTest] = useState<TestKind>("10m");
  const [date, setDate] = useState(today);
  const quickDays = [
    { label: "Today", value: today },
    { label: "Yesterday", value: addDays(today, -1) },
  ];

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="athlete_id" value={athleteId} />
      <fieldset>
        <legend className="label mb-2">Test</legend>
        <div className="flex flex-wrap gap-2">
          {TESTS.map((t) => (
            <label
              key={t}
              className={`cursor-pointer rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                test === t ? "border-transparent bg-accent text-white" : "border-line text-muted hover:bg-surface-2"
              }`}
            >
              <input type="radio" name="test" value={t} checked={test === t} onChange={() => setTest(t)} className="sr-only" />
              {TEST_LABEL[t]}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">{TEST_HELP[test]}</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="label">
          Time (seconds)
          <input
            name="seconds"
            type="text"
            inputMode="decimal"
            required
            pattern="[0-9]+([.,][0-9]{1,3})?"
            placeholder="e.g. 2.15"
            className="field font-display text-2xl tabular-nums"
          />
        </label>
        <div>
          <label className="label" htmlFor="test-date">
            Date
          </label>
          <input
            id="test-date"
            name="date"
            type="date"
            required
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            className="field"
          />
          <div className="mt-2 flex gap-2">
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
        <label className="label">
          Timed with
          <select name="method" defaultValue="hand" className="field">
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {METHOD_LABEL[m]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="label">
        Notes <span className="font-normal text-muted">(optional)</span>
        <input name="notes" maxLength={300} placeholder="e.g. grass, rep 2 of 3, felt good" className="field" />
      </label>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save result"}
        </button>
        {state ? (
          <p role="status" className={`text-sm ${state.ok ? "text-emerald-700 dark:text-emerald-300" : "text-red-600 dark:text-red-400"}`}>
            {state.message}
          </p>
        ) : null}
      </div>
      <p className="text-xs text-muted">Log each rep if you like. Charts use her best time per day.</p>
    </form>
  );
}
