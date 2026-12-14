"use client";

import { useEffect, useRef, useState } from "react";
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
    <figure className="min-w-0 space-y-2">
      <video
        ref={videoRef}
        src={side.src}
        playsInline
        muted
        preload="metadata"
        controlsList="nodownload"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        className="aspect-[9/16] w-full rounded-xl bg-black object-contain sm:aspect-video"
      />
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
        className="w-full accent-[var(--accent)]"
      />
      <div className="flex items-center justify-between gap-2 text-xs text-muted tabular-nums">
        <span>{formatTime(time)}</span>
        <button type="button" onClick={onMarkStart} className="btn-sm btn border border-line">
          Set start {start > 0 ? `(${formatTime(start)})` : ""}
        </button>
      </div>
      <figcaption className="text-sm">
        <span className="block truncate font-medium">{side.title}</span>
        <span className="text-xs text-muted">{side.date}</span>
      </figcaption>
    </figure>
  );
}

export function CompareView({ left, right }: { left: Side; right: Side }) {
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const [rate, setRate] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [starts, setStarts] = useState<[number, number]>([0, 0]);

  const both = () => [a.current, b.current].filter((v): v is HTMLVideoElement => !!v);

  useEffect(() => {
    for (const v of both()) v.playbackRate = rate;
  }, [rate]);

  useEffect(() => {
    const vids = both();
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
  }, []);

  function playPause() {
    const vids = both();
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
    if (a.current) a.current.currentTime = starts[0];
    if (b.current) b.current.currentTime = starts[1];
    both().forEach((v) => v.pause());
    setPlaying(false);
  }

  function step(dir: 1 | -1) {
    both().forEach((v) => {
      v.pause();
      v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + dir * FRAME));
    });
    setPlaying(false);
  }

  const seg = "min-h-10 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Player side={left} videoRef={a} start={starts[0]} onMarkStart={() => setStarts(([, s1]) => [a.current?.currentTime ?? 0, s1])} />
        <Player side={right} videoRef={b} start={starts[1]} onMarkStart={() => setStarts(([s0]) => [s0, b.current?.currentTime ?? 0])} />
      </div>

      <div className="card sticky bottom-20 z-10 space-y-3 md:bottom-4">
        <div className="flex gap-2">
          <button type="button" onClick={() => step(-1)} className="btn-secondary" aria-label="Back one frame">
            ◀︎
          </button>
          <button type="button" onClick={playPause} className="btn-primary flex-1">
            {playing ? "Pause both" : "Play both"}
          </button>
          <button type="button" onClick={() => step(1)} className="btn-secondary" aria-label="Forward one frame">
            ▶︎
          </button>
        </div>
        <div className="flex gap-2">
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
        <p className="text-xs text-muted">
          Line both clips up on the same moment (for example the first step), tap Set start under each, then Play both.
        </p>
      </div>
    </div>
  );
}
