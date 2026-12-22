// Demo-only password for the seeded accounts (matches
// bechedaw-server/src/scripts/seed-demo-users.ts and satisfies the
// server-enforced password policy). Never use for real accounts.
export const DEMO_PASSWORD = "Bechedaw123"

export const DEMO_ACCOUNTS = [
  { email: "buyer@bechedaw.com", name: "Tasnim Rahman", role: "user" as const, label: "Buyer" },
  { email: "seller@bechedaw.com", name: "Rafi Ahmed", role: "seller" as const, label: "Seller" },
  { email: "admin@bechedaw.com", name: "Bechedaw Admin", role: "admin" as const, label: "Admin" },
] as const

/** Onboarding intent chosen at signup. It is NOT a marketplace role. */
export type SignupIntent = "buy" | "sell"

/** Where each signup intent lands after account creation (+ optional avatar). */
export const SIGNUP_DESTINATIONS: Record<SignupIntent, string> = {
  buy: "/dashboard/buyer",
  sell: "/dashboard/buyer/become-seller",
}

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

/**
 * Authoritative client mirrors of the server password policy
 * (bechedaw-server/src/shared/validation/password.ts):
 * 8-128 characters, at least one uppercase and one lowercase letter.
 */
export const PASSWORD_RULES = [
  {
    key: "length",
    label: "8+ characters",
    test: (value: string) =>
      value.length >= PASSWORD_MIN_LENGTH && value.length <= PASSWORD_MAX_LENGTH,
  },
  {
    key: "uppercase",
    label: "1 uppercase",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    key: "lowercase",
    label: "1 lowercase",
    test: (value: string) => /[a-z]/.test(value),
  },
] as const

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

/** Returns the same user-safe messages as the server policy, or null. */
export function validatePassword(value: string): string | null {
  if (!value) return "Password is required"
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer`
  }
  if (!/[A-Z]/.test(value) || !/[a-z]/.test(value)) {
    return "Password must include at least one uppercase letter and one lowercase letter"
  }
  return null
}

export function passwordIsValid(value: string): boolean {
  return validatePassword(value) === null
}

const SAFE_NEXT_ORIGIN = "https://bechedaw.local"

/**
 * Resolves a safe post-signup destination. New accounts are always normal
 * marketplace buyers (`role: "user"`), so dashboard return paths are limited
 * to the buyer section; non-dashboard paths (e.g. `/apply-seller`) are kept.
 * Open redirects and cross-role dashboard traversal fall back to the intent's
 * default destination.
 */
export function resolvePostSignupDestination(
  rawNext: string | null | undefined,
  intent: SignupIntent,
): string {
  const fallback = SIGNUP_DESTINATIONS[intent] ?? SIGNUP_DESTINATIONS.buy
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return fallback
  }

  try {
    const parsed = new URL(rawNext, SAFE_NEXT_ORIGIN)
    if (parsed.origin !== SAFE_NEXT_ORIGIN) return fallback
    const pathname = parsed.pathname
    const isDashboardRoute =
      pathname === "/dashboard" || pathname.startsWith("/dashboard/")
    if (isDashboardRoute) {
      const inBuyerSection =
        pathname === "/dashboard/buyer" || pathname.startsWith("/dashboard/buyer/")
      if (pathname !== "/dashboard" && !inBuyerSection) return fallback
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

export function demoAccountFor(email: string) {
  const normalized = email.trim().toLowerCase()
  return DEMO_ACCOUNTS.find((account) => account.email === normalized)
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled.",
  oauth_provider_not_found:
    "Google sign-in isn't configured on the server yet. Please use email and password.",
  provider_not_found:
    "Google sign-in isn't configured on the server yet. Please use email and password.",
  account_not_linked:
    "An account with this email already exists. Sign in with your email and password, or use a different Google account.",
  unable_to_link_account:
    "An account with this email already exists. Sign in with your email and password, or use a different Google account.",
  account_already_linked_to_different_user:
    "This Google account is already linked to another Bechedaw account.",
  email_not_found:
    "Your Google account didn't share an email address. Choose a Google account with an accessible email.",
  email_not_verified:
    "Your Google account email isn't verified. Verify it with Google and try again.",
  state_not_found: "Google sign-in expired. Please try again.",
  no_code: "Google sign-in couldn't be completed. Please try again.",
  invalid_code: "Google sign-in couldn't be completed. Please try again.",
  unable_to_get_user_info:
    "We couldn't read your Google profile. Please try again.",
}

/**
 * Maps a BetterAuth OAuth callback error code (`?error=...`) to a safe,
 * user-facing message. Never displays the raw provider description.
 */
export function oauthCallbackErrorMessage(
  rawError: string | null | undefined,
): string | null {
  if (!rawError || !rawError.trim()) return null
  const code = rawError.trim().toLowerCase()
  return (
    OAUTH_ERROR_MESSAGES[code] ??
    "Google sign-in couldn't be completed. Please try again."
  )
}
