import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params
  let payload: unknown = null
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body.", error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  const { status, body } = await backendRequest(
    `/api/v1/admin/seller-applications/${encodeURIComponent(id)}/reject`,
    { method: "PATCH", body: payload },
  )
  return NextResponse.json(body, { status })
}
