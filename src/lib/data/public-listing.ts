import type { Listing } from "@/lib/types"
import { isCondition } from "@/lib/conditions"
import { isSafeImageUrl } from "@/lib/utils"

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i
const PLACEHOLDER_IMAGE = "/listing-placeholder.svg"

export const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

export interface PublicListingRecord {
  id?: unknown
  _id?: unknown
  title?: unknown
  description?: unknown
  price?: unknown
  currency?: unknown
  condition?: unknown
  location?: unknown
  status?: unknown
  images?: unknown
  createdAt?: unknown
  category?: { name?: unknown } | null
  categoryId?: { name?: unknown; slug?: unknown } | string | null
  seller?: { name?: unknown; image?: unknown } | null
  sellerId?: { _id?: unknown; id?: unknown; name?: unknown; image?: unknown } | string | null
  isReserved?: unknown
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null
}

export function normalizePublicListing(record: PublicListingRecord): Listing | null {
  const id = asString(record.id) ?? asString(record._id)
  const title = asString(record.title)
  const price = typeof record.price === "number" && Number.isFinite(record.price) ? record.price : null

  if (!id || !title || price === null || record.status !== "active") return null

  const images = (Array.isArray(record.images) ? record.images : [])
    .map((value) => asString(value))
    .filter((value): value is string => value !== null && isSafeImageUrl(value))

  const image = images[0] ?? PLACEHOLDER_IMAGE

  const category =
    asString(record.category?.name) ??
    (typeof record.categoryId === "object" && record.categoryId !== null
      ? asString(record.categoryId.name)
      : asString(record.categoryId)) ??
    "Uncategorised"

  const categorySlug =
    typeof record.categoryId === "object" && record.categoryId !== null
      ? (asString(record.categoryId.slug) ?? undefined)
      : undefined

  // Preserve only a valid backend enum value. Missing or invalid conditions
  // stay unavailable (undefined) rather than being substituted with another
  // valid condition such as "fair".
  const conditionKey = asString(record.condition)
  const condition: Listing["condition"] = isCondition(conditionKey)
    ? conditionKey
    : undefined

  const populatedSeller =
    typeof record.sellerId === "object" && record.sellerId !== null ? record.sellerId : null
  const sellerId = populatedSeller
    ? (asString(populatedSeller._id) ?? asString(populatedSeller.id))
    : asString(record.sellerId)
  const sellerName = asString(record.seller?.name) ?? asString(populatedSeller?.name)
  const sellerImage = asString(record.seller?.image) ?? asString(populatedSeller?.image)

  return {
    id,
    title,
    category,
    price,
    currency: asString(record.currency) ?? "BDT",
    condition,
    location: asString(record.location) ?? "Bangladesh",
    image,
    imageAlt: title,
    images: images.length > 0 ? images : undefined,
    description: asString(record.description) ?? undefined,
    createdAt: asString(record.createdAt) ?? undefined,
    sellerId: sellerId ?? undefined,
    sellerName: sellerName ?? undefined,
    sellerImage: sellerImage ?? undefined,
    categorySlug,
    // Derived reservation flag from the backend's actual pending orders.
    isReserved: record.isReserved === true ? true : undefined,
  }
}

/**
 * Returns the active listing for `id`, or `null` when the id is not a database
 * id, the listing is not public, or the backend is unavailable.
 */
