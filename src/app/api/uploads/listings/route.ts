import { NextResponse } from "next/server"
import {
  SELLER_API_ENDPOINTS,
  type ListingImageUploadData,
} from "@/lib/api/seller"
import { backendRequest } from "@/lib/api/server"

/**
 * `POST /api/uploads/listings`
 *
 * Forwards a single listing image (base64 data URL) to the Express backend
 * for Cloudinary upload. Each image is uploaded individually — the backend
 * accepts exactly one image per request. Cloudinary credentials are never
 * exposed to the client; only the image data URL is forwarded.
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

  const { image } = body as { image?: unknown }

  if (typeof image !== "string" || image.length === 0) {
    return NextResponse.json(
      {
        success: false,
        message: "Image data URL is required.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body: response } =
    await backendRequest<ListingImageUploadData>(
      SELLER_API_ENDPOINTS.listingImageUpload,
      { method: "POST", body: { image } },
    )

  return NextResponse.json(response, { status })
}
