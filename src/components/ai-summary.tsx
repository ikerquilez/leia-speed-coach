"use client";

import { useEffect, useRef, useTransition } from "react";

export type SummaryStatus = "pending" | "done" | "failed" | "skipped" | null;

// Plain-language summary shown under a PDF or a PT note. For editors, an item
// that has never been summarized gets one automatically the first time it is shown.
export function AiSummary({
  id,
  run,
  label = "Summary",
  source = "the PDF",
  summary,
  status,
  error,
  canEdit,
}: {
  id: string;
  summary: string | null;
  status: SummaryStatus;
  error: string | null;
  canEdit: boolean;
  run: (id: string, redo?: boolean) => Promise<void>; // a server action
  label?: string;
  source?: string;
}) {
  const [working, startWork] = useTransition();
  const started = useRef(false);

  useEffect(() => {
    if (canEdit && status === null && !started.current) {
      started.current = true;
      startWork(() => run(id));
    }
  }, [canEdit, status, id, run]);

  const busy = working || status === "pending" || (canEdit && status === null);
  const redo = canEdit && !busy && status !== "skipped" ? (
    <button type="button" onClick={() => startWork(() => run(id, true))} className="link text-xs">
      {status === "done" ? "Redo summary" : "Try again"}
    </button>
  ) : null;

  if (busy) {
    return <p className="mt-1 text-xs text-muted animate-pulse">Writing a plain-language summary…</p>;
  }
  if (status === "done" && summary) {
    return (
      <details className="group mt-2 rounded-lg border border-line bg-surface-2 text-sm">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</span>
          <span className="min-w-0 flex-1 truncate text-xs text-muted group-open:hidden">{preview(summary)}</span>
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="ml-auto size-4 shrink-0 text-muted transition-transform group-open:rotate-180">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06z" clipRule="evenodd" />
          </svg>
        </summary>
        <div className="px-3 pb-3">
          <p className="whitespace-pre-wrap">{summary}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span>Written by AI from {source}. Check the original for anything important.</span>
            {redo}
          </div>
        </div>
      </details>
    );
  }
  if ((status === "failed" || status === "skipped") && canEdit) {
    return (
      <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
        <span>{error ?? "No summary."}</span>
        {redo}
      </p>
    );
  }
  return null;
}

// First line of the summary, shown next to the label while it is collapsed.
function preview(text: string) {
  return text.split("\n").find((l) => l.trim())?.replace(/^-\s*/, "") ?? "";
}
