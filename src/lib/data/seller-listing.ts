import type {
  SellerListingCondition,
  SellerListingDetail,
  SellerListingStatus,
} from "@/lib/api/seller"
import { backendRequest, type BackendResult } from "@/lib/api/server"
import type { ApiResponse } from "@/lib/api/types"

/**
 * Loads a single listing for the seller edit form (`GET /api/v1/listings/:id`).
 *
 * Runs only on the server. The Express endpoint returns `active` listings to
 * everyone but returns `pending` / `rejected` / `sold` listings only to their
 * owner or an admin, so the JWT forwarded by `backendRequest` is what makes
 * the owner's non-public listing readable here.
 *
 * The response is normalized into the flat shape the form needs because the
 * backend populates `categoryId` / `sellerId` for active listings and leaves
 * them as raw ObjectIds for every other status.
 */

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

interface RawListing {
  _id?: string | { toString(): string }
  id?: string
  title?: unknown
  description?: unknown
  price?: unknown
  condition?: unknown
  status?: unknown
  images?: unknown
  location?: unknown
  categoryId?: unknown
  sellerId?: unknown
  rejectionReason?: unknown
  createdAt?: unknown
  updatedAt?: unknown
}

const CONDITIONS: SellerListingCondition[] = ["new", "like_new", "good", "fair"]
const STATUSES: SellerListingStatus[] = ["active", "pending", "sold", "rejected"]

function toId(value: unknown): string {
  if (typeof value === "string") return value
  if (value && typeof value === "object") {
    const candidate = value as {
      _id?: string | { toString(): string }
      id?: string
    }
    if (candidate._id !== undefined) return String(candidate._id)
    if (candidate.id !== undefined) return String(candidate.id)
  }
  return ""
}

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === "string") {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  return ""
}

function normalizeListing(raw: unknown): SellerListingDetail | null {
  if (!raw || typeof raw !== "object") return null
  const doc = raw as RawListing

  const id = toId(doc._id ?? doc.id)
  const categoryId = toId(doc.categoryId)
  const sellerId = toId(doc.sellerId)

  if (!id || !categoryId || !sellerId) return null
  if (typeof doc.title !== "string" || typeof doc.description !== "string") return null
  if (typeof doc.price !== "number" || !Number.isFinite(doc.price)) return null

  const condition = CONDITIONS.includes(doc.condition as SellerListingCondition)
    ? (doc.condition as SellerListingCondition)
    : null
  const status = STATUSES.includes(doc.status as SellerListingStatus)
    ? (doc.status as SellerListingStatus)
    : null
  if (!condition || !status) return null

  const images = Array.isArray(doc.images)
    ? doc.images.filter((image): image is string => typeof image === "string")
    : []

  return {
    id,
    title: doc.title,
    description: doc.description,
    price: doc.price,
    currency: "BDT",
    condition,
    status,
    images,
    location: typeof doc.location === "string" && doc.location.trim() ? doc.location : null,
    categoryId,
    sellerId,
    rejectionReason:
      typeof doc.rejectionReason === "string" && doc.rejectionReason.trim()
        ? doc.rejectionReason
        : null,
    createdAt: toIso(doc.createdAt),
    updatedAt: toIso(doc.updatedAt),
  }
}

/** Returns the backend status alongside the normalized listing (or an error). */
export async function getSellerListingForEdit(
  listingId: string,
): Promise<BackendResult<SellerListingDetail>> {
  if (!OBJECT_ID_PATTERN.test(listingId)) {
    return {
      status: 400,
      body: {
        success: false,
        message: "Invalid listing ID format.",
        error: { code: "VALIDATION_ERROR" },
      },
    }
  }

  const result = await backendRequest<RawListing>(
    `/api/v1/listings/${encodeURIComponent(listingId)}`,
  )

  if (!result.body.success) {
    return {
      status: result.status,
      body: result.body as ApiResponse<SellerListingDetail>,
    }
  }

  const listing = normalizeListing(result.body.data)
  if (!listing) {
    return {
      status: 502,
      body: {
        success: false,
        message: "The listing could not be read from the server.",
        error: { code: "UPSTREAM_ERROR" },
      },
    }
  }

  return { status: result.status, body: { ...result.body, data: listing } }
}
