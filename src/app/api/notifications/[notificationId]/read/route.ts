import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

/**
 * Proxies `PATCH /api/v1/notifications/:notificationId/read` to mark a single
 * notification as read for the authenticated user.
 */
export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ notificationId: string }> },
) {
  const { notificationId } = await params
  const { status, body } = await backendRequest<{
    notificationId: string
    isRead: boolean
  }>(`/api/v1/notifications/${notificationId}/read`, {
    method: "PATCH",
  })
  return NextResponse.json(body, { status })
}
