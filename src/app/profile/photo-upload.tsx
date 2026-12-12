"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/lib/athlete-photo";
import { setAthletePhoto } from "./actions";

const MAX_SIDE = 1200;

// Shrinks the photo to a 1200px JPEG in the browser. That also turns iPhone
// HEIC photos into something every browser can show.
async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.85),
  );
}

export function PhotoUpload({ athleteId, hasPhoto }: { athleteId: string; hasPhoto: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await toJpeg(file);
      const path = `${athleteId}/${crypto.randomUUID()}.jpg`;
      const supabase = createClient();
      const { error: upErr } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (upErr) throw upErr;
      const err = await setAthletePhoto(athleteId, path);
      if (err) throw new Error(err);
      router.refresh();
    } catch {
      setError("Couldn't upload that photo. Try a JPEG or PNG.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <label className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20">
        {busy ? "Uploading…" : hasPhoto ? "Change photo" : "Add photo"}
        <input type="file" accept="image/*" onChange={onChange} disabled={busy} className="sr-only" />
      </label>
      {error ? <span className="text-xs text-red-300">{error}</span> : null}
    </span>
  );
}
