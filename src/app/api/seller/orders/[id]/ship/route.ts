import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { ShippedOrder } from "@/lib/api/seller"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

/**
 * Proxies "Mark as shipped" from the seller Orders page to
 * `POST /api/v1/orders/:id/ship` on the Express API.
 *
 * The JWT is obtained server-side from the Better Auth session cookie, so the
 * token never reaches the browser. The backend enforces that only the seller
 * who owns the order can ship it, and only while it is `confirmed`.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  if (!OBJECT_ID_PATTERN.test(id)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid order ID format",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body } = await backendRequest<ShippedOrder>(
    `/api/v1/orders/${encodeURIComponent(id)}/ship`,
    { method: "POST" },
  )

  return NextResponse.json(body, { status })
}
