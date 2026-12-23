import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

/**
 * Proxies `PATCH /api/v1/notifications/read-all` for the authenticated user.
 * Mirrors the sibling `unread-count` route: no request body is required (the
 * backend tolerates an empty body), and the upstream envelope and status are
 * forwarded unchanged. Notifications are always scoped to the caller's own
 * marketplace profile by the backend.
 */
export async function PATCH() {
  const { status, body } = await backendRequest<{ markedRead: number }>(
    "/api/v1/notifications/read-all",
    { method: "PATCH" },
  )
  return NextResponse.json(body, { status })
}
