/** @deprecated Older clips stored a drill name; new clips use title + category. */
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

// What kind of work a clip shows. Keep in sync with the clips.category check
// constraint (supabase/migrations/20261212000000_clip_categories.sql).
export const CATEGORIES = ["physical_therapy", "corrective", "drill", "personal_training", "game"] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  physical_therapy: "Physical therapy",
  corrective: "Corrective exercise",
  drill: "Drill",
  personal_training: "Personal training",
  game: "Game / practice",
};

export const CATEGORY_CHIP: Record<Category, string> = {
  physical_therapy: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  corrective: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  drill: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200",
  personal_training: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  game: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
};

// Name suggestions shown while typing a title; any name is allowed.
export const TITLE_SUGGESTIONS: Record<Category, string[]> = {
  physical_therapy: [
    "Hip flexor stretch (half kneel)",
    "Quad stretch (side-lying)",
    "Marching",
    "Dead bug",
    "Bird dog",
    "Glute bridge",
    "Side plank",
  ],
  corrective: ["Wall drill", "Pelvic tilt control", "Single-leg balance", "Foot placement (in-toeing)", "Posture check"],
  drill: ["A-march", "A-skip", "B-skip", "Acceleration 10 m", "Acceleration 20 m", "Flying 10 m", "Max velocity", "Hill sprint"],
  personal_training: ["Strength", "Plyometrics", "Conditioning", "Mobility"],
  game: ["Practice", "Game"],
};

export function isCategory(v: unknown): v is Category {
  return typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);
}

export const ANGLES = ["side", "front", "back", "diagonal", "game"] as const;
export type Angle = (typeof ANGLES)[number];

export const ANGLE_LABEL: Record<Angle, string> = {
  side: "Side",
  front: "Front",
  back: "Back",
  diagonal: "Diagonal",
  game: "Game footage",
};

export type MediaType = "video" | "photo";

export const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "heic", "heif"];

/** Photo or video, from the browser's type or (when a phone leaves it blank) the file extension. */
export function mediaTypeOf(file: { name: string; type: string }): MediaType | null {
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("image/")) return "photo";
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (PHOTO_EXTENSIONS.includes(ext)) return "photo";
  if (["mp4", "mov", "m4v", "webm"].includes(ext)) return "video";
  return null;
}

const CONTENT_TYPE: Record<string, string> = {
  mov: "video/quicktime",
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
};

/** A content type the clips bucket accepts, or null when the file isn't one we take. */
export function contentTypeOf(file: { name: string; type: string }): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (Object.values(CONTENT_TYPE).includes(file.type)) return file.type;
  return CONTENT_TYPE[ext] ?? null;
}

export type Clip = {
  id: string;
  athlete_id: string;
  storage_path: string;
  title: string;
  category: Category;
  created_by: string | null;
  recorded_on: string;
  drill: string | null;
  camera_angle: Angle | null;
  notes: string | null;
  shared_with_coach: boolean;
  created_at: string;
  media_type: MediaType;
  needs_review: boolean;
  thumb_path: string | null;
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
