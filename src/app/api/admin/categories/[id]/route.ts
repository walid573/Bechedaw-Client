import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i
// `isActive` (Active/Inactive toggle) and `image` (uploaded Cloudinary URL or
// null to clear) are part of the backend update contract; dropping them made
// every save silently preserve the previous status.
const UPDATE_FIELDS = ["name", "description", "slug", "image", "isActive"] as const

/**
 * Proxies admin category updates (`PATCH`) and reference-safe deletion
 * (`DELETE`) against `/api/v1/admin/categories/:id`. Only allowlisted fields
 * are forwarded; the backend enforces uniqueness, ownership of the action and
 * the 409 that protects referenced categories.
 */

function objectIdResponse() {
  return NextResponse.json(
    {
      success: false,
      message: "Invalid category ID format",
      error: { code: "VALIDATION_ERROR" },
    },
    { status: 400 },
  )
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!OBJECT_ID_PATTERN.test(id)) return objectIdResponse()

  let payload: unknown = null
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request body.", error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json(
      { success: false, message: "Invalid request body.", error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  const input = payload as Record<string, unknown>
  const body: Record<string, unknown> = {}
  for (const field of UPDATE_FIELDS) {
    if (input[field] !== undefined) body[field] = input[field]
  }
  // Type-guard the non-string fields so a malformed value cannot reach the
  // backend's strict Zod schema as the wrong type.
  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return NextResponse.json(
      { success: false, message: "isActive must be a boolean.", error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }
  if (
    body.image !== undefined &&
    body.image !== null &&
    typeof body.image !== "string"
  ) {
    return NextResponse.json(
      { success: false, message: "image must be a URL string or null.", error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  if (Object.keys(body).length === 0) {
    return NextResponse.json(
      {
        success: false,
        message: "At least one field must be provided for update.",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

  const { status, body: response } = await backendRequest(
    `/api/v1/admin/categories/${encodeURIComponent(id)}`,
    { method: "PATCH", body },
  )
  return NextResponse.json(response, { status })
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!OBJECT_ID_PATTERN.test(id)) return objectIdResponse()

  const { status, body: response } = await backendRequest(
    `/api/v1/admin/categories/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  )
  return NextResponse.json(response, { status })
}
