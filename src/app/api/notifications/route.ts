import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { Notification } from "@/lib/types"

const LIST_PARAMS = ["limit"] as const

/**
 * Proxies the authenticated user's notifications to the Express backend
 * (`GET/PATCH /api/v1/notifications`). Better Auth session cookies are
 * forwarded by `backendRequest` via a short-lived backend JWT.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  const limitParam = searchParams.get("limit")
  if (limitParam) qs.set("limit", limitParam)

  const query = qs.toString()
  const path = query ? `/api/v1/notifications?${query}` : "/api/v1/notifications"
  const { status, body } = await backendRequest<Notification[]>(path)
  return NextResponse.json(body, { status })
}

export async function PATCH(request: Request) {
  const { searchParams } = new URL(request.url)
  // Only /read-all is supported here; individual mark-read lives under
  // /notifications/[notificationId]/read.
  const readAll = searchParams.get("read-all") === "1"
  if (!readAll) {
    return NextResponse.json(
      {
        success: false,
        message: "Use PATCH /api/notifications/[notificationId]/read for a single notification.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  let payload: unknown = null
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid request body.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body } = await backendRequest<{ markedRead: number }>(
    "/api/v1/notifications/read-all",
    { method: "PATCH", body: payload },
  )
  return NextResponse.json(body, { status })
}
