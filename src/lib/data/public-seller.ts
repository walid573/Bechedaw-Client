import type {
  PublicSeller,
  PublicSellerListing,
  PublicSellerPagination,
  PublicSellerProfileData,
  PublicSellerSort,
} from "@/lib/api/public-seller"
import { isCondition } from "@/lib/conditions"

/**
 * Server-side lookup of a public seller profile through the Express API
 * (`GET /api/v1/sellers/:sellerId/profile`). Used by the public seller page
 * and the listing detail page's seller card.
 */

const API_BASE = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:5000"
).replace(/\/+$/, "")

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

export interface PublicSellerServerResult {
  status: number
  data: PublicSellerProfileData | null
  meta: PublicSellerPagination | null
  message: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function normalizeSeller(raw: unknown): PublicSeller | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== "string" || raw.id.length === 0) return null
  if (typeof raw.name !== "string" || raw.name.length === 0) return null

  return {
    id: raw.id,
    name: raw.name,
    avatar: typeof raw.avatar === "string" ? raw.avatar : null,
    city: typeof raw.city === "string" ? raw.city : "",
    location: typeof raw.location === "string" ? raw.location : "Bangladesh",
    bio: typeof raw.bio === "string" ? raw.bio : "",
    businessName: typeof raw.businessName === "string" ? raw.businessName : "",
    businessDescription:
      typeof raw.businessDescription === "string" ? raw.businessDescription : "",
    sellerStatus: "approved",
    memberSince: typeof raw.memberSince === "string" ? raw.memberSince : null,
    activeListings:
      typeof raw.activeListings === "number" && Number.isFinite(raw.activeListings)
        ? raw.activeListings
        : 0,
  }
}

function normalizeListing(raw: unknown): PublicSellerListing | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== "string" || raw.id.length === 0) return null
  if (typeof raw.title !== "string") return null

  // Keep an unrecognised/missing condition unavailable instead of substituting
  // another valid enum value.
  const condition = isCondition(raw.condition) ? raw.condition : undefined

  return {
    id: raw.id,
    title: raw.title,
    category: typeof raw.category === "string" ? raw.category : "Uncategorised",
    price:
      typeof raw.price === "number" && Number.isFinite(raw.price) ? raw.price : 0,
    currency: typeof raw.currency === "string" ? raw.currency : "BDT",
    condition,
    location: typeof raw.location === "string" ? raw.location : "Bangladesh",
    image: typeof raw.image === "string" ? raw.image : "/listing-placeholder.svg",
    imageAlt: typeof raw.imageAlt === "string" ? raw.imageAlt : raw.title,
    images: Array.isArray(raw.images)
      ? raw.images.filter((v): v is string => typeof v === "string")
      : [],
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : null,
    isReserved: raw.isReserved === true ? true : undefined,
  }
}

function normalizeMeta(
  raw: unknown,
  fallback: { page: number; limit: number },
): PublicSellerPagination {
  if (isRecord(raw)) {
    const page = typeof raw.page === "number" ? raw.page : fallback.page
    const limit = typeof raw.limit === "number" ? raw.limit : fallback.limit
    const total = typeof raw.total === "number" ? raw.total : 0
    const totalPages =
      typeof raw.totalPages === "number" ? raw.totalPages : Math.max(1, Math.ceil(total / limit))
    return {
      page,
      limit,
      total,
      totalPages,
      hasNext: typeof raw.hasNext === "boolean" ? raw.hasNext : page < totalPages,
    }
  }
  return { page: fallback.page, limit: fallback.limit, total: 0, totalPages: 1, hasNext: false }
}

export async function getPublicSellerProfileServer(
  sellerId: string,
  options: { page: number; limit: number; sort: PublicSellerSort },
): Promise<PublicSellerServerResult> {
  if (!OBJECT_ID_PATTERN.test(sellerId)) {
    return { status: 404, data: null, meta: null, message: "Seller not found" }
  }

  try {
    const params = new URLSearchParams({
      page: String(options.page),
      limit: String(options.limit),
      sort: options.sort,
    })
    const res = await fetch(
      `${API_BASE}/api/v1/sellers/${encodeURIComponent(sellerId)}/profile?${params.toString()}`,
      {
        headers: { accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      },
    )

    const payload = (await res.json().catch(() => null)) as unknown
    const message =
      isRecord(payload) && typeof payload.message === "string"
        ? payload.message
        : res.status === 404
          ? "Seller not found"
          : "We couldn't load this seller profile."

    if (res.status === 404) {
      return { status: 404, data: null, meta: null, message }
    }

    if (
      !isRecord(payload) ||
      payload.success !== true ||
      !isRecord(payload.data) ||
      !Array.isArray(payload.data.listings)
    ) {
      return { status: res.status, data: null, meta: null, message }
    }

    const seller = normalizeSeller(payload.data.seller)
    if (!seller) {
      return { status: res.status, data: null, meta: null, message }
    }

    const listings = payload.data.listings
      .map((item) => normalizeListing(item))
      .filter((item): item is PublicSellerListing => item !== null)

    return {
      status: res.status,
      data: { seller, listings },
      meta: normalizeMeta(payload.meta, { page: options.page, limit: options.limit }),
      message: "OK",
    }
  } catch {
    return {
      status: 502,
      data: null,
      meta: null,
      message: "We couldn't reach the Bechedaw server. Please try again.",
    }
  }
}
