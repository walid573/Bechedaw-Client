import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { SellerOrdersData } from "@/lib/api/seller"

const ALLOWED_PARAMS = ["page", "limit", "status", "search"] as const

/**
 * `GET /api/seller/orders`
 *
 * Seller-only proxy for the Express endpoint
 * `GET /api/v1/sellers/me/orders` (server-side paginated/filtered).
 * Only allowlisted pagination/filter params are forwarded; seller scope and
 * authorization are enforced by the Express route via the server-side JWT.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of ALLOWED_PARAMS) {
    const val = searchParams.get(key)
    if (val !== null && val !== "") qs.set(key, val)
  }

  const query = qs.toString()
  const path = `/api/v1/sellers/me/orders${query ? `?${query}` : ""}`
  const { status, body } = await backendRequest<SellerOrdersData>(path)
  return NextResponse.json(body, { status })
}
