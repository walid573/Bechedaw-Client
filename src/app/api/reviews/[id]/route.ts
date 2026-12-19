import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest(
    `/api/v1/reviews/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  )
  return NextResponse.json(body, { status })
}
