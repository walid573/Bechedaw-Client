import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params
  const { status, body } = await backendRequest(`/api/v1/admin/users/${encodeURIComponent(id)}`)
  return NextResponse.json(body, { status })
}
