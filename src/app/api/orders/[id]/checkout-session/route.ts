import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { CheckoutSessionResult } from "@/lib/api/orders"

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest<CheckoutSessionResult>(
    `/api/v1/orders/${encodeURIComponent(id)}/checkout-session`,
    {
      method: "POST",
      body: {},
    },
  )
  return NextResponse.json(body, { status })
}
