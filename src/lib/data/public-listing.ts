import type { Listing } from "@/lib/types"
import { isSafeImageUrl } from "@/lib/utils"

/**
 * Server-side lookup of a live (active) listing in the marketplace database
 * through the Express API (`GET /api/v1/listings/:id`).
 *
 * Used by `/listing/[id]` after the bundled demo catalogue so sellers' real
 * DB listings (whose ids are MongoDB ObjectIds) resolve on the public page.
 */

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i
const PLACEHOLDER_IMAGE = "/listing-placeholder.svg"

const CONDITION_LABELS: Record<string, Listing["condition"]> = {
  new: "Like New",
  like_new: "Like New",
  good: "Good",
  fair: "Used",
}

interface PublicListingRecord {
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
  category?: { name?: unknown } | null
  categoryId?: { name?: unknown } | string | null
  seller?: { name?: unknown; image?: unknown } | null
  sellerId?:
    | { _id?: unknown; id?: unknown; name?: unknown; image?: unknown }
    | string
    | null
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null
}

function normalizePublicListing(record: PublicListingRecord): Listing | null {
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

  const conditionKey = asString(record.condition) ?? ""
  const condition = CONDITION_LABELS[conditionKey] ?? "Used"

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
    sellerId: sellerId ?? undefined,
    sellerName: sellerName ?? undefined,
    sellerImage: sellerImage ?? undefined,
  }
}

/**
 * Returns the active listing for `id`, or `null` when the id is not a database
 * id, the listing is not public, or the backend is unavailable.
 */
export async function getPublicListingById(id: string): Promise<Listing | null> {
  if (!OBJECT_ID_PATTERN.test(id)) return null

  try {
    const res = await fetch(`${API_BASE}/api/v1/listings/${encodeURIComponent(id)}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    })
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
