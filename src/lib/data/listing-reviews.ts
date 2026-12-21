import type { Listing } from "@/lib/types"

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  process.env.NEXT_PUBLIC_AUTH_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

/** One public review row for a listing (safe projection, no private fields). */
export interface ListingReview {
  id: string
  rating: number
  comment: string
  createdAt: string
  reviewer: { id: string; name: string; image: string | null } | null
}

export interface ListingReviewsPage {
  reviews: ListingReview[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    averageRating: number | null
  }
}

/**
 * Fetches the public reviews for one listing from
 * `GET /api/v1/reviews?listingId=...` (newest first, whole-listing average).
 *
 * Returns `null` when the backend is unreachable so callers can hide the
 * section instead of showing fake reviews — never mock data.
 */
export async function getListingReviews(
  listingId: string,
  limit = 5,
): Promise<ListingReviewsPage | null> {
  try {
    const qs = new URLSearchParams({ listingId, limit: String(Math.min(Math.max(limit, 1), 50)) })
    const res = await fetch(`${API_BASE}/api/v1/reviews?${qs.toString()}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return null

    const payload = (await res.json()) as {
      success?: unknown
      data?: unknown
      meta?: {
        page?: unknown
        limit?: unknown
        total?: unknown
        totalPages?: unknown
        hasNext?: unknown
        averageRating?: unknown
      }
    }
    if (payload.success !== true || !Array.isArray(payload.data)) return null

    const reviews: ListingReview[] = []
    for (const row of payload.data) {
      if (!row || typeof row !== "object") continue
      const record = row as Record<string, unknown>
      const id = typeof record.id === "string" ? record.id : ""
      const rating = typeof record.rating === "number" ? record.rating : null
      if (!id || rating === null) continue
      const reviewerRecord =
        record.reviewer && typeof record.reviewer === "object"
          ? (record.reviewer as Record<string, unknown>)
          : null
      reviews.push({
        id,
        rating,
        comment: typeof record.comment === "string" ? record.comment : "",
        createdAt: typeof record.createdAt === "string" ? record.createdAt : "",
        reviewer: reviewerRecord
          ? {
              id: typeof reviewerRecord.id === "string" ? reviewerRecord.id : "",
              name:
                typeof reviewerRecord.name === "string" && reviewerRecord.name
                  ? reviewerRecord.name
                  : "Bechedaw buyer",
              image:
                typeof reviewerRecord.image === "string" && reviewerRecord.image
                  ? reviewerRecord.image
                  : null,
            }
          : null,
      })
    }

    const meta = payload.meta ?? {}
    const total = typeof meta.total === "number" ? meta.total : reviews.length
    return {
      reviews,
      meta: {
        page: typeof meta.page === "number" ? meta.page : 1,
        limit: typeof meta.limit === "number" ? meta.limit : limit,
        total,
        totalPages: typeof meta.totalPages === "number" ? meta.totalPages : 1,
        hasNext: Boolean(meta.hasNext),
        averageRating: typeof meta.averageRating === "number" ? meta.averageRating : null,
      },
    }
  } catch {
    return null
  }
}
