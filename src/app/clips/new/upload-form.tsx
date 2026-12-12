"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import { ANGLES, ANGLE_LABEL, isCategory, resumableEndpoint } from "@/lib/clips";
import { CategoryAndTitle } from "../clip-fields";
import { UploadIcon } from "@/components/icons";

const MAX_BYTES = 2 * 1024 * 1024 * 1024;

export function UploadForm({ athleteId, canShare }: { athleteId: string; canShare: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const file = fileRef.current?.files?.[0];
    if (!file) return setError("Pick a video first.");
    const title = String(form.get("title") || "").trim();
    const category = form.get("category");
    if (!title) return setError("Give the clip a name.");
    if (!isCategory(category)) return setError("Pick a category.");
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
        title,
        category,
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
  const field = "field";

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface px-4 py-8 text-center hover:border-accent">
        <span className="grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
          <UploadIcon className="size-6" />
        </span>
        <span className="font-semibold">{fileName ?? "Choose or record a video"}</span>
        <span className="text-xs text-muted">{fileName ? "Tap to pick a different one" : "From your camera roll or straight from the camera"}</span>
        <input
          ref={fileRef}
          type="file"
          accept="video/*"
          required
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          className="sr-only"
        />
      </label>
      <div className="card grid gap-4 sm:grid-cols-3">
        <CategoryAndTitle />
        <label className="label">
          Date filmed
          <input name="recorded_on" type="date" defaultValue={today} required className={field} />
        </label>
        <label className="label">
          Camera angle
          <select name="camera_angle" className={field} defaultValue="side">
            {ANGLES.map((a) => (
              <option key={a} value={a}>
                {ANGLE_LABEL[a]}
              </option>
            ))}
          </select>
        </label>
        <label className="label sm:col-span-3">
          Notes
          <textarea name="notes" rows={2} className={field} placeholder="What to look at, how she felt…" />
        </label>
        {canShare ? (
          <label className="flex items-center gap-3 text-sm sm:col-span-3">
            <input type="checkbox" name="share" defaultChecked className="size-5 accent-accent" /> Share with coach for review
          </label>
        ) : null}
      </div>
      <button disabled={progress !== null} className="btn-primary w-full sm:w-auto">
        {progress === null ? "Upload clip" : `Uploading… ${progress}%`}
      </button>
      {progress !== null ? (
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
          <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
