/**
 * Canonical list of supported cities, shared by the listing creation form,
 * homepage hero search, and browse filters so labels and ordering stay aligned.
 */
export const CITIES = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const

export type City = (typeof CITIES)[number]
