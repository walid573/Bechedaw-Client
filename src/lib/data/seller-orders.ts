import { SELLER_API_ENDPOINTS, type SellerOrdersData, type SellerOrdersResponse } from "@/lib/api/seller"
import { backendFetch } from "@/lib/api/server"

/**
 * Loads every order placed on the signed-in seller's listings from the
 * Express API (`GET /api/v1/sellers/me/orders`), across all statuses.
 *
 * Status filtering and search happen client-side in `SellerOrders`, and
 * "Confirm"/"Ship" actions call the Next route handlers under
 * `src/app/api/seller/orders/[id]/confirm|ship` which proxy to Express.
 */
export async function getSellerOrders(): Promise<SellerOrdersResponse> {
  const params = new URLSearchParams({ page: "1", limit: "100" })
  return backendFetch<SellerOrdersData>(`${SELLER_API_ENDPOINTS.orders}?${params}`)
}
