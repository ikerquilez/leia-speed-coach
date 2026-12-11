export type Role = "admin" | "athlete" | "pt" | "coach";

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Parent (admin)",
  athlete: "Athlete",
  pt: "Physical therapist",
  coach: "Coach",
};

export const ROLE_HELP: Record<Role, string> = {
  admin: "Sees everything, invites people, shares clips with the coach.",
  athlete: "Sees her own clips, tests and check-ins.",
  pt: "Sees everything except admin settings; writes PT notes and restrictions.",
  coach: "Sees only clips shared with them and speed tests; leaves comments.",
};
