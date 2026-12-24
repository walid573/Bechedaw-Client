import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

/**
 * Proxies `GET /api/v1/notifications/unread-count` for the authenticated
 * user's unread notification count (bell badge).
 */
export async function GET() {
  const { status, body } = await backendRequest<{ unreadCount: number }>(
    "/api/v1/notifications/unread-count",
  )
  return NextResponse.json(body, { status })
}
