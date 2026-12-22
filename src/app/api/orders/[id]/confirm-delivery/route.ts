import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

/**
 * Proxies the buyer's "Confirm delivery" action to
 * `POST /api/v1/orders/:id/confirm-delivery` on the Express API. The backend
 * enforces buyer ownership and the `shipped → delivered` transition.
 */
export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest(
    `/api/v1/orders/${encodeURIComponent(id)}/confirm-delivery`,
    { method: "POST" },
  )
  return NextResponse.json(body, { status })
}
