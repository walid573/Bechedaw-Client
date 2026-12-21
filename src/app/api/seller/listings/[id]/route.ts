import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { SellerListingDetail } from "@/lib/api/seller"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i
const CONDITIONS = ["new", "like_new", "good", "fair"] as const
const MAX_IMAGES = 10
const MAX_URL_LENGTH = 2048

/**
 * Proxies `PATCH /api/v1/listings/:id`.
 *
 * Only the fields the backend allowlists are forwarded: moderation fields
 * (`sellerId`, `status`, `approvedAt`, `approvedBy`, `rejectionReason`) are
 * never taken from the browser, and the owner check happens in Express.
 * The JWT is minted server-side from the Better Auth session cookie, so it
 * never reaches the client.
 */

function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false
  if (value.length === 0 || value.length > MAX_URL_LENGTH) return false
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
  } catch {
    return false
  }
}

/** Builds the allowlisted partial payload, rejecting anything unexpected. */
function buildPayload(
  body: unknown,
): { ok: true; payload: Record<string, unknown> } | { ok: false; message: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, message: "Invalid request body." }
  }

  const input = body as Record<string, unknown>
  const payload: Record<string, unknown> = {}

  if (input.title !== undefined) {
    if (typeof input.title !== "string") return { ok: false, message: "Title must be text." }
    payload.title = input.title.trim()
  }
  if (input.description !== undefined) {
    if (typeof input.description !== "string") {
      return { ok: false, message: "Description must be text." }
    }
    payload.description = input.description.trim()
  }
  if (input.price !== undefined) {
    if (typeof input.price !== "number" || !Number.isFinite(input.price)) {
      return { ok: false, message: "Price must be a number." }
    }
    payload.price = input.price
  }
  if (input.categoryId !== undefined) {
    if (typeof input.categoryId !== "string" || !OBJECT_ID_PATTERN.test(input.categoryId)) {
      return { ok: false, message: "A valid category is required." }
    }
    payload.categoryId = input.categoryId
  }
  if (input.condition !== undefined) {
    if (!CONDITIONS.includes(input.condition as (typeof CONDITIONS)[number])) {
      return { ok: false, message: "Invalid condition." }
    }
    payload.condition = input.condition
  }
  if (input.images !== undefined) {
    if (!Array.isArray(input.images) || !input.images.every(isHttpUrl)) {
      return { ok: false, message: "Images must be a list of uploaded image URLs." }
    }
    if (input.images.length > MAX_IMAGES) {
      return { ok: false, message: `A listing can have at most ${MAX_IMAGES} images.` }
    }
    payload.images = input.images
  }
  if (input.location !== undefined) {
    if (typeof input.location !== "string") {
      return { ok: false, message: "Location must be text." }
    }
    payload.location = input.location.trim()
  }

  if (Object.keys(payload).length === 0) {
    return { ok: false, message: "At least one field must be provided for update." }
  }

  return { ok: true, payload }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  if (!OBJECT_ID_PATTERN.test(id)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid listing ID format",
        error: { code: "VALIDATION_ERROR" },
      },
      { status: 400 },
    )
  }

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

  const parsed = buildPayload(body)
  if (!parsed.ok) {
    return NextResponse.json(
      { success: false, message: parsed.message, error: { code: "VALIDATION_ERROR" } },
      { status: 400 },
    )
  }

  const { status, body: response } = await backendRequest<SellerListingDetail>(
    `/api/v1/listings/${encodeURIComponent(id)}`,
    { method: "PATCH", body: parsed.payload },
  )

  return NextResponse.json(response, { status })
}
