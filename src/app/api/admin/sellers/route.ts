import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const LIST_PARAMS = ["search", "sellerStatus", "isBanned", "sort", "page", "limit"] as const

/**
 * Proxies the combined admin seller view (`GET /api/v1/admin/sellers`).
 * Seller/applicant filtering, business-name search, listing counts and
 * pagination are all computed by the backend aggregation. Mutations are not
 * proxied here on purpose - approval, rejection, bans and role changes keep
 * flowing through their existing endpoints.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of LIST_PARAMS) {
    const value = searchParams.get(key)
    if (value !== null && value !== "") qs.set(key, value)
  }

  const query = qs.toString()
  const path = query ? `/api/v1/admin/sellers?${query}` : "/api/v1/admin/sellers"
  const { status, body } = await backendRequest(path)
  return NextResponse.json(body, { status })
}
