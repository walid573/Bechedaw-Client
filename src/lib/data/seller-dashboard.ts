import { SELLER_API_ENDPOINTS, type SellerDashboardData, type SellerDashboardResponse } from "@/lib/api/seller"
import { backendFetch } from "@/lib/api/server"

/**
 * Loads the seller Overview payload from the Express API
 * (`GET /api/v1/sellers/me/dashboard`).
 *
 * Runs on the server only: `backendFetch` reads the Better Auth session cookie
 * on the incoming request, exchanges it for a short-lived JWT and calls the
 * backend. The page re-renders dynamically on every request.
 */
export async function getSellerDashboard(): Promise<SellerDashboardResponse> {
  return backendFetch<SellerDashboardData>(SELLER_API_ENDPOINTS.dashboard)
}
