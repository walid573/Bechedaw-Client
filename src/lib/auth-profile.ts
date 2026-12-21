import type { AppUser, SellerStatus, UserRole } from "@/lib/types"
import type { ApiResponse } from "@/lib/api/types"

export interface MarketplaceProfile {
  id: string
  name: string
  email: string
  image: string | null
  role: UserRole
  sellerStatus: SellerStatus
}

export interface SessionUserLike {
  id: string
  name?: string | null
  email?: string | null
  image?: string | null
  emailVerified?: unknown
}

function normalizeRole(value: unknown): UserRole {
  return value === "seller" || value === "admin" ? value : "user"
}

function normalizeSellerStatus(value: unknown): SellerStatus | undefined {
  return value === "none" ||
    value === "pending" ||
    value === "approved" ||
    value === "rejected"
    ? value
    : undefined
}

/**
 * Loads the authoritative marketplace profile for the signed-in user through
 * the existing `GET /api/me` proxy (which translates the BetterAuth cookie into
 * a backend JWT server-side).
 */
export async function fetchMarketplaceProfile(): Promise<{
  ok: boolean
  status: number
  profile: MarketplaceProfile | null
}> {
  try {
    const res = await fetch("/api/me", {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    if (!res.ok) {
      return { ok: false, status: res.status, profile: null }
    }
    const body = (await res.json()) as ApiResponse<{ user: MarketplaceProfile }>
    if (!body.success || !body.data?.user) {
      return { ok: false, status: res.status, profile: null }
    }
    return { ok: true, status: res.status, profile: body.data.user }
  } catch {
    return { ok: false, status: 0, profile: null }
  }
}

/**
 * Refreshes the marketplace profile and BetterAuth session together after a
 * profile/avatar save. The session `refetch` is the existing supported
 * mechanism exposed by `authClient.useSession()`; failures are best-effort and
 * never fall back to stale session role/sellerStatus claims.
 */
export async function refreshAuthenticatedProfile(options: {
  sessionUserId: string | null
  fetchProfile?: typeof fetchMarketplaceProfile
  refetchSession?: () => Promise<unknown> | unknown
}): Promise<MarketplaceProfile | null> {
  if (!options.sessionUserId) return null
  const fetchProfile = options.fetchProfile ?? fetchMarketplaceProfile

  const [result] = await Promise.all([
    fetchProfile(),
    Promise.resolve()
      .then(() => options.refetchSession?.())
      .catch(() => null),
  ])

  return result.ok && result.profile ? result.profile : null
}

/**
 * Builds the UI auth user from the marketplace profile (canonical for role,
 * sellerStatus and avatar image). The BetterAuth session image is not used as
 * a stale fallback: if the avatar was cleared/failed to sync, the UI must show
 * the canonical marketplace value or the placeholder.
 */
export function resolveAuthenticatedUser(
  sessionUser: SessionUserLike | null | undefined,
  activeProfile: MarketplaceProfile | null,
): AppUser | null {
  if (!sessionUser || !activeProfile) return null
  const marketplaceImage =
    typeof activeProfile.image === "string" && activeProfile.image.trim().length > 0
      ? activeProfile.image.trim()
      : null

  return {
    id: activeProfile.id,
    name: activeProfile.name || sessionUser.name || "",
    email: activeProfile.email || sessionUser.email || "",
    image: marketplaceImage ?? "/avatar-demo.svg",
    role: normalizeRole(activeProfile.role),
    sellerStatus: normalizeSellerStatus(activeProfile.sellerStatus),
    emailVerified:
      typeof sessionUser.emailVerified === "boolean"
        ? sessionUser.emailVerified
        : undefined,
  }
}
