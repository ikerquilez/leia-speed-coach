"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import { ANGLES, ANGLE_LABEL, DRILLS, resumableEndpoint } from "@/lib/clips";

const MAX_BYTES = 2 * 1024 * 1024 * 1024;

export function UploadForm({ athleteId, canShare }: { athleteId: string; canShare: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Pick a video first.");
    if (file.size > MAX_BYTES) return setError("That file is over 2 GB. Trim it on the phone first.");

    const supabase = createClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return setError("Your session expired. Sign in again.");

    const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
    const objectName = `${athleteId}/${crypto.randomUUID()}.${ext}`;
    const contentType = file.type || (ext === "mov" ? "video/quicktime" : "video/mp4");

    setProgress(0);
    try {
      await new Promise<void>((resolve, reject) => {
        const upload = new tus.Upload(file, {
          endpoint: resumableEndpoint(process.env.NEXT_PUBLIC_SUPABASE_URL!),
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: { authorization: `Bearer ${token}`, "x-upsert": "false" },
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          chunkSize: 6 * 1024 * 1024, // Supabase requires 6 MB chunks
          metadata: { bucketName: "clips", objectName, contentType, cacheControl: "3600" },
          onError: reject,
          onProgress: (sent, total) => setProgress(Math.round((sent / total) * 100)),
          onSuccess: () => resolve(),
        });
        upload.findPreviousUploads().then((prev) => {
          if (prev.length) upload.resumeFromPreviousUpload(prev[0]);
          upload.start();
        });
      });
    } catch {
      setProgress(null);
      return setError("Upload failed. Check the connection and try again; it will resume where it stopped.");
    }

    const { data: clip, error: insertError } = await supabase
      .from("clips")
      .insert({
        athlete_id: athleteId,
        storage_path: objectName,
        recorded_on: String(form.get("recorded_on")),
        drill: String(form.get("drill") || "") || null,
        camera_angle: String(form.get("camera_angle") || "") || null,
        notes: String(form.get("notes") || "") || null,
        shared_with_coach: canShare && form.get("share") === "on",
      })
      .select("id")
      .single();

    if (insertError || !clip) {
      setProgress(null);
      return setError("The video uploaded but saving its details failed. Try again.");
    }
    router.push(`/clips/${clip.id}`);
    router.refresh();
  }

  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
  const field = "mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm">
        Video
        <input ref={fileRef} type="file" accept="video/*" required className={field} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm">
          Date filmed
          <input name="recorded_on" type="date" defaultValue={today} required className={field} />
        </label>
        <label className="block text-sm">
          Drill
          <select name="drill" className={field} defaultValue="">
            <option value="">—</option>
            {DRILLS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Camera angle
          <select name="camera_angle" className={field} defaultValue="side">
            {ANGLES.map((a) => (
              <option key={a} value={a}>
                {ANGLE_LABEL[a]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm">
        Notes
        <textarea name="notes" rows={2} className={field} placeholder="What to look at, how she felt…" />
      </label>
      {canShare ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="share" defaultChecked /> Share with coach for review
        </label>
      ) : null}
      <button
        disabled={progress !== null}
        className="rounded-md bg-neutral-900 px-4 py-2 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
      >
        {progress === null ? "Upload clip" : `Uploading… ${progress}%`}
      </button>
      {progress !== null ? (
        <div className="h-2 w-full overflow-hidden rounded bg-neutral-200 dark:bg-neutral-800">
          <div className="h-full bg-neutral-900 transition-all dark:bg-white" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
