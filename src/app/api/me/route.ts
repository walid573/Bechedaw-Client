import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { BuyerMarketplaceProfile } from "@/lib/api/buyer"

export async function GET() {
  const { status, body } = await backendRequest<{ user: BuyerMarketplaceProfile }>("/api/v1/me")
  return NextResponse.json(body, { status })
}

export async function PATCH(request: Request) {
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

  const { status, body } = await backendRequest<{ user: BuyerMarketplaceProfile }>(
    "/api/v1/me",
    {
      method: "PATCH",
      body: payload,
    },
  )
  return NextResponse.json(body, { status })
}
