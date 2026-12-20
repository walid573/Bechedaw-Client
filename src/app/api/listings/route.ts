import { NextResponse } from "next/server"
import {
  SELLER_API_ENDPOINTS,
  type CreateListingRequest,
  type CreateListingData,
} from "@/lib/api/seller"
import { backendRequest } from "@/lib/api/server"

/**
 * `POST /api/listings`
 *
 * Forwards a listing creation request to the Express backend.
 * Only the fields the backend expects are forwarded; `sellerId` and `status`
 * are server-controlled and never accepted from the client.
 */
export async function POST(request: Request) {
  let body: unknown = null
  try {
    body = await request.json()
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

  const { categoryId, title, description, price, condition, images, location } =
    body as CreateListingRequest

  // Forward only the fields the backend accepts.
  const payload: CreateListingRequest = {
    categoryId,
    title,
    description,
    price,
    condition,
    ...(images !== undefined ? { images } : {}),
    ...(location !== undefined ? { location } : {}),
  }

  const { status, body: response } =
    await backendRequest<CreateListingData>(
      SELLER_API_ENDPOINTS.listingCreate,
      { method: "POST", body: payload },
    )

  return NextResponse.json(response, { status })
}
