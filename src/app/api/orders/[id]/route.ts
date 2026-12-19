import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { OrderDetail } from "@/lib/api/orders"

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest<OrderDetail>(
    `/api/v1/orders/${encodeURIComponent(id)}`,
  )
  return NextResponse.json(body, { status })
}
