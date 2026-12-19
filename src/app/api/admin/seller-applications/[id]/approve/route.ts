import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function PATCH(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest(
    `/api/v1/admin/seller-applications/${encodeURIComponent(id)}/approve`,
    { method: "PATCH", body: {} },
  )
  return NextResponse.json(body, { status })
}
