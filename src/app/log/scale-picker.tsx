"use client";

import { useState } from "react";

/** Row of tap targets for a 0-10 (or 1-10) score. Submits as a normal form field. */
export function ScalePicker({
  name,
  label,
  hint,
  min = 0,
  max = 10,
  defaultValue = null,
  required = false,
  describe,
}: {
  name: string;
  label: string;
  hint?: string;
  min?: number;
  max?: number;
  defaultValue?: number | null;
  required?: boolean;
  describe?: (v: number) => string;
}) {
  const [value, setValue] = useState<number | null>(defaultValue);
  const values = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <fieldset>
      <legend className="label flex w-full items-baseline justify-between gap-2">
        <span>
          {label}
          {required ? null : <span className="ml-1 font-normal text-muted">(optional)</span>}
        </span>
        <span className="text-xs font-normal text-muted" aria-live="polite">
          {value === null ? hint : describe ? `${value} · ${describe(value)}` : value}
        </span>
      </legend>
      <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${values.length}, minmax(0, 1fr))` }}>
        {values.map((v) => (
          <label
            key={v}
            className={`grid h-11 cursor-pointer place-items-center rounded-lg border text-sm font-semibold tabular-nums transition-colors ${
              value === v ? "border-transparent bg-accent text-white" : "border-line bg-surface text-foreground hover:bg-surface-2"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => setValue(v)}
              required={required}
              className="sr-only"
            />
            {v}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
