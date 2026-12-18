import type { AppUser, UserRole } from "@/lib/types"

export const DEMO_PASSWORD = "bechedaw123"

export const DEMO_ACCOUNTS = [
  { email: "buyer@bechedaw.com", name: "Tasnim Rahman", role: "user" as const, label: "Buyer" },
  { email: "seller@bechedaw.com", name: "Rafi Ahmed", role: "seller" as const, label: "Seller" },
  { email: "admin@bechedaw.com", name: "Bechedaw Admin", role: "admin" as const, label: "Admin" },
] as const

export const PASSWORD_RULES = [
  { label: "8+ chars", test: (value: string) => value.length >= 8 },
  { label: "1 uppercase", test: (value: string) => /[A-Z]/.test(value) },
  { label: "1 number", test: (value: string) => /[0-9]/.test(value) },
] as const

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function passwordIsValid(value: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(value))
}

export function demoAccountFor(email: string) {
  const normalized = email.trim().toLowerCase()
  return DEMO_ACCOUNTS.find((account) => account.email === normalized)
}

export function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? ""
  const words = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  return words.join(" ") || "Bechedaw Member"
}

export function createUser(input: { name: string; email: string; role?: UserRole }): AppUser {
  const email = input.email.trim().toLowerCase()
  return {
    id: `usr-${email.replace(/[^a-z0-9]+/g, "-")}`,
    name: input.name.trim(),
    email,
    image: "/avatar-demo.svg",
    role: input.role ?? "user",
  }
}

export function isAppUser(value: unknown): value is AppUser {
  if (!value || typeof value !== "object") return false
  const candidate = value as Record<string, unknown>
  const roles: UserRole[] = ["user", "seller", "admin"]
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.email === "string" &&
    typeof candidate.image === "string" &&
    typeof candidate.role === "string" &&
    roles.includes(candidate.role as UserRole)
  )
}
