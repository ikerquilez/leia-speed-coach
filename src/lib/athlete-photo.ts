import type { SupabaseClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "athlete-photos";

/** Signed URL for the athlete's photo, or null if there isn't one. */
export async function athletePhotoUrl(supabase: SupabaseClient, path: string | null | undefined) {
  if (!path) return null;
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

/** "Born 2016" chip text from a birth year. */
export function ageLabel(birthYear: number | null | undefined) {
  return birthYear ? `Born ${birthYear}` : null;
}
