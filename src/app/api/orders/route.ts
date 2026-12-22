import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { OrderDetail } from "@/lib/api/orders"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  const statusParam = searchParams.get("status")
  const pageParam = searchParams.get("page")
  const limitParam = searchParams.get("limit")
  if (statusParam) qs.set("status", statusParam)
  if (pageParam) qs.set("page", pageParam)
  if (limitParam) qs.set("limit", limitParam)

  const query = qs.toString()
  const path = query ? `/api/v1/orders/me?${query}` : "/api/v1/orders/me"
  const { status, body } = await backendRequest<OrderDetail[]>(path)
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

  const listingId =
    payload && typeof payload === "object" && "listingId" in payload
      ? (payload as { listingId?: unknown }).listingId
      : undefined
  const shippingAddress =
    payload && typeof payload === "object" && "shippingAddress" in payload
      ? (payload as { shippingAddress?: unknown }).shippingAddress
      : undefined

  if (typeof listingId !== "string" || !listingId.trim()) {
    return NextResponse.json(
      {
        success: false,
        message: "A valid listingId is required.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  // The backend requires an immutable shipping-address snapshot on every
  // order. Forward it so the backend's strict schema can validate the fields
  // (amount, seller, status, etc. are still never accepted from the client).
  if (
    !shippingAddress ||
    typeof shippingAddress !== "object" ||
    Array.isArray(shippingAddress)
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "A valid shipping address is required.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body } = await backendRequest<OrderDetail>("/api/v1/orders", {
    method: "POST",
    body: {
      listingId: listingId.trim(),
      shippingAddress,
    },
  })
  return NextResponse.json(body, { status })
}
