import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const LIST_PARAMS = ["search", "rating", "sort", "page", "limit"] as const

/**
 * Proxies the admin review moderation list (`GET /api/v1/admin/reviews`).
 * Filtering, search, sorting, pagination and rating counts are all computed
 * by the backend aggregation.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of LIST_PARAMS) {
    const value = searchParams.get(key)
    if (value !== null && value !== "") qs.set(key, value)
  }

  const query = qs.toString()
  const path = query ? `/api/v1/admin/reviews?${query}` : "/api/v1/admin/reviews"
  const { status, body } = await backendRequest(path)
  return NextResponse.json(body, { status })
}
