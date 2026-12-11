"use client";

import { useRef, useState, useTransition } from "react";
import { addComment, deleteComment } from "../actions";
import { formatTime } from "@/lib/clips";

export type ReviewComment = {
  id: string;
  at_seconds: number | null;
  body: string;
  author: string;
  mine: boolean;
};

const RATES = [0.25, 0.5, 1];
const FRAME = 1 / 60; // one frame at 60 fps

export function ClipReview({
  clipId,
  src,
  comments,
  allowDownload,
  canModerate,
}: {
  clipId: string;
  src: string;
  comments: ReviewComment[];
  allowDownload: boolean;
  canModerate: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [rate, setRate] = useState(1);
  const [text, setText] = useState("");
  const [atMoment, setAtMoment] = useState(true);
  const [pending, startTransition] = useTransition();

  function setPlaybackRate(r: number) {
    if (video.current) video.current.playbackRate = r;
    setRate(r);
  }

  function step(dir: 1 | -1) {
    const v = video.current;
    if (!v) return;
    v.pause();
    v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + dir * FRAME));
  }

  function seek(t: number) {
    const v = video.current;
    if (!v) return;
    v.currentTime = t;
    v.pause();
    v.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const at = atMoment && video.current ? video.current.currentTime : null;
    startTransition(async () => {
      const res = await addComment(clipId, at, text);
      if (res.ok) setText("");
    });
  }

  const sorted = [...comments].sort((a, b) => (a.at_seconds ?? -1) - (b.at_seconds ?? -1));
  const btn = "rounded-md border border-neutral-300 px-3 py-1.5 text-sm dark:border-neutral-700";

  return (
    <div className="space-y-4">
      <video
        ref={video}
        src={src}
        controls
        playsInline
        preload="metadata"
        controlsList={allowDownload ? undefined : "nodownload"}
        onContextMenu={allowDownload ? undefined : (e) => e.preventDefault()}
        className="aspect-video w-full rounded-md bg-black"
      />

      <div className="flex flex-wrap items-center gap-2">
        {RATES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setPlaybackRate(r)}
            className={`${btn} ${rate === r ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" : ""}`}
          >
            {r}x
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-neutral-300 dark:bg-neutral-700" />
        <button type="button" onClick={() => step(-1)} className={btn} aria-label="Back one frame">
          ◀ frame
        </button>
        <button type="button" onClick={() => step(1)} className={btn} aria-label="Forward one frame">
          frame ▶
        </button>
      </div>

      <form onSubmit={submit} className="space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          required
          placeholder="Pause where you want to comment, then type…"
          className="w-full rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900"
        />
        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={atMoment} onChange={(e) => setAtMoment(e.target.checked)} />
            Pin to the current moment in the video
          </label>
          <button
            disabled={pending || !text.trim()}
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
          >
            {pending ? "Saving…" : "Comment"}
          </button>
        </div>
      </form>

      <ul className="space-y-3">
        {sorted.map((c) => (
          <li key={c.id} className="rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
            <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
              <span>
                {c.at_seconds !== null ? (
                  <button type="button" onClick={() => seek(c.at_seconds!)} className="mr-2 font-mono text-blue-700 underline dark:text-blue-400">
                    {formatTime(c.at_seconds)}
                  </button>
                ) : null}
                {c.author}
              </span>
              {c.mine || canModerate ? (
                <form action={deleteComment}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="clip_id" value={clipId} />
                  <button className="text-red-600 underline">Delete</button>
                </form>
              ) : null}
            </div>
            <p className="mt-1 whitespace-pre-wrap text-sm">{c.body}</p>
          </li>
        ))}
        {sorted.length === 0 ? <li className="text-sm text-neutral-500">No comments yet.</li> : null}
      </ul>
    </div>
  );
}
