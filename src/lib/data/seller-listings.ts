import { SELLER_API_ENDPOINTS, type SellerListingsData, type SellerListingsResponse } from "@/lib/api/seller"
import { backendFetch } from "@/lib/api/server"

/**
 * Loads every listing owned by the signed-in seller from the Express API
 * (`GET /api/v1/sellers/me/listings`), including pending / rejected / sold
 * rows that never appear publicly.
 *
 * Filtering and search happen client-side in `SellerListings`, so one request
 * with the API's maximum page size is enough for this seller's inventory.
 */
export async function getSellerListings(): Promise<SellerListingsResponse> {
  const params = new URLSearchParams({ page: "1", limit: "100" })
  return backendFetch<SellerListingsData>(`${SELLER_API_ENDPOINTS.listings}?${params}`)
}
