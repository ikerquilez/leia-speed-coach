"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CATEGORIES, CATEGORY_CHIP, CATEGORY_LABEL, type Category, type MediaType } from "@/lib/clips";
import { CategoryChip } from "@/components/category-chip";
import { ClipThumb } from "@/components/clip-thumb";
import { bulkUpdateClips, renameClip, type BulkPatch } from "../actions";

export type SortItem = {
  id: string;
  title: string;
  category: Category;
  recorded_on: string;
  shared_with_coach: boolean;
  media_type: MediaType;
  needs_review: boolean;
  thumb: string | null;
};

export function SortList({ initial, canShare }: { initial: SortItem[]; canShare: boolean }) {
  // The list is kept here so items stay put (marked as sorted) while you work through them.
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [date, setDate] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const allSelected = selected.size === items.length;
  const count = selected.size;

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function apply(patch: BulkPatch, describe: string) {
    const ids = [...selected];
    if (!ids.length) return;
    setMessage(null);
    startTransition(async () => {
      const res = await bulkUpdateClips(ids, patch);
      if (res.updated.length) {
        const changed = new Set(res.updated);
        setItems((prev) =>
          prev.map((it) =>
            changed.has(it.id)
              ? {
                  ...it,
                  ...(patch.category ? { category: patch.category as Category, needs_review: false } : {}),
                  ...(patch.recorded_on ? { recorded_on: patch.recorded_on } : {}),
                  ...(patch.shared_with_coach !== undefined ? { shared_with_coach: patch.shared_with_coach } : {}),
                  ...(patch.sorted !== undefined ? { needs_review: !patch.sorted } : {}),
                }
              : it,
          ),
        );
      }
      setMessage({
        ok: res.ok,
        text: res.ok
          ? `${describe} ${res.updated.length} item${res.updated.length === 1 ? "" : "s"}.${res.message ? ` ${res.message}` : ""}`
          : (res.message ?? "That change couldn't be saved."),
      });
    });
  }

  function rename(id: string, title: string, revert: () => void) {
    const current = items.find((it) => it.id === id);
    const next = title.trim();
    if (!current || next === current.title) return;
    if (!next) return revert();
    setMessage(null);
    startTransition(async () => {
      const res = await renameClip(id, next);
      if (res.ok) setItems((prev) => prev.map((it) => (it.id === id ? { ...it, title: next } : it)));
      else {
        revert();
        setMessage({ ok: false, text: res.message ?? "The name couldn't be saved." });
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex min-h-11 items-center gap-3 font-medium">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? new Set() : new Set(items.map((it) => it.id)))}
            className="size-5 accent-accent"
          />
          Select all {items.length}
        </label>
        <span className="text-muted">{count} selected</span>
      </div>

      <ul className="card divide-y divide-line p-0">
        {items.map((it) => (
          <li key={it.id} className={`flex items-center gap-3 px-4 py-3 ${selected.has(it.id) ? "bg-accent-soft/40" : ""}`}>
            <input
              type="checkbox"
              checked={selected.has(it.id)}
              onChange={() => toggle(it.id)}
              aria-label={`Select ${it.title}`}
              className="size-5 shrink-0 accent-accent"
            />
            <Link href={`/clips/${it.id}`} aria-label={`Open ${it.title}`} className="shrink-0">
              <ClipThumb src={it.thumb ?? undefined} photo={it.media_type === "photo"} className="size-14" />
            </Link>
            <span className="min-w-0 flex-1">
              <input
                defaultValue={it.title}
                maxLength={120}
                aria-label="Name"
                enterKeyHint="done"
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  const el = e.currentTarget;
                  rename(it.id, el.value, () => {
                    el.value = it.title;
                  });
                }}
                className="block w-full truncate rounded-lg border border-transparent bg-transparent px-1 py-1 font-medium hover:border-line focus:border-accent focus:bg-surface focus:outline-none"
              />
              <span className="mt-0.5 flex flex-wrap items-center gap-1 px-1 text-xs text-muted">
                {it.needs_review ? <span className="chip bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">To sort</span> : <CategoryChip category={it.category} />}
                {it.shared_with_coach ? <span className="chip-shared">Shared with coach</span> : null}
                <span>
                  {it.media_type === "photo" ? "Photo" : "Video"} · {it.recorded_on}
                </span>
              </span>
            </span>
          </li>
        ))}
      </ul>

      {/* Once something is ticked, the actions stay in reach above the phone tab bar. */}
      <div className={count ? "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:bottom-4" : ""}>
        <div className="card space-y-2 p-3 shadow-lg" aria-busy={pending}>
          <p className="text-sm font-semibold">{count ? `Change ${count} selected` : "Tick items above to change them together"}</p>
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap" role="group" aria-label="Set category">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                disabled={!count || pending}
                onClick={() => apply({ category: c }, `Tagged as ${CATEGORY_LABEL[c]}:`)}
                className={`shrink-0 rounded-full px-3 py-2 text-sm font-medium disabled:opacity-40 ${CATEGORY_CHIP[c]}`}
              >
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          <div className="-mx-3 flex items-center gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap">
            {canShare ? (
              <>
                <button type="button" disabled={!count || pending} onClick={() => apply({ shared_with_coach: true }, "Shared")} className="btn-secondary btn-sm shrink-0">
                  Share with coach
                </button>
                <button type="button" disabled={!count || pending} onClick={() => apply({ shared_with_coach: false }, "Stopped sharing")} className="btn-secondary btn-sm shrink-0">
                  Stop sharing
                </button>
              </>
            ) : null}
            <button type="button" disabled={!count || pending} onClick={() => apply({ sorted: true }, "Marked as sorted:")} className="btn-secondary btn-sm shrink-0">
              Mark sorted
            </button>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Date filmed"
              className="field mt-0 w-auto shrink-0 py-1.5"
            />
            <button
              type="button"
              disabled={!count || !date || pending}
              onClick={() => apply({ recorded_on: date }, "Set the date on")}
              className="btn-secondary btn-sm shrink-0"
            >
              Set date
            </button>
          </div>
          {message ? (
            <p role="status" className={`text-sm ${message.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>
              {message.text}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
