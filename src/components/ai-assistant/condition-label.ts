const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
}

/**
 * Formats backend condition enum values for display only. The backend enum
 * values themselves remain unchanged.
 */
export function formatConditionLabel(condition: string): string {
  const normalized = condition.trim()
  if (!normalized) return ""
  if (CONDITION_LABELS[normalized]) return CONDITION_LABELS[normalized]
  return normalized
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}
