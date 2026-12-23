import type { Listing } from "@/lib/types"
import { getFeaturedListings, getPaginatedListings, getPublicListings } from "@/lib/data/public-listing"

export interface ListingsResult {
  listings: Listing[]
  /**
   * Non-null when the request actually failed (backend HTTP error, malformed
   * payload, or network failure). Lets the UI render a real error state
   * instead of pretending the backend returned zero listings. Null on
   * success — including a successful response with zero listings.
   */
  error: string | null
}

/**
 * Fetches active marketplace listings from the backend API. Every outcome is
 * real data: an unreachable backend or an empty result both yield an empty
 * array so callers render their empty states.
 */
export async function getListings(): Promise<Listing[]> {
  return getPublicListings(24)
}

/**
 * Homepage variant of `getListings` that distinguishes a genuine empty
 * result from a failed request, mirroring `getCategories`.
 */
export async function getListingsResult(limit = 24): Promise<ListingsResult> {
  const result = await getPaginatedListings({ limit })
  return { listings: result.listings, error: result.error }
}

/** Format a BDT price with the Bangladeshi taka symbol and locale separators. */
export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  })
    .format(price)
    .replace("BDT", "৳")
}

/** Fetch featured active marketplace listings (isFeatured=true). */
export { getFeaturedListings }