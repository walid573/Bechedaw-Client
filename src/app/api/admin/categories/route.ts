import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const LIST_PARAMS = ["search", "sort", "page", "limit"] as const
// `image` (uploaded Cloudinary URL) and `isActive` (public visibility toggle)
// are part of the backend create contract; dropping them silently reverted the
// admin's choices to backend defaults.
const CREATE_FIELDS = ["name", "description", "slug", "image", "isActive"] as const

/**
 * Proxies the admin category list (`GET /api/v1/admin/categories`) and
 * creation (`POST`). Search, sorting, pagination and reference counts are all
 * computed by the backend; only allowlisted fields are forwarded.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const qs = new URLSearchParams()
  for (const key of LIST_PARAMS) {
    const value = searchParams.get(key)
    if (value !== null && value !== "") qs.set(key, value)
  }

  const query = qs.toString()
  const path = query ? `/api/v1/admin/categories?${query}` : "/api/v1/admin/categories"
  const { status, body } = await backendRequest(path)
  return NextResponse.json(body, { status })
}

export async function POST(request: Request) {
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
  for (const field of CREATE_FIELDS) {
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

  if (typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json(
      { success: false, message: "Category name is required.", error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  const { status, body: response } = await backendRequest("/api/v1/admin/categories", {
    method: "POST",
    body,
  })
  return NextResponse.json(response, { status })
}
