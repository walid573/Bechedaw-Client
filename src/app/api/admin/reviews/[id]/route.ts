import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

/**
 * Proxies admin review removal (`DELETE /api/v1/admin/reviews/:id`).
 *
 * The moderation reason is mandatory: a blank or missing reason is rejected
 * here before the backend is ever called, and the backend re-validates it.
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!OBJECT_ID_PATTERN.test(id)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid review ID format",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  let payload: unknown = null
  try {
    payload = await request.json()
  } catch {
    payload = null
  }

  const reason =
    payload &&
    typeof payload === "object" &&
    typeof (payload as { reason?: unknown }).reason === "string"
      ? ((payload as { reason: string }).reason ?? "").trim()
      : ""

  if (reason.length < 3 || reason.length > 500) {
    return NextResponse.json(
      {
        success: false,
        message: "A moderation reason between 3 and 500 characters is required.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body: response } = await backendRequest(
    `/api/v1/admin/reviews/${encodeURIComponent(id)}`,
    { method: "DELETE", body: { reason } },
  )
  return NextResponse.json(response, { status })
}
