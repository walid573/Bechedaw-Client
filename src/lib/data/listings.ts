import type { Listing } from "@/lib/types"
import { getPublicListings } from "@/lib/data/public-listing"

/**
 * Fetches active marketplace listings from the backend API. Every outcome is
 * real data: an unreachable backend or an empty result both yield an empty
 * array so callers render their empty states.
 */
export async function getListings(): Promise<Listing[]> {
  return getPublicListings(24)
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