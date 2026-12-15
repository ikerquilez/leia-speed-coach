"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ANGLE_LABEL, type Angle, type Category, type MediaType } from "@/lib/clips";
import { CategoryChip } from "@/components/category-chip";
import { ChatIcon, ChevronRight } from "@/components/icons";
import { ClipThumb } from "@/components/clip-thumb";
import { MAX_COMPARE } from "./compare/limits";

export type ListClip = {
  id: string;
  title: string;
  category: Category;
  recorded_on: string;
  camera_angle: Angle | null;
  shared_with_coach: boolean;
  media_type: MediaType;
  needs_review: boolean;
  comments: number;
  thumb: string | null;
};

export function ClipList({ clips, isCoach }: { clips: ListClip[]; isCoach: boolean }) {
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  // Kept in tap order so the first clip picked shows first in the comparison.
  const [picked, setPicked] = useState<string[]>([]);
  const videos = clips.filter((c) => c.media_type === "video").length;
  const full = picked.length >= MAX_COMPARE;

  function toggle(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= MAX_COMPARE ? prev : [...prev, id]));
  }

  function stop() {
    setSelecting(false);
    setPicked([]);
  }

  return (
    <div className="space-y-3">
      {videos >= 2 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {selecting
              ? `Pick 2 to ${MAX_COMPARE} videos to watch together.`
              : "Watch two or more videos together, frame by frame."}
          </p>
          <button
            type="button"
            onClick={selecting ? stop : () => setSelecting(true)}
            className="btn-secondary btn-sm shrink-0"
            aria-pressed={selecting}
          >
            {selecting ? "Cancel" : "Compare clips"}
          </button>
        </div>
      ) : null}

      <ul className="card divide-y divide-line p-0">
        {clips.map((c) => {
          const meta = (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.title}</span>
                <span className="block text-xs text-muted">
                  {c.media_type === "photo" ? "Photo · " : ""}
                  {c.recorded_on}
                  {c.camera_angle ? ` · ${ANGLE_LABEL[c.camera_angle]}` : ""}
                </span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {c.needs_review && !isCoach ? (
                    <span className="chip bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">To sort</span>
                  ) : (
                    <CategoryChip category={c.category} />
                  )}
                  {!isCoach && c.shared_with_coach ? <span className="chip-shared">Shared with coach</span> : null}
                </span>
              </span>
            </>
          );

          if (!selecting) {
            return (
              <li key={c.id}>
                <Link href={`/clips/${c.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 hover:bg-surface-2">
                  <ClipThumb src={c.thumb ?? undefined} photo={c.media_type === "photo"} />
                  {meta}
                  <span className="flex shrink-0 items-center gap-1 text-xs text-muted" aria-label={`${c.comments} comments`}>
                    <ChatIcon className="size-4" />
                    {c.comments}
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted" />
                </Link>
              </li>
            );
          }

          const order = picked.indexOf(c.id);
          const on = order >= 0;
          const photo = c.media_type === "photo";
          const disabled = photo || (full && !on);
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => toggle(c.id)}
                disabled={disabled}
                aria-pressed={on}
                className={`flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors disabled:opacity-45 ${
                  on ? "bg-accent-soft/40" : "hover:bg-surface-2"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-6 shrink-0 place-items-center rounded-full border-2 text-xs font-bold tabular-nums ${
                    on ? "border-accent bg-accent text-white" : "border-line"
                  }`}
                >
                  {on ? order + 1 : ""}
                </span>
                <ClipThumb src={c.thumb ?? undefined} photo={photo} />
                {meta}
                {photo ? <span className="shrink-0 text-xs text-muted">Videos only</span> : null}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Stays in reach above the phone tab bar while picking. */}
      {selecting ? (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:bottom-4">
          <div className="card flex items-center gap-3 p-3 shadow-lg">
            <p className="min-w-0 flex-1 text-sm font-semibold">
              {picked.length === 0
                ? "Tap videos to pick them"
                : `${picked.length} picked${full ? " (max)" : picked.length === 1 ? ", pick one more" : ""}`}
            </p>
            <button type="button" onClick={stop} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              disabled={picked.length < 2}
              onClick={() => router.push(`/clips/compare?ids=${picked.join(",")}`)}
              className="btn-primary"
            >
              Compare{picked.length >= 2 ? ` ${picked.length}` : ""}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
