"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import {
  CATEGORIES,
  CATEGORY_CHIP,
  CATEGORY_LABEL,
  contentTypeOf,
  mediaTypeOf,
  resumableEndpoint,
  type Category,
  type MediaType,
} from "@/lib/clips";
import { makeThumb } from "@/lib/media-thumb";
import { UploadIcon } from "@/components/icons";

const MAX_VIDEO_BYTES = 2 * 1024 * 1024 * 1024;
const MAX_PHOTO_BYTES = 50 * 1024 * 1024;

type Status = "queued" | "uploading" | "saving" | "done" | "error";

type Item = {
  id: string;
  name: string;
  size: number;
  kind: MediaType;
  status: Status;
  progress: number;
  error?: string;
  clipId?: string;
};

// What the queue needs but the screen doesn't: the file itself and how far each step got.
type Job = {
  file: File;
  kind: MediaType;
  objectName: string;
  contentType: string;
  uploaded: boolean;
  thumbPath: string | null;
  thumbTried: boolean;
};

function localDate(d: Date) {
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

/** The day the file was filmed, when the phone tells us; otherwise today. */
function filmedOn(file: File) {
  const now = Date.now();
  const modified = file.lastModified;
  return localDate(new Date(modified && modified < now - 60_000 ? modified : now));
}

function shortDate(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatSize(bytes: number) {
  return bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`;
}

export function UploadForm({ athleteId, canShare }: { athleteId: string; canShare: boolean }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [title, setTitle] = useState("");
  const [share, setShare] = useState(false);
  const [started, setStarted] = useState(false);
  const [rejected, setRejected] = useState<string | null>(null);

  const jobs = useRef(new Map<string, Job>());
  const itemsRef = useRef<Item[]>([]);
  const settings = useRef({ category, title, share });
  const running = useRef(false);
  const wakeLock = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    settings.current = { category, title, share };
  }, [category, title, share]);

  const commit = useCallback((next: Item[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const patch = useCallback(
    (id: string, changes: Partial<Item>) => commit(itemsRef.current.map((it) => (it.id === id ? { ...it, ...changes } : it))),
    [commit],
  );

  // Phones stop uploads when the screen locks, so keep it awake while the queue runs.
  const holdScreen = useCallback(async () => {
    try {
      if (!wakeLock.current && "wakeLock" in navigator) wakeLock.current = await navigator.wakeLock.request("screen");
    } catch {
      // Not supported or refused (low battery): uploads still work with the screen on.
    }
  }, []);

  const releaseScreen = useCallback(() => {
    wakeLock.current?.release().catch(() => {});
    wakeLock.current = null;
  }, []);

  const runItem = useCallback(
    async (id: string) => {
      const job = jobs.current.get(id);
      if (!job) return;
      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return patch(id, { status: "error", error: "Your session expired. Sign in again." });

      patch(id, { status: "uploading", error: undefined });

      if (!job.thumbTried) {
        job.thumbTried = true;
        const blob = await makeThumb(job.file, job.kind);
        if (blob) {
          const thumbName = job.objectName.replace(/\.[^.]+$/, "") + ".thumb.jpg";
          const { error } = await supabase.storage.from("clips").upload(thumbName, blob, { contentType: "image/jpeg" });
          if (!error) job.thumbPath = thumbName;
        }
      }

      if (!job.uploaded) {
        try {
          await new Promise<void>((resolve, reject) => {
            const upload = new tus.Upload(job.file, {
              endpoint: resumableEndpoint(process.env.NEXT_PUBLIC_SUPABASE_URL!),
              retryDelays: [0, 3000, 5000, 10000, 20000],
              headers: { authorization: `Bearer ${token}`, "x-upsert": "false" },
              uploadDataDuringCreation: true,
              removeFingerprintOnSuccess: true,
              chunkSize: 6 * 1024 * 1024, // Supabase requires 6 MB chunks
              metadata: { bucketName: "clips", objectName: job.objectName, contentType: job.contentType, cacheControl: "3600" },
              onError: reject,
              onProgress: (sent, total) => patch(id, { progress: Math.round((sent / total) * 100) }),
              onSuccess: () => resolve(),
            });
            upload.findPreviousUploads().then((prev) => {
              if (prev.length) upload.resumeFromPreviousUpload(prev[0]);
              upload.start();
            });
          });
          job.uploaded = true;
        } catch {
          return patch(id, { status: "error", error: "Upload paused. It will pick up where it stopped." });
        }
      }

      patch(id, { status: "saving", progress: 100 });
      const s = settings.current;
      const single = itemsRef.current.length === 1;
      const customTitle = single ? s.title.trim().slice(0, 120) : "";
      const recordedOn = filmedOn(job.file);
      const base = s.category ? CATEGORY_LABEL[s.category] : job.kind === "photo" ? "Photo" : "Video";
      const { data: clip, error } = await supabase
        .from("clips")
        .insert({
          athlete_id: athleteId,
          storage_path: job.objectName,
          thumb_path: job.thumbPath,
          media_type: job.kind,
          recorded_on: recordedOn,
          title: customTitle || `${base} · ${shortDate(recordedOn)}`,
          ...(s.category ? { category: s.category } : {}),
          // Named and tagged up front means there's nothing left to sort.
          needs_review: !(s.category && customTitle),
          shared_with_coach: canShare && s.share,
        })
        .select("id")
        .single();
      if (error || !clip) return patch(id, { status: "error", error: "Uploaded, but saving its details failed." });
      patch(id, { status: "done", clipId: clip.id });
    },
    [athleteId, canShare, patch],
  );

  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    await holdScreen();
    try {
      for (;;) {
        const next = itemsRef.current.find((it) => it.status === "queued");
        if (!next) break;
        await runItem(next.id);
      }
    } finally {
      running.current = false;
      releaseScreen();
      router.refresh();
    }
  }, [holdScreen, runItem, releaseScreen, router]);

  const retryFailed = useCallback(() => {
    if (!itemsRef.current.some((it) => it.status === "error")) return;
    commit(itemsRef.current.map((it) => (it.status === "error" ? { ...it, status: "queued" as const, error: undefined } : it)));
    void pump();
  }, [commit, pump]);

  // Coming back to the app or back online: carry on without being asked.
  useEffect(() => {
    if (!started) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (running.current) {
        wakeLock.current = null; // the lock is dropped whenever the page is hidden
        void holdScreen();
      }
      retryFailed();
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (itemsRef.current.some((it) => it.status !== "done")) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", retryFailed);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", retryFailed);
      window.removeEventListener("beforeunload", onLeave);
    };
  }, [started, holdScreen, retryFailed]);

  function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const skipped: string[] = [];
    const added: Item[] = [];
    for (const file of Array.from(list)) {
      const kind = mediaTypeOf(file);
      const contentType = contentTypeOf(file);
      if (!kind || !contentType) {
        skipped.push(`${file.name} isn't a video or photo we can take`);
        continue;
      }
      if (file.size > (kind === "video" ? MAX_VIDEO_BYTES : MAX_PHOTO_BYTES)) {
        skipped.push(`${file.name} is over ${kind === "video" ? "2 GB" : "50 MB"}`);
        continue;
      }
      const id = crypto.randomUUID();
      const ext = (file.name.split(".").pop() || (kind === "video" ? "mp4" : "jpg")).toLowerCase();
      jobs.current.set(id, {
        file,
        kind,
        contentType,
        objectName: `${athleteId}/${id}.${ext}`,
        uploaded: false,
        thumbPath: null,
        thumbTried: false,
      });
      added.push({ id, name: file.name, size: file.size, kind, status: "queued", progress: 0 });
    }
    setRejected(skipped.length ? `Skipped: ${skipped.join("; ")}.` : null);
    if (!added.length) return;
    commit([...itemsRef.current, ...added]);
    if (started) void pump();
  }

  function remove(id: string) {
    jobs.current.delete(id);
    commit(itemsRef.current.filter((it) => it.id !== id));
  }

  function start() {
    setStarted(true);
    void pump();
  }

  const total = items.length;
  const done = items.filter((it) => it.status === "done");
  const failed = items.filter((it) => it.status === "error").length;
  const allDone = started && total > 0 && done.length === total;
  const single = total === 1;
  const videos = items.filter((it) => it.kind === "video").length;
  const photos = total - videos;
  const summary = [videos ? `${videos} video${videos === 1 ? "" : "s"}` : "", photos ? `${photos} photo${photos === 1 ? "" : "s"}` : ""]
    .filter(Boolean)
    .join(" and ");

  return (
    <div className="space-y-4">
      {!allDone ? (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface px-4 py-8 text-center hover:border-accent">
          <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
            <UploadIcon className="size-6" />
          </span>
          <span className="font-semibold">{total ? "Add more" : "Choose videos and photos"}</span>
          <span className="text-xs text-muted">Pick as many as you like from your camera roll, or record one now</span>
          <input
            type="file"
            accept="video/*,image/*"
            multiple
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = ""; // so the same file can be picked again after removing it
            }}
            className="sr-only"
          />
        </label>
      ) : null}
      {rejected ? <p className="text-sm text-red-600">{rejected}</p> : null}

      {total > 0 && !started ? (
        <div className="card space-y-4">
          <fieldset>
            <legend className="label mb-2">Category for {single ? "this one" : `all ${total}`}</legend>
            <div className="flex flex-wrap gap-2">
              {([null, ...CATEGORIES] as (Category | null)[]).map((c) => (
                <button
                  key={c ?? "later"}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={`rounded-full border px-3 py-2 text-sm font-medium transition-colors ${
                    category === c
                      ? c
                        ? `border-transparent ${CATEGORY_CHIP[c]}`
                        : "border-transparent bg-ink text-white dark:bg-white dark:text-ink"
                      : "border-line text-muted hover:bg-surface-2"
                  }`}
                >
                  {c ? CATEGORY_LABEL[c] : "Decide later"}
                </button>
              ))}
            </div>
          </fieldset>
          {single ? (
            <label className="label">
              Name (optional)
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="You can name it later"
                className="field"
              />
            </label>
          ) : (
            <p className="text-sm text-muted">Everything lands in To sort, where you can name and tag items together after they upload.</p>
          )}
          {canShare ? (
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="size-5 accent-accent" />
              Share {single ? "it" : "them all"} with the coach for review
            </label>
          ) : null}
        </div>
      ) : null}

      {total > 0 ? (
        <ul className="card divide-y divide-line p-0">
          {items.map((it) => (
            <li key={it.id} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{it.name}</span>
                  <span className={`block text-xs ${it.status === "error" ? "text-red-600" : "text-muted"}`}>
                    {it.kind === "photo" ? "Photo" : "Video"} · {formatSize(it.size)}
                    {it.status === "uploading" ? ` · ${it.progress}%` : ""}
                    {it.status === "saving" ? " · Saving…" : ""}
                    {it.status === "done" ? " · Uploaded" : ""}
                    {it.status === "queued" && started ? " · Waiting" : ""}
                    {it.status === "error" ? ` · ${it.error}` : ""}
                  </span>
                </span>
                {it.status === "done" && it.clipId ? (
                  <Link href={`/clips/${it.clipId}`} className="link shrink-0 text-sm">
                    Open
                  </Link>
                ) : null}
                {it.status === "queued" || it.status === "error" ? (
                  <button type="button" onClick={() => remove(it.id)} className="link-danger min-h-9 shrink-0 text-sm" aria-label={`Remove ${it.name}`}>
                    Remove
                  </button>
                ) : null}
              </div>
              {it.status === "uploading" || it.status === "saving" ? (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full bg-accent transition-all" style={{ width: `${it.progress}%` }} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {total > 0 && !started ? (
        <button type="button" onClick={start} className="btn-primary w-full sm:w-auto">
          Upload {summary}
        </button>
      ) : null}

      {started && !allDone ? (
        <div className="card space-y-2 text-sm" role="status">
          <p className="font-semibold">
            {done.length} of {total} uploaded
          </p>
          <p className="text-muted">
            Keep this screen open until it finishes. If you leave or lose signal, come back and it carries on from where it stopped.
          </p>
          {failed ? (
            <button type="button" onClick={retryFailed} className="btn-secondary btn-sm">
              Retry {failed} paused
            </button>
          ) : null}
        </div>
      ) : null}

      {allDone ? (
        <div className="card space-y-3" role="status">
          <p className="font-semibold">
            {total === 1 ? "Uploaded." : `All ${total} uploaded.`}
          </p>
          <div className="flex flex-wrap gap-2">
            {single && done[0]?.clipId ? (
              <Link href={`/clips/${done[0].clipId}`} className="btn-primary">
                Open it
              </Link>
            ) : (
              <Link href="/clips/sort" className="btn-primary">
                Name and tag them
              </Link>
            )}
            <Link href="/clips" className="btn-secondary">
              Back to clips
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
