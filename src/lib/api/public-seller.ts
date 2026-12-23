import type { ApiError, ApiSuccess } from "@/lib/api/types"
import type { Listing } from "@/lib/types"
import { isCondition, type Condition } from "@/lib/conditions"
import { isSafeImageUrl } from "@/lib/utils"

export const PUBLIC_SELLER_SORTS = ["newest", "price_asc", "price_desc"] as const
export type PublicSellerSort = (typeof PUBLIC_SELLER_SORTS)[number]

/** Default number of active listings per page on the public seller profile. */
export const PUBLIC_SELLER_PAGE_LIMIT = 9

export interface PublicSeller {
  id: string
  name: string
  /** Stored avatar URL, or null when the seller has not set one. */
  avatar: string | null
  /** Raw city set on the seller profile, or "" when unset. */
  city: string
  /** Display location, e.g. "Dhaka, BD" or "Bangladesh". */
  location: string
  bio: string
  /** Approved public business name ("" when not set). */
  businessName?: string
  /** Approved public business description ("" when not set). */
  businessDescription?: string
  sellerStatus: "approved"
  /** ISO-8601 timestamp, or null when unavailable. */
  memberSince: string | null
  activeListings: number
}

export type PublicSellerCondition = Condition

export interface PublicSellerListing {
  id: string
  title: string
  category: string
  price: number
  currency: string
  /** Backend condition enum value; absent when unrecognised or missing. */
  condition?: PublicSellerCondition
  location: string
  image: string
  imageAlt: string
  images: string[]
  createdAt: string | null
  /** True while another buyer's pending order reserves this listing. */
  isReserved?: boolean
}

export interface PublicSellerProfileData {
  seller: PublicSeller
  listings: PublicSellerListing[]
}

export interface PublicSellerPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
}

export type PublicSellerProfileSuccess = ApiSuccess<PublicSellerProfileData> & {
  meta: PublicSellerPagination
}

export type PublicSellerProfileResponse = PublicSellerProfileSuccess | ApiError

/**
 * Calls the Next.js proxy `GET /api/sellers/[sellerId]/profile`, which forwards
 * to the public Express endpoint. Returns the raw status + parsed envelope so
 * callers can distinguish 404/error/validation without leaking internals.
 */
export async function fetchPublicSellerProfile(
  sellerId: string,
  options: { page: number; limit?: number; sort?: PublicSellerSort },
): Promise<{ status: number; body: PublicSellerProfileResponse }> {
  const params = new URLSearchParams({
    page: String(options.page),
    limit: String(options.limit ?? PUBLIC_SELLER_PAGE_LIMIT),
    sort: options.sort ?? "newest",
  })
  const res = await fetch(
    `/api/sellers/${encodeURIComponent(sellerId)}/profile?${params.toString()}`,
    { cache: "no-store" },
  )
  const body = (await res.json().catch(() => null)) as PublicSellerProfileResponse | null
  return {
    status: res.status,
    body:
      body ??
      ({
        success: false,
        message: "Request failed.",
        error: { code: "UNKNOWN_ERROR" },
      } as ApiError),
  }
}

/** Maps a public seller listing DTO to the existing ListingCard model. */
export function toListingCardModel(item: PublicSellerListing): Listing {
  const safeImages = (Array.isArray(item.images) ? item.images : []).filter(isSafeImageUrl)
  const primary = isSafeImageUrl(item.image) ? item.image : safeImages[0]
  return {
    id: item.id,
    title: item.title,
    category: item.category,
    price: item.price,
    currency: item.currency || "BDT",
    condition: isCondition(item.condition) ? item.condition : undefined,
    location: item.location || "Bangladesh",
    image: primary ?? "/listing-placeholder.svg",
    imageAlt: item.imageAlt || item.title,
    images: safeImages.length > 0 ? safeImages : undefined,
    createdAt: item.createdAt ?? undefined,
    isReserved: item.isReserved === true ? true : undefined,
  }
}