export async function getPublicListingById(id: string): Promise<Listing | null> {
  if (!OBJECT_ID_PATTERN.test(id)) return null

  try {
    const res = await fetch(
      `${API_BASE}/api/v1/listings/${encodeURIComponent(id)}`,
      {
        headers: { accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!res.ok) return null

    const payload = (await res.json()) as { success?: unknown; data?: unknown }
    if (
      payload.success !== true ||
      typeof payload.data !== "object" ||
      payload.data === null
    ) {
      return null
    }

    return normalizePublicListing(payload.data as PublicListingRecord)
  } catch {
    return null
  }
}

/**
 * Pagination metadata returned by the backend listings endpoint.
 */
export interface ListingsPaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
}

/**
 * Fetches a single page of active marketplace listings from
 * `GET /api/v1/listings` with all supported filters. Returns the normalized
 * listings for that page plus the backend pagination metadata. Returns an
 * empty page (never mock data) when the backend is unavailable.
 */
export interface GetPaginatedListingsParams {
  page?: number
  limit?: number
  /** One slug or several (sent as repeated `category` params). */
  category?: string | string[]
  minPrice?: number
  maxPrice?: number
  /** One condition or several (sent as repeated `condition` params). */
  condition?: string | string[]
  location?: string
  q?: string
  sort?: string
}

export interface GetPaginatedListingsResult {
  listings: Listing[]
  meta: ListingsPaginationMeta
  /**
   * Non-null when the request actually failed (backend validation error,
   * HTTP error, or network failure). Lets the UI render a real error state
   * instead of pretending zero results matched. Null on success — including
   * a successful response with zero results.
   */
  error: string | null
}

function emptyMeta(page: number, limit: number): ListingsPaginationMeta {
  return { page, limit, total: 0, totalPages: 0, hasNext: false }
}

function toStringArray(value: string | string[] | undefined): string[] {
  if (value === undefined) return []
  const values = Array.isArray(value) ? value : [value]
  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
}

export async function getPaginatedListings(
  params: GetPaginatedListingsParams = {},
): Promise<GetPaginatedListingsResult> {
  const qs = new URLSearchParams()
  const page = Math.max(1, params.page ?? 1)
  const limit = Math.min(100, Math.max(1, params.limit ?? 24))
  qs.set("page", String(page))
  qs.set("limit", String(limit))

  // Map frontend filter keys to backend query params. Multi-value filters
  // (category, condition) are sent as repeated params, matching the backend
  // schema's array handling.
  for (const category of toStringArray(params.category)) {
    qs.append("category", category)
  }
  if (params.minPrice !== undefined) qs.set("minPrice", String(params.minPrice))
  if (params.maxPrice !== undefined) qs.set("maxPrice", String(params.maxPrice))
  for (const condition of toStringArray(params.condition)) {
    qs.append("condition", condition)
  }
  if (params.location) qs.set("location", params.location)
  if (params.q) qs.set("q", params.q)
  if (params.sort) qs.set("sort", params.sort)

  try {
    const res = await fetch(
      `${API_BASE}/api/v1/listings?${qs.toString()}`,
      {
        headers: { accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!res.ok) {
      // Surface the backend's own message (e.g. validation failures such as
      // an inverted price range or unknown category slug) instead of
      // collapsing every failure into a fake empty result.
      let message: string | null = null
      try {
        const failureBody = (await res.json()) as { message?: unknown }
        message = typeof failureBody.message === "string" ? failureBody.message : null
      } catch {
        message = null
      }
      return {
        listings: [],
        meta: emptyMeta(page, limit),
        error:
          message ??
          `The listings request failed (HTTP ${res.status}). Please try again.`,
      }
    }

    const payload = (await res.json()) as {
      success?: unknown
      message?: unknown
      data?: unknown
      meta?: ListingsPaginationMeta
    }
    if (payload.success !== true || !Array.isArray(payload.data)) {
      return {
        listings: [],
        meta: emptyMeta(page, limit),
        error:
          typeof payload.message === "string"
            ? payload.message
            : "The server returned an unexpected response. Please try again.",
      }
    }

    const listings = payload.data
      .map((item) => normalizePublicListing(item as PublicListingRecord))
      .filter((item): item is Listing => item !== null)

    const backendMeta = payload.meta ?? {
      page: 1,
      limit: 24,
      total: 0,
      totalPages: 0,
      hasNext: false,
    }

    return {
      listings,
      error: null,
      meta: {
        page: backendMeta.page ?? page,
        limit: backendMeta.limit ?? limit,
        total: typeof backendMeta.total === "number" ? backendMeta.total : 0,
        totalPages:
          typeof backendMeta.totalPages === "number"
            ? backendMeta.totalPages
            : Math.max(1, Math.ceil(backendMeta.total / limit)),
        hasNext: backendMeta.hasNext ?? page < (backendMeta.totalPages ?? 0),
      },
    }
  } catch {
    return {
      listings: [],
      meta: emptyMeta(page, limit),
      error:
        "We couldn't reach the Bechedaw server. Check that the backend is running and try again.",
    }
  }
}

/**
 * Fetches active marketplace listings from `GET /api/v1/listings`.
 * Returns an empty array if the backend is unavailable so callers can
 * fall back safely.
 */
export async function getPublicListings(limit = 24): Promise<Listing[]> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/listings?limit=${encodeURIComponent(String(limit))}`,
      {
        headers: { accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!res.ok) return []

    const payload = (await res.json()) as { success?: unknown; data?: unknown }
    if (payload.success !== true || !Array.isArray(payload.data)) {
      return []
    }

    return payload.data
      .map((item) => normalizePublicListing(item as PublicListingRecord))
      .filter((item): item is Listing => item !== null)
  } catch {
    return []
  }
}

/**
 * Fetches featured active marketplace listings from `GET /api/v1/listings?featured=true`.
 * Returns an empty array if the backend is unavailable so callers can
 * fall back safely.
 */
export async function getFeaturedListings(limit = 8): Promise<Listing[]> {
  try {
    const res = await fetch(
      `${API_BASE}/api/v1/listings?featured=true&limit=${encodeURIComponent(String(limit))}`,
      {
        headers: { accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    )
    if (!res.ok) return []

    const payload = (await res.json()) as { success?: unknown; data?: unknown }
    if (payload.success !== true || !Array.isArray(payload.data)) {
      return []
    }

    return payload.data
      .map((item) => normalizePublicListing(item as PublicListingRecord))
      .filter((item): item is Listing => item !== null)
  } catch {
    return []
  }
}
