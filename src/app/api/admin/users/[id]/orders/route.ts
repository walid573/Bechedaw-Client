import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const ALLOWED_PARAMS = ["page", "limit"] as const

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * `GET /api/admin/users/:id/orders`
 *
 * Admin-only proxy for the Express endpoint
 * `GET /api/v1/admin/users/:id/orders`. Only pagination params are forwarded;
 * authorization is enforced by the Express route via the server-side JWT.
 */
export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of ALLOWED_PARAMS) {
    const val = searchParams.get(key)
    if (val !== null && val !== "") qs.set(key, val)
  }

  const query = qs.toString()
  const path = `/api/v1/admin/users/${encodeURIComponent(id)}/orders${
    query ? `?${query}` : ""
  }`
  const { status, body } = await backendRequest(path)
  return NextResponse.json(body, { status })
}
