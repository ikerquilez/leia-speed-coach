import type { SupabaseClient } from "@supabase/supabase-js";

const THUMB_URL_SECONDS = 60 * 60;

/** Short-lived links to the preview images of the given clips, keyed by clip id. */
export async function signedThumbs(
  supabase: SupabaseClient,
  clips: { id: string; thumb_path: string | null }[],
): Promise<Map<string, string>> {
  const withThumb = clips.filter((c) => c.thumb_path);
  const urls = new Map<string, string>();
  if (!withThumb.length) return urls;
  const { data } = await supabase.storage.from("clips").createSignedUrls(
    withThumb.map((c) => c.thumb_path!),
    THUMB_URL_SECONDS,
  );
  const byPath = new Map((data ?? []).filter((d) => d.signedUrl && !d.error).map((d) => [d.path, d.signedUrl]));
  for (const c of withThumb) {
    const url = byPath.get(c.thumb_path!);
    if (url) urls.set(c.id, url);
  }
  return urls;
}
