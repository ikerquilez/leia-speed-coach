"use client";

import { useState } from "react";
import { addDays, hoursMinutes, loadCheck, SESSION_CHIP, SESSION_LABEL, shortDate, weekdayDate, type WeekLoad } from "@/lib/tracking";

const fmt = (n: number) => n.toLocaleString("en-US");

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2">
      <div className="text-xs text-muted">{label}</div>
      <div className="font-display text-2xl leading-tight font-bold tabular-nums">{value}</div>
      {sub ? <div className="text-xs text-muted">{sub}</div> : null}
    </div>
  );
}

export function LoadChart({ weeks }: { weeks: WeekLoad[] }) {
  const currentIdx = weeks.length - 1;
  const [selected, setSelected] = useState(currentIdx);
  const { average, ratio, high } = loadCheck(weeks);
  const max = Math.max(...weeks.map((w) => w.load), average ?? 0, 1);
  const w = weeks[selected];
  const isCurrent = selected === currentIdx;
  const prev = selected > 0 ? weeks[selected - 1] : null;
  const minuteDelta = prev && prev.minutes > 0 ? w.minutes - prev.minutes : null;

  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="section-title">Weekly load</h2>
        <span className="text-xs text-muted">minutes × effort</span>
      </div>

      {high ? (
        <p className="mt-3 flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <span aria-hidden="true">⚠︎</span>
          <span>
            <strong>Big jump this week.</strong> Load is {Math.round(((ratio ?? 1) - 1) * 100)}% above her 4-week average.
            Worth checking how her back feels and talking to the PT before adding more.
          </span>
        </p>
      ) : null}

      <div className="relative mt-4 h-32">
        {average !== null ? (
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted/60"
            style={{ bottom: `${(average / max) * 100}%` }}
          >
            <span className="absolute -top-4 right-0 text-[10px] text-muted">4-wk avg {fmt(average)}</span>
          </div>
        ) : null}
        <div className="grid h-full items-end gap-2" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
          {weeks.map((wk, i) => {
            const active = i === selected;
            return (
              <button
                key={wk.start}
                type="button"
                onClick={() => setSelected(i)}
                aria-pressed={active}
                aria-label={`Week of ${shortDate(wk.start)}: load ${fmt(wk.load)}, ${wk.minutes} minutes, ${wk.sessions} sessions`}
                className={`flex h-full flex-col justify-end rounded-md px-0.5 ${active ? "bg-accent-soft/60" : "hover:bg-surface-2"}`}
              >
                {active && wk.load > 0 ? (
                  <span className="mb-0.5 text-center text-[10px] font-semibold tabular-nums">{fmt(wk.load)}</span>
                ) : null}
                <span
                  className={`block w-full rounded-t-[4px] ${active ? "bg-accent" : "bg-ink/25 dark:bg-white/25"}`}
                  style={{ height: wk.load ? `${Math.max((wk.load / max) * 100, 2)}%` : "2px" }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div
        className="mt-1 grid gap-2 border-t border-line pt-1 text-center text-[10px] leading-tight text-muted"
        style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
      >
        {weeks.map((wk, i) => (
          <span key={wk.start} className={i === selected ? "font-semibold text-foreground" : ""}>
            {i === currentIdx ? "This wk" : shortDate(wk.start)}
            <span className="block tabular-nums">{wk.minutes ? `${wk.minutes}m` : "–"}</span>
          </span>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">Tap a week to see what went into it.</p>

      <div className="mt-4 border-t border-line pt-4">
        <h3 className="font-semibold">
          {isCurrent ? "This week" : "Week of"} {shortDate(w.start)} – {shortDate(addDays(w.start, 6))}
        </h3>
        {w.sessions === 0 ? (
          <p className="mt-1 text-sm text-muted">No sessions logged{isCurrent ? " yet" : ""}.</p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat
                label="Total time"
                value={hoursMinutes(w.minutes)}
                sub={
                  isCurrent
                    ? "so far this week"
                    : minuteDelta === null
                      ? undefined
                      : minuteDelta === 0
                        ? "same as week before"
                        : `${minuteDelta > 0 ? "+" : "−"}${Math.abs(minuteDelta)} min vs week before`
                }
              />
              <Stat label="Sessions" value={String(w.sessions)} sub={`${w.days} of 7 days · ${7 - w.days} rest`} />
              <Stat label="Avg effort" value={w.avgEffort === null ? "–" : String(w.avgEffort)} sub="out of 10" />
              <Stat
                label="Load"
                value={fmt(w.load)}
                sub={average !== null && average > 0 ? `${Math.round((w.load / average) * 100)}% of 4-wk avg` : undefined}
              />
            </div>

            <h4 className="mt-4 text-xs font-semibold tracking-wide text-muted uppercase">Time by type</h4>
            <ul className="mt-2 space-y-2">
              {w.byKind.map((k) => (
                <li key={k.kind} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-2 text-sm">
                  <span className={`chip justify-self-start ${SESSION_CHIP[k.kind]}`}>{SESSION_LABEL[k.kind]}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${(k.minutes / w.minutes) * 100}%` }} />
                  </span>
                  <span className="text-right text-xs text-muted tabular-nums">
                    {k.minutes} min · {k.sessions}×
                  </span>
                </li>
              ))}
            </ul>

            {w.hardest ? (
              <p className="mt-3 text-xs text-muted">
                Biggest session: {SESSION_LABEL[w.hardest.kind]} on {weekdayDate(w.hardest.date)} (load {fmt(w.hardest.load)})
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
