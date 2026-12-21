import { NextResponse } from "next/server"
import {
  AVATAR_UPLOAD_BACKEND_PATH,
  type AvatarUploadData,
} from "@/lib/api/avatar"
import { backendRequest } from "@/lib/api/server"

/**
 * `POST /api/uploads/avatar`
 *
 * Authenticated proxy for the shared Cloudinary avatar upload endpoint.
 * Accepts `{ "image": "data:image/...;base64,..." }` and forwards ONLY the
 * image data URL to the Express backend using the server-side marketplace JWT.
 * Any extra client fields (e.g. userId/authUserId) are ignored.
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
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

  const { status, body: response } = await backendRequest<AvatarUploadData>(
    AVATAR_UPLOAD_BACKEND_PATH,
    { method: "POST", body: { image } },
  )

  return NextResponse.json(response, { status })
}
