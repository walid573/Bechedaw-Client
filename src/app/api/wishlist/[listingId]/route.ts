import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ listingId: string }>
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { listingId } = await context.params
  const { status, body } = await backendRequest(
    `/api/v1/users/me/wishlist/${encodeURIComponent(listingId)}`,
    { method: "DELETE" },
  )
  return NextResponse.json(body, { status })
}
