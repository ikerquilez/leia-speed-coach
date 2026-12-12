// The people coaching Leia, shown on /coaches. Public, professional info only:
// never put Leia's health details here (this file is in git).
//
// To add a photo, drop a square image in public/coaches/ and set `photo`
// to its path, e.g. "/coaches/alvin-harrison.jpg".

export type Coach = {
  slug: string;
  name: string;
  /** What they do for Leia, one line. */
  role: string;
  organization?: string;
  photo?: string;
  /** Letters shown when there is no photo. Defaults to initials. */
  monogram?: string;
  /** Short list of what they focus on with Leia. */
  focus: string[];
  /** A few sentences of bio. null shows "Bio coming soon". */
  bio: string | null;
  credentials: string[];
  /** How they use this app. */
  inApp: string;
  links?: { label: string; href: string }[];
};

export const COACHES: Coach[] = [
  {
    slug: "alvin-harrison",
    name: "Alvin Harrison",
    role: "Sprint coach",
    focus: ["Sprint mechanics", "Acceleration and top speed", "Clip review"],
    bio: null,
    credentials: ["Olympic sprinter"],
    inApp: "Reviews the clips shared with him and leaves comments pinned to the exact moment in the video.",
  },
  {
    slug: "la-ortho-peds-pt",
    name: "LA Orthopedic and Pediatric Physical Therapy",
    role: "Physical therapy",
    monogram: "PT",
    focus: ["Injury prevention", "Return to sport", "Strength and mobility"],
    bio: null,
    credentials: [],
    inApp: "Records findings and goals, and sets any training restrictions the coach should follow.",
  },
];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}
