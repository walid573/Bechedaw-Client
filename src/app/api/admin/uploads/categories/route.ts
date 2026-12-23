import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

/**
 * `POST /api/admin/uploads/categories`
 *
 * Forwards a category image (base64 data URL) to the Express backend's
 * admin-only `POST /api/v1/uploads/categories` (Cloudinary). The Cloudinary
 * credentials never reach the client; only the image data URL is forwarded.
 *
 * The body must be JSON `{ image: "data:image/...;base64,..." }` — the same
 * contract as `POST /api/uploads/listings`. (Multipart FormData is not
 * accepted: the backend validates a JSON body.)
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

  const { status, body: response } = await backendRequest<{ secure_url: string; public_id: string }>(
    "/api/v1/uploads/categories",
    { method: "POST", body: { image } },
  )

  return NextResponse.json(response, { status })
}
