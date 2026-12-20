import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

export async function POST(request: Request) {
  let payload: unknown = null
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid request body.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body } = await backendRequest("/api/v1/sellers/applications", {
    method: "POST",
    body: payload,
  })
  return NextResponse.json(body, { status })
}
