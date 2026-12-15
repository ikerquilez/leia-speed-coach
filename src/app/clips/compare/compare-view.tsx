"use client";

import { createRef, useEffect, useState } from "react";
import { formatTime } from "@/lib/clips";

type Side = { title: string; date: string; src: string };

const RATES = [0.25, 0.5, 1];
const FRAME = 1 / 60;

function Player({
  side,
  videoRef,
  start,
  onMarkStart,
}: {
  side: Side;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  start: number;
  onMarkStart: () => void;
}) {
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  return (
    <figure className="min-w-0 space-y-1.5">
      <figcaption className="flex min-w-0 items-baseline gap-2 text-sm">
        <span className="truncate font-medium">{side.title}</span>
        <span className="shrink-0 text-xs text-muted">{side.date}</span>
      </figcaption>
      {/* Fixed height so stacked clips both fit on a phone screen; taller side by side on desktop. */}
      <video
        ref={videoRef}
        src={side.src}
        playsInline
        muted
        preload="metadata"
        controlsList="nodownload"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        className="h-[25svh] w-full rounded-xl bg-black object-contain md:h-[60svh]"
      />
      <div className="flex items-center gap-2 text-xs text-muted tabular-nums">
        <span className="w-10 shrink-0">{formatTime(time)}</span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.01}
          value={time}
          onChange={(e) => {
            const v = videoRef.current;
            if (!v) return;
            v.pause();
            v.currentTime = Number(e.target.value);
          }}
          aria-label={`Position in ${side.title}`}
          className="min-w-0 flex-1 accent-[var(--accent)]"
        />
        <button type="button" onClick={onMarkStart} className="btn-sm btn shrink-0 border border-line">
          Set start{start > 0 ? ` (${formatTime(start)})` : ""}
        </button>
      </div>
    </figure>
  );
}

function videosOf(refs: React.RefObject<HTMLVideoElement | null>[]) {
  return refs.map((r) => r.current).filter((v): v is HTMLVideoElement => !!v);
}

/** Columns from md up: 2 or 3 in one row; 4 as a 2×2 grid, one row on wide screens. Phones always stack. */
const GRID: Record<number, string> = {
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-2 xl:grid-cols-4",
};

export function CompareView({ sides }: { sides: Side[] }) {
  // One ref object per clip; the list of clips doesn't change while the page is open.
  const [refs] = useState(() => sides.map(() => createRef<HTMLVideoElement>()));
  const [rate, setRate] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [starts, setStarts] = useState<number[]>(() => sides.map(() => 0));

  const all = () => videosOf(refs);

  useEffect(() => {
    for (const v of videosOf(refs)) v.playbackRate = rate;
  }, [rate, refs]);

  useEffect(() => {
    const vids = videosOf(refs);
    const onPause = () => setPlaying(vids.some((v) => !v.paused));
    for (const v of vids) {
      v.addEventListener("pause", onPause);
      v.addEventListener("ended", onPause);
    }
    return () => {
      for (const v of vids) {
        v.removeEventListener("pause", onPause);
        v.removeEventListener("ended", onPause);
      }
    };
  }, [refs]);

  function playPause() {
    const vids = all();
    if (playing) {
      vids.forEach((v) => v.pause());
      setPlaying(false);
    } else {
      vids.forEach((v) => {
        v.playbackRate = rate;
        void v.play();
      });
      setPlaying(true);
    }
  }

  function restart() {
    refs.forEach((r, i) => {
      if (r.current) r.current.currentTime = starts[i] ?? 0;
    });
    all().forEach((v) => v.pause());
    setPlaying(false);
  }

  function step(dir: 1 | -1) {
    all().forEach((v) => {
      v.pause();
      v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + dir * FRAME));
    });
    setPlaying(false);
  }

  const seg = "min-h-10 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors";

  return (
    <div className="space-y-4">
      <p className="-mt-2 text-sm text-muted">
        Line the clips up on the same moment (for example the first step), tap Set start under each, then play them together.
      </p>
      <div className={`grid grid-cols-1 gap-4 ${GRID[sides.length] ?? GRID[4]}`}>
        {sides.map((side, i) => (
          <Player
            key={i}
            side={side}
            videoRef={refs[i]}
            start={starts[i] ?? 0}
            onMarkStart={() => setStarts((prev) => prev.map((s, j) => (j === i ? (refs[i].current?.currentTime ?? 0) : s)))}
          />
        ))}
      </div>

      <div className="card sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-3xl p-2 shadow-lg md:space-y-3 md:bottom-4 md:p-3">
        <div className="flex gap-2">
          <button type="button" onClick={() => step(-1)} className="btn-secondary px-3" aria-label="Back one frame">
            ◀︎
          </button>
          <button type="button" onClick={playPause} className="btn-primary flex-1 px-2">
            {playing ? (sides.length > 2 ? "Pause all" : "Pause both") : sides.length > 2 ? "Play all" : "Play both"}
          </button>
          <button type="button" onClick={() => step(1)} className="btn-secondary px-3" aria-label="Forward one frame">
            ▶︎
          </button>
          {/* Phones: speed and restart fold into this one row so the stacked clips stay visible. */}
          <button
            type="button"
            onClick={() => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length])}
            className="btn-secondary w-16 px-2 tabular-nums md:hidden"
            aria-label={`Speed ${rate}×, tap to change`}
          >
            {rate}×
          </button>
          <button type="button" onClick={restart} className="btn-secondary px-3 md:hidden" aria-label="Back to start">
            ↺
          </button>
        </div>
        <div className="hidden gap-2 md:flex">
          <div className="flex flex-1 gap-1 rounded-xl bg-surface-2 p-1" role="group" aria-label="Speed">
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                aria-pressed={rate === r}
                className={`${seg} ${rate === r ? "bg-surface text-foreground shadow-sm" : "text-muted"}`}
              >
                {r}×
              </button>
            ))}
          </div>
          <button type="button" onClick={restart} className="btn-secondary">
            Back to start
          </button>
        </div>
      </div>
    </div>
  );
}
