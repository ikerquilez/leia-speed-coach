import type { SupabaseClient } from "@supabase/supabase-js";
import { DOC_MAX_BYTES } from "@/lib/profile";

// Uploads files to the private documents bucket and records them.
// Returns an error message, or null when every file was saved.
export async function uploadDocuments(
  supabase: SupabaseClient,
  athleteId: string,
  files: File[],
  opts: { findingId?: string | null; shared: boolean },
): Promise<string | null> {
  for (const file of files) {
    if (file.size > DOC_MAX_BYTES) return `${file.name} is over 100 MB.`;
    const ext = (file.name.split(".").pop() || "bin").toLowerCase();
    const path = `${athleteId}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("documents")
      .upload(path, file, { contentType: file.type || undefined, upsert: false });
    if (upErr) return `Couldn't upload ${file.name}: ${upErr.message}`;
    const { error: rowErr } = await supabase.from("attachments").insert({
      athlete_id: athleteId,
      finding_id: opts.findingId ?? null,
      storage_path: path,
      file_name: file.name,
      content_type: file.type || null,
      size_bytes: file.size,
      shared_with_coach: opts.shared,
    });
    if (rowErr) return `Uploaded ${file.name} but couldn't save it.`;
  }
  return null;
}
