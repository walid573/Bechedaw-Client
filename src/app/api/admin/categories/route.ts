import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"

const LIST_PARAMS = ["search", "sort", "page", "limit"] as const
const CREATE_FIELDS = ["name", "description", "slug"] as const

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
