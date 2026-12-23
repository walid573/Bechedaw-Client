import { NextResponse } from "next/server"
import { backendRequest } from "@/lib/api/server"
import type { SellerListingDetail } from "@/lib/api/seller"
import { isCondition } from "@/lib/conditions"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i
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

// Listing images may be uploaded http(s) URLs (Cloudinary) or safe local
// public-asset paths (seeded/legacy listings store e.g. "/listing-books.jpg",
// served from the app's public directory). Reject protocol-relative and
// traversal paths; mirrors the backend listing image rule.
const SAFE_LOCAL_IMAGE_PATH = /^\/(?!\/)[A-Za-z0-9._~%\-/]+$/

function isListingImage(value: unknown): value is string {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_URL_LENGTH) return false
  if (SAFE_LOCAL_IMAGE_PATH.test(trimmed)) {
    return !trimmed.split("/").some((segment) => segment === ".." || segment === ".")
  }
  return isHttpUrl(trimmed)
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
    if (!isCondition(input.condition)) {
      return { ok: false, message: "Invalid condition." }
    }
    payload.condition = input.condition
  }
  if (input.images !== undefined) {
    if (!Array.isArray(input.images) || !input.images.every(isListingImage)) {
      return {
        ok: false,
        message: "Images must be uploaded image URLs or valid local asset paths.",
      }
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

/**
 * Proxies `DELETE /api/v1/listings/:id`.
 *
 * The backend enforces owner-only deletion (authenticate +
 * requireApprovedSeller + isOwner), refuses listings with any
 * order/payment/review dependency (409), and hard-deletes otherwise with a
 * 204. The body-less 204 is passed through as-is; every other status keeps
 * its JSON envelope so the UI can surface the backend's message.
 */
export async function DELETE(
  _request: Request,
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

  const { status, body: response } = await backendRequest(
    `/api/v1/listings/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  )

  if (status === 204) {
    return new NextResponse(null, { status: 204 })
  }
  return NextResponse.json(response, { status })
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
