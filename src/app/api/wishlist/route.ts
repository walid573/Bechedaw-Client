import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

export async function GET() {
  const { status, body } = await backendRequest("/api/v1/users/me/wishlist")
  return NextResponse.json(body, { status })
}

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

  const { status, body } = await backendRequest("/api/v1/users/me/wishlist", {
    method: "POST",
    body: payload,
  })
  return NextResponse.json(body, { status })
}
