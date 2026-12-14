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
  photo = false,
  alt = "",
  comments,
  allowDownload,
  canModerate,
}: {
  clipId: string;
  src: string;
  photo?: boolean;
  alt?: string;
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
    const r = v.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) v.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const at = !photo && atMoment && video.current ? video.current.currentTime : null;
    startTransition(async () => {
      const res = await addComment(clipId, at, text);
      if (res.ok) setText("");
    });
  }

  const sorted = [...comments].sort((a, b) => (a.at_seconds ?? -1) - (b.at_seconds ?? -1));
  const seg = "min-h-10 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors sm:flex-none";

  return (
    <div className="space-y-4">
      {/* On phones the player stays pinned while you scroll through comments. */}
      <div className="sticky top-0 z-20 -mx-4 space-y-2 bg-background px-4 pt-[env(safe-area-inset-top)] pb-2 sm:static sm:mx-0 sm:px-0 sm:pt-0">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- private, short-lived signed URL
          <img
            src={src}
            alt={alt}
            onContextMenu={allowDownload ? undefined : (e) => e.preventDefault()}
            className="max-h-[60vh] w-full rounded-2xl bg-black object-contain sm:max-h-[75vh]"
          />
        ) : (
          <>
            <video
              ref={video}
              src={src}
              controls
              playsInline
              preload="metadata"
              controlsList={allowDownload ? undefined : "nodownload"}
              onContextMenu={allowDownload ? undefined : (e) => e.preventDefault()}
              className="aspect-video max-h-[45vh] w-full rounded-2xl bg-black sm:max-h-none"
            />

            <div className="flex items-center gap-2">
              <div className="flex flex-1 gap-1 rounded-xl bg-surface-2 p-1 sm:flex-none" role="group" aria-label="Playback speed">
                {RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPlaybackRate(r)}
                    aria-pressed={rate === r}
                    className={`${seg} ${rate === r ? "bg-accent text-white shadow-sm" : "text-muted hover:text-foreground"}`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
              <div className="flex gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label="Step frames">
                <button type="button" onClick={() => step(-1)} className={`${seg} text-foreground`} aria-label="Back one frame">
                  ◀︎
                </button>
                <button type="button" onClick={() => step(1)} className={`${seg} text-foreground`} aria-label="Forward one frame">
                  ▶︎
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <form onSubmit={submit} className="card space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          required
          placeholder={photo ? "Add a comment…" : "Pause where you want to comment, then type…"}
          className="field mt-0"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          {photo ? (
            <span />
          ) : (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={atMoment} onChange={(e) => setAtMoment(e.target.checked)} className="size-5 accent-accent" />
              Pin to this moment
            </label>
          )}
          <button disabled={pending || !text.trim()} className="btn-primary">
            {pending ? "Saving…" : "Comment"}
          </button>
        </div>
      </form>

      <div>
        <h2 className="section-title mb-3">
          Comments <span className="text-muted">{sorted.length}</span>
        </h2>
        <ul className="space-y-3">
          {sorted.map((c) => (
            <li key={c.id} className="card">
              <div className="flex items-center justify-between gap-2 text-xs text-muted">
                <span className="flex items-center gap-2">
                  {c.at_seconds !== null ? (
                    <button
                      type="button"
                      onClick={() => seek(c.at_seconds!)}
                      className="min-h-8 rounded-lg bg-accent-soft px-2.5 font-mono text-sm font-semibold text-accent-strong"
                      aria-label={`Jump to ${formatTime(c.at_seconds)}`}
                    >
                      ▶︎ {formatTime(c.at_seconds)}
                    </button>
                  ) : null}
                  <span className="font-medium text-foreground">{c.author}</span>
                </span>
                {c.mine || canModerate ? (
                  <form action={deleteComment}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="clip_id" value={clipId} />
                    <button className="link-danger">Delete</button>
                  </form>
                ) : null}
              </div>
              <p className="mt-2 text-sm whitespace-pre-wrap">{c.body}</p>
            </li>
          ))}
          {sorted.length === 0 ? <li className="text-sm text-muted">No comments yet.</li> : null}
        </ul>
      </div>
    </div>
  );
}
