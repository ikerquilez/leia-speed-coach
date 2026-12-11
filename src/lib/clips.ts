export const DRILLS = [
  "A-march",
  "A-skip",
  "B-skip",
  "Wall drill",
  "Acceleration 10 m",
  "Acceleration 20 m",
  "Flying 10 m",
  "Max velocity",
  "Hill sprint",
  "Practice",
  "Game",
  "Other",
] as const;

export const ANGLES = ["side", "front", "back", "diagonal", "game"] as const;
export type Angle = (typeof ANGLES)[number];

export const ANGLE_LABEL: Record<Angle, string> = {
  side: "Side",
  front: "Front",
  back: "Back",
  diagonal: "Diagonal",
  game: "Game footage",
};

export type Clip = {
  id: string;
  athlete_id: string;
  storage_path: string;
  recorded_on: string;
  drill: string | null;
  camera_angle: Angle | null;
  notes: string | null;
  shared_with_coach: boolean;
  created_at: string;
};

export function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}

// Large uploads should go to the direct storage host:
// https://<ref>.supabase.co -> https://<ref>.storage.supabase.co
export function resumableEndpoint(supabaseUrl: string) {
  const url = new URL(supabaseUrl);
  if (url.hostname.endsWith(".supabase.co") && !url.hostname.includes(".storage.")) {
    url.hostname = url.hostname.replace(/\.supabase\.co$/, ".storage.supabase.co");
  }
  return `${url.origin}/storage/v1/upload/resumable`;
}
