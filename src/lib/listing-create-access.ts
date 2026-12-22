import type { BuyerMarketplaceProfile } from "@/lib/api/buyer"

/** Destination used after sign-in to resume the interrupted listing creation. */
export const LISTING_CREATE_PATH = "/listing/create"

/** Public seller onboarding / application-status page. */
export const APPLY_SELLER_PATH = "/apply-seller"

export type ListingCreateAccess =
  | { allowed: true }
  | { allowed: false; redirectTo: string }

/**
 * Server-authoritative route-guard decision for `/listing/create`.
 *
 * Mirrors the backend `requireApprovedSeller` policy: listing creation is
 * permitted only for marketplace profiles with `role === "seller"` and
 * `sellerStatus === "approved"`. Administrators and all other account states
 * are not granted listing-creation access on the frontend.
 *
 * - No resolved profile (guest / expired session): send to sign-in with the
 *   existing safe `next` return-path convention.
 * - Signed-in but not an approved seller (buyer, pending/rejected applicant,
 *   admin, or any other role/status): send to `/apply-seller`, which renders
 *   the existing application/status flow and never offers the listing form.
 */
export function resolveListingCreateAccess(
  profile: Pick<BuyerMarketplaceProfile, "role" | "sellerStatus"> | null | undefined,
): ListingCreateAccess {
  if (!profile) {
    return {
      allowed: false,
      redirectTo: `/signin?next=${LISTING_CREATE_PATH}`,
    }
  }

  const isApprovedSeller =
    profile.role === "seller" && profile.sellerStatus === "approved"

  if (!isApprovedSeller) {
    return { allowed: false, redirectTo: APPLY_SELLER_PATH }
  }

  return { allowed: true }
}
