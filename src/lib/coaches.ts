// The people coaching Leia, shown on /coaches. Public, professional info only:
// never put Leia's health details here (this file is in git).
//
// To add a photo, drop a square image in public/coaches/ and set `photo`
// to its path, e.g. "/coaches/alvin-harrison.jpg".

export type CoachGroup = "coach" | "pt";

/** Sections on the Coaches page and Home, in display order. */
export const COACH_GROUPS: { id: CoachGroup; title: string; blurb: string }[] = [
  { id: "coach", title: "Coaches", blurb: "Speed, sprint mechanics and clip review." },
  {
    id: "pt",
    title: "Physical therapy",
    blurb: "Keeping her healthy: injury prevention, recovery and a safe return to full play.",
  },
];

export type Coach = {
  slug: string;
  group: CoachGroup;
  name: string;
  /** What they do for Leia, one line. */
  role: string;
  organization?: string;
  photo?: string;
  /** Optional wide action shot shown at the top of the card. */
  actionPhoto?: string;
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
    group: "coach",
    name: "Alvin Harrison",
    role: "Sprint coach",
    organization: "Head coach, D1 Training Northridge",
    photo: "/coaches/alvin-harrison.jpg",
    actionPhoto: "/coaches/alvin-harrison-running.jpg",
    focus: ["Sprint mechanics", "Acceleration and top speed", "Clip review"],
    bio:
      "Alvin Harrison is a three-time Olympic medalist in the 400 meters. He won gold with Team USA's 4×400 m relay at both the 1996 Atlanta and 2000 Sydney Olympics, and silver in the individual 400 m in Sydney. His 400 m personal best is 44.09 seconds.\n\nSince retiring from competition he has coached high-performance athletes, including leading the Dominican Republic's Olympic development program in athletics and working in NFL and NBA performance programs. He is now head coach at D1 Training Northridge.",
    credentials: [
      "Olympic gold · 4×400 m relay, Atlanta 1996",
      "Olympic gold · 4×400 m relay, Sydney 2000",
      "Olympic silver · 400 m, Sydney 2000",
      "400 m best · 44.09 s",
    ],
    inApp: "Reviews the clips shared with him and leaves comments pinned to the exact moment in the video.",
  },
  {
    slug: "evan-litchfield",
    group: "pt",
    name: "Evan Litchfield, PTA",
    role: "Physical therapist assistant",
    organization: "Strength & Posture Specialist",
    photo: "/coaches/evan-litchfield.jpg",
    focus: ["Corrective exercise", "Strength", "Posture"],
    bio:
      "Evan is a licensed physical therapist assistant and a Certified Personal Trainer of 13 years with a specialty in corrective exercise. He started out helping people get stronger and, seeing how often injuries and physical limitations stood in the way, earned multiple corrective-exercise certifications and became a Certified Posture Specialist through the Egoscue Institute before moving into physical therapy.\n\nA former collegiate and professional indoor volleyball player who has coached local club teams, he is also a proud dad to two young kids.",
    credentials: [
      "Licensed physical therapist assistant",
      "Certified Personal Trainer · 13 years",
      "Certified Posture Specialist · Egoscue Institute",
      "Former collegiate and pro volleyball player",
    ],
    inApp: "Records findings and goals, and sets any training restrictions the coach should follow.",
  },
  {
    slug: "jay-semel",
    group: "pt",
    name: "Jay Semel, PT, DPT",
    role: "Physical therapy",
    organization: "Co-founder, LA Orthopedic and Pediatric Physical Therapy",
    photo: "/coaches/jay-semel.jpg",
    focus: ["Injury prevention", "Return to sport", "Strength and mobility"],
    bio:
      "Jay co-founded LA Orthopedic and Pediatric Physical Therapy with a passion for helping children reach their full potential. A magna cum laude graduate and valedictorian of his physical therapy program, he began in the hospital setting before focusing on pediatrics.\n\nHe treats infants and children with orthopedic and neurological conditions, combining neuro-developmental treatment (NDT), manual therapy, strengthening, stretching and taping.",
    credentials: ["Doctor of Physical Therapy (DPT)", "Valedictorian, magna cum laude"],
    inApp: "Records findings and goals, and sets any training restrictions the coach should follow.",
    links: [{ label: "laoppt.com", href: "https://laoppt.com/about" }],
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
