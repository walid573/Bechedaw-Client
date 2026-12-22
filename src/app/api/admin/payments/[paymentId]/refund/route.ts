import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

/**
 * Admin-only proxy for `POST /api/v1/admin/payments/:paymentId/refund`.
 *
 * Forwards an empty body only — refund amount, PaymentIntent, refund id and
 * target statuses are derived server-side from the stored payment. The backend
 * enforces admin authorization, atomic claim-first processing, Stripe
 * idempotency and webhook-confirmed finalization.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ paymentId: string }> },
) {
  const { paymentId } = await params
  if (!OBJECT_ID_PATTERN.test(paymentId)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid payment ID format",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body } = await backendRequest(
    `/api/v1/admin/payments/${encodeURIComponent(paymentId)}/refund`,
    { method: "POST" },
  )
  return NextResponse.json(body, { status })
}
