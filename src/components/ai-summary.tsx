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
      <div className="mt-2 rounded-lg border border-line bg-surface-2 p-3 text-sm">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
        <p className="mt-1 whitespace-pre-wrap">{summary}</p>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
          <span>Written by AI from {source}. Check the original for anything important.</span>
          {redo}
        </div>
      </div>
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
