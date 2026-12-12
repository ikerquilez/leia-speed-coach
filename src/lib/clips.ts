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
