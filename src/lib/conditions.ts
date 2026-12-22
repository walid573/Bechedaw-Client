/**
 * Shared listing-condition vocabulary.
 *
 * Backend enum values are canonical everywhere (API queries, payloads, DTOs):
 * `new` | `like_new` | `good` | `fair`. Display labels are derived only here
 * via `formatConditionLabel`; never store display labels as data.
 */

export const CONDITION_VALUES = ["new", "like_new", "good", "fair"] as const

export type Condition = (typeof CONDITION_VALUES)[number]

export const CONDITION_LABELS: Record<Condition, string> = {
  new: "New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
}

export interface ConditionOption {
  value: Condition
  label: string
}

/** Canonical options for create/edit/filter controls (values stay API enums). */
export const CONDITION_OPTIONS: readonly ConditionOption[] = CONDITION_VALUES.map(
  (value) => ({ value, label: CONDITION_LABELS[value] }),
)

/** Type guard for a canonical backend condition enum value. */
export function isCondition(value: unknown): value is Condition {
  return (
    typeof value === "string" &&
    (CONDITION_VALUES as readonly string[]).includes(value)
  )
}

/**
 * Formats a backend condition enum value for display. Unknown non-empty values
 * are humanised defensively (e.g. `like_new` → "Like New") instead of exposing
 * raw snake_case enum syntax.
 */
export function formatConditionLabel(condition: string | null | undefined): string {
  const normalized = (condition ?? "").trim()
  if (!normalized) return ""
  if (isCondition(normalized)) return CONDITION_LABELS[normalized]
  const lower = normalized.toLowerCase()
  if (isCondition(lower)) return CONDITION_LABELS[lower]
  return normalized
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ")
}
