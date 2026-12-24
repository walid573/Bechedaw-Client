import { SELLER_API_ENDPOINTS, type SellerOrdersData, type SellerOrdersResponse } from "@/lib/api/seller"
import { backendFetch } from "@/lib/api/server"

/**
 * Loads one server-side page of orders placed on the signed-in seller's
 * listings from the Express API (`GET /api/v1/sellers/me/orders`). Status
 * filtering, search and pagination all happen on the backend; the response
 * envelope carries `meta` (page/limit/total/totalPages/counts/earned).
 *
 * "Confirm"/"Ship" actions call the Next route handlers under
 * `src/app/api/seller/orders/[id]/confirm|ship` which proxy to Express.
 */
export async function getSellerOrders(options: {
  page?: number
  limit?: number
  status?: string
  search?: string
} = {}): Promise<SellerOrdersResponse> {
  const params = new URLSearchParams({
    page: String(options.page ?? 1),
    limit: String(options.limit ?? 10),
  })
  if (options.status) params.set("status", options.status)
  if (options.search) params.set("search", options.search)
  return backendFetch<SellerOrdersData>(`${SELLER_API_ENDPOINTS.orders}?${params}`)
}
