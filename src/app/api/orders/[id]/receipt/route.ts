import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { OrderReceipt } from "@/lib/api/orders"

interface RouteContext {
  params: Promise<{ id: string }>
}

// Owning buyer only, paid orders only — the backend enforces both and returns
// the receipt data the client renders into a printable HTML download.
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest<OrderReceipt>(
    `/api/v1/orders/${encodeURIComponent(id)}/receipt`,
  )
  return NextResponse.json(body, { status })
}
