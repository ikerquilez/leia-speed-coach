export const SOURCES = ["pt_evaluation", "medical", "coach_assessment", "parent", "other"] as const;
export type Source = (typeof SOURCES)[number];
export const SOURCE_LABEL: Record<Source, string> = {
  pt_evaluation: "PT evaluation",
  medical: "Medical / imaging",
  coach_assessment: "Coach assessment",
  parent: "Parent note",
  other: "Other",
};

export const STATUSES = ["active", "improving", "resolved"] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = {
  active: "Active",
  improving: "Improving",
  resolved: "Resolved",
};
export const STATUS_CLASS: Record<Status, string> = {
  active: "bg-red-100 text-red-800",
  improving: "bg-amber-100 text-amber-900",
  resolved: "bg-green-100 text-green-800",
};

export const DOC_ACCEPT = ".pdf,.jpg,.jpeg,.png,.heic,.webp,.txt,.docx,.mp4,.mov";
export const DOC_MAX_BYTES = 100 * 1024 * 1024;

export function fileSize(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
