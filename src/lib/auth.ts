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
