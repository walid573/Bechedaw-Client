import { CONDITION_VALUES, type Condition } from "@/lib/conditions"
import type { ApiResponse } from "@/lib/api/types"
import type { PaymentStatus, ShippingAddressDto } from "@/lib/api/orders"

export type { PaymentStatus, ShippingAddressDto }

/**
 * Seller dashboard API contract and receiving types.
 *
 * Implemented by bechedaw-server:
 *   GET  /api/v1/sellers/me/dashboard
 *   GET  /api/v1/sellers/me/listings?status=&page=&limit=
 *   GET  /api/v1/sellers/me/orders?status=&page=&limit=
 *   POST /api/v1/orders/:id/confirm
 *   POST /api/v1/orders/:id/ship
 *   POST /api/v1/orders/:id/confirm-delivery (buyer)
 *
 * `src/lib/data/seller-*.ts` call these through the server-side bridge in
 * `src/lib/api/server.ts` and return the envelope unchanged.
 */
export const SELLER_API_ENDPOINTS = {
  dashboard: "/api/v1/sellers/me/dashboard",
  /** Query params per docs: `status`, `page`, `limit`. */
  listings: "/api/v1/sellers/me/listings",
  orders: "/api/v1/sellers/me/orders",
  profile: "/api/v1/sellers/me/profile",
  avatarUpload: "/api/v1/uploads/avatars",
  listingCreate: "/api/v1/listings",
  listingImageUpload: "/api/v1/uploads/listings",
  categories: "/api/v1/categories",
} as const

/* -------------------------------------------------------------------------- */
/* Profile                                                                     */
/* -------------------------------------------------------------------------- */

export interface SellerProfile {
  id: string
  name: string
  email: string
  phone: string
  /** City stored on the profile, e.g. "Dhaka". */
  city: string
  /** Short bio shown on the marketplace profile. */
  bio: string
  /** Approved business name (editable after approval). */
  businessName?: string
  /** Approved business description (editable after approval). */
  businessDescription?: string
  /** Display location, e.g. "Dhaka, BD". */
  location: string
  avatar: string
  memberSince?: string
  sellerStatus?: "none" | "pending" | "approved" | "rejected"
  accountStatus?: "active" | "banned"
  language?: "en" | "bn"
  currency?: "BDT" | "USD"
}

/** Editable fields for `PATCH /api/v1/sellers/me/profile`. */
export interface SellerProfileUpdate {
  name?: string
  phone?: string
  city?: string
  bio?: string
  businessName?: string
  businessDescription?: string
  language?: "en" | "bn"
  currency?: "BDT" | "USD"
  /** Empty string clears the custom avatar. */
  image?: string
}

export interface SellerProfileData {
  profile: SellerProfile
}

export type SellerProfileResponse = ApiResponse<SellerProfileData>

/** Returned by `POST /api/v1/uploads/avatars`. */
export interface AvatarUploadData {
  /** Root-relative path served by the backend. */
  path: string
  /** Absolute URL suitable for storing as the profile image. */
  url: string
}

export type AvatarUploadResponse = ApiResponse<AvatarUploadData>

/**
 * Calls the existing Next.js seller profile proxy (`PATCH /api/seller/profile`)
 * which forwards to `PATCH /api/v1/sellers/me/profile`. Returns raw status and
 * parsed envelope so callers can distinguish validation/auth/provider errors.
 */
export async function updateSellerProfile(
  payload: SellerProfileUpdate,
): Promise<{ status: number; body: SellerProfileResponse }> {
  const res = await fetch("/api/seller/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  })
  const body = (await res.json().catch(() => null)) as SellerProfileResponse | null
  return {
    status: res.status,
    body:
      body ??
      ({
        success: false,
        message: "Failed to update profile.",
        error: { code: "UNKNOWN_ERROR" },
      } as SellerProfileResponse),
  }
}

/* -------------------------------------------------------------------------- */
/* KPIs                                                                        */
/* -------------------------------------------------------------------------- */

export type SellerKpiIcon =
  | "listings"
  | "active"
  | "pending"
  | "sold"
  | "orders"
  | "revenue"
  | "shipments"

export interface SellerKpi {
  id:
    | "total"
    | "active"
    | "pending"
    | "sold"
    | "ordersReceived"
    | "salesRevenue"
    | "pendingShipments"
  label: string
  value: number
  icon: SellerKpiIcon
}

/* -------------------------------------------------------------------------- */
/* Sales overview                                                              */
/* -------------------------------------------------------------------------- */

export interface SalesOverviewPoint {
  /** Short month label shown on the x-axis, e.g. "Jul". */
  month: string
  /** Revenue for the month in the smallest major currency unit (BDT). */
  revenue: number
}

export interface SellerSalesOverview {
  currency: "BDT"
  /** True while the chart is powered by sample values rather than real orders. */
  isSampleData: boolean
  points: SalesOverviewPoint[]
}

/* -------------------------------------------------------------------------- */
/* Recent orders                                                               */
/* -------------------------------------------------------------------------- */

/** Matches the `orders.status` lifecycle enum in bechedaw-server/src/models/order.ts. */
export const SELLER_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const

export type SellerOrderStatus = (typeof SELLER_ORDER_STATUSES)[number]

export interface SellerOrder {
  id: string
  /** Human-readable order number, e.g. "ORD-8421". */
  orderNumber: string
  itemTitle: string
  amount: number
  currency: "BDT"
  status: SellerOrderStatus
  /** ISO-8601 timestamp. */
  placedAt: string
}

/* -------------------------------------------------------------------------- */
/* Recent listings                                                             */
/* -------------------------------------------------------------------------- */

/** Matches the `listings.status` enum in bechedaw-server/src/models/listing.ts. */
export const SELLER_LISTING_STATUSES = [
  "active",
  "pending",
  "sold",
  "rejected",
  "removed",
] as const

export type SellerListingStatus = (typeof SELLER_LISTING_STATUSES)[number]

export interface SellerListingSummary {
  id: string
  title: string
  price: number
  currency: "BDT"
  status: SellerListingStatus
  image: string
  imageAlt: string
}

/* -------------------------------------------------------------------------- */
/* My Listings page                                                            */
/* -------------------------------------------------------------------------- */

/** Matches the `listings.condition` enum in bechedaw-server/src/models/listing.ts. */
export const SELLER_LISTING_CONDITIONS = CONDITION_VALUES

export type SellerListingCondition = Condition

/**
 * Full seller-owned listing row, as returned by `GET /sellers/me/listings`
 * (project-docs/04-API-DOCUMENTATION.md). Includes non-public statuses
 * (pending / rejected / sold) that never appear in public browse responses.
 */
export interface SellerListing {
  id: string
  /** Public slug for `/listing/[id]`; only set while the listing is live. */
  publicId: string | null
  title: string
  category: string
  condition: SellerListingCondition
  price: number
  currency: "BDT"
  status: SellerListingStatus
  image: string
  imageAlt: string
  location: string | null
  /** Server-recorded public detail-page views. */
  views?: number
  /** ISO-8601 timestamp. */
  createdAt: string
  /** Present when an admin rejected the listing. */
  rejectionReason?: string | null
}

export interface SellerListingsData {
  profile: SellerProfile
  listings: SellerListing[]
}

export type SellerListingsResponse = ApiResponse<SellerListingsData>

/* -------------------------------------------------------------------------- */
/* Orders page                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Full order row returned by `GET /sellers/me/orders`: the order snapshot plus
 * the listing and buyer it belongs to. Includes every status.
 */
export interface SellerOrderRow {
  id: string
  /** Human-readable order number, e.g. "ORD-8421". */
  orderNumber: string
  status: SellerOrderStatus
  /** Separate payment lifecycle state (null until a payment attempt exists). */
  paymentStatus: PaymentStatus | null
  /** Snapshot address for fulfilling this order (owning seller only). */
  shippingAddress: ShippingAddressDto | null
  amount: number
  currency: "BDT"
  /** ISO-8601 timestamp. */
  placedAt: string
  paidAt: string | null
  confirmedAt: string | null
  shippedAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  listing: {
    id: string
    title: string
    category: string | null
    image: string
    imageAlt: string
    /** Public `/listing/[id]` slug while the listing is live; otherwise null. */
    publicId: string | null
  }
  buyer: {
    id: string
    name: string
  }
}

export interface SellerOrdersData {
  profile: SellerProfile
  orders: SellerOrderRow[]
}

export type SellerOrdersResponse = ApiResponse<SellerOrdersData>

/**
 * Pagination meta returned by `GET /sellers/me/orders`: page window over the
 * status/search-filtered set (`total`/`totalPages`) plus unfiltered status
 * counts and earned total used by the summary cards and filter tabs.
 */
export interface SellerOrdersMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  counts: Record<SellerOrderStatus, number>
  earned: number
}

/** Coerces the envelope `meta` record into a typed `SellerOrdersMeta`. */
export function parseSellerOrdersMeta(
  meta: Record<string, unknown> | undefined,
  fallback: { page: number; limit: number; orders: SellerOrderRow[] },
): SellerOrdersMeta {
  const counts = Object.fromEntries(
    SELLER_ORDER_STATUSES.map((status) => [status, 0]),
  ) as Record<SellerOrderStatus, number>
  const rawCounts =
    meta?.counts && typeof meta.counts === "object"
      ? (meta.counts as Record<string, unknown>)
      : null
  if (rawCounts) {
    for (const status of SELLER_ORDER_STATUSES) {
      counts[status] = Number(rawCounts[status] ?? 0) || 0
    }
  }
  const total = Number(meta?.total ?? fallback.orders.length) || 0
  const limit = Number(meta?.limit ?? fallback.limit) || fallback.limit
  return {
    page: Number(meta?.page ?? fallback.page) || fallback.page,
    limit,
    total,
    totalPages: Math.max(1, Number(meta?.totalPages ?? Math.ceil(total / limit)) || 1),
    hasNext: Boolean(meta?.hasNext),
    counts,
    earned: Number(meta?.earned ?? 0) || 0,
  }
}

/**
 * Fetches one page of the signed-in seller's orders through the Next proxy
 * `GET /api/seller/orders`, which forwards to `GET /api/v1/sellers/me/orders`.
 */
export async function fetchSellerOrdersPage(params: {
  page: number
  limit: number
  status?: SellerOrderStatus
  search?: string
}): Promise<{ status: number; body: SellerOrdersResponse }> {
  const qs = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.status) qs.set("status", params.status)
  if (params.search) qs.set("search", params.search)
  try {
    const res = await fetch(`/api/seller/orders?${qs.toString()}`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    const body = (await res.json().catch(() => null)) as SellerOrdersResponse | null
    return {
      status: res.status,
      body:
        body ??
        ({
          success: false,
          message: "Request failed.",
          error: { code: "UNKNOWN_ERROR" },
        } as SellerOrdersResponse),
    }
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error while loading orders. Please try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

/** Data returned by `POST /orders/:id/confirm` (seller confirms a paid order). */
export interface ConfirmedOrder {
  id: string
  orderNumber: string
  status: "confirmed"
  confirmedAt: string
}

export type ConfirmOrderResponse = ApiResponse<ConfirmedOrder>

/** Data returned by `POST /orders/:id/ship` (seller ships a confirmed order). */
export interface ShippedOrder {
  id: string
  orderNumber: string
  status: "shipped"
  shippedAt: string
}

export type ShipOrderResponse = ApiResponse<ShippedOrder>

/** Data returned by `POST /orders/:id/confirm-delivery` (buyer confirms receipt). */
export interface DeliveredOrder {
  id: string
  orderNumber: string
  status: "delivered"
  /** ISO-8601 timestamp of when the buyer confirmed delivery. */
  deliveredAt: string
}

export type ConfirmDeliveryResponse = ApiResponse<DeliveredOrder>

/* -------------------------------------------------------------------------- */
/* Dashboard payload                                                           */
/* -------------------------------------------------------------------------- */

export interface SellerDashboardData {
  profile: SellerProfile
  kpis: SellerKpi[]
  salesOverview: SellerSalesOverview
  recentOrders: SellerOrder[]
  recentListings: SellerListingSummary[]
}

export type SellerDashboardResponse = ApiResponse<SellerDashboardData>

/* -------------------------------------------------------------------------- */
/* Listing creation                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Fields accepted by `POST /api/v1/listings`.
 * Only these fields are forwarded to the backend; `sellerId` and `status`
 * are server-controlled and never accepted from the client.
 */
export interface CreateListingRequest {
  /** MongoDB ObjectId of the category (not a slug). */
  categoryId: string
  title: string
  description: string
  price: number
  condition: Condition
  images?: string[]
  location?: string
}

export interface CreateListingData {
  id: string
  status: "pending" | "active" | "rejected" | "sold"
}

export type CreateListingResponse = ApiResponse<CreateListingData>

/* -------------------------------------------------------------------------- */
/* Listing image upload                                                       */
/* -------------------------------------------------------------------------- */

/** Returned by `POST /api/v1/uploads/listings`. */
export interface ListingImageUploadData {
  /** Cloudinary secure HTTPS URL. */
  secure_url: string
  /** Server-controlled Cloudinary public_id. */
  public_id: string
}

export type ListingImageUploadResponse = ApiResponse<ListingImageUploadData>

/* -------------------------------------------------------------------------- */
/* Categories                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Category summary used by the UI. `id` is the MongoDB `_id` string returned
 * by `GET /api/v1/categories` (never a slug).
 */
export interface CategorySummary {
  id: string
  name: string
  /** Backend slug used by browse category filters/links, when present. */
  slug?: string
}

export type CategoriesResponse = ApiResponse<CategorySummary[]>

/**
 * Raw category shape returned by the backend. The backend returns lean Mongo
 * documents whose primary key is `_id`; older/mocked payloads may use `id`.
 */
interface RawCategory {
  _id?: string | { toString(): string }
  id?: string
  name: string
  slug?: unknown
}

/**
 * Normalizes backend categories into `{ id, name, slug? }`, preserving the exact
 * MongoDB `_id` string as `id`. Drops malformed entries and never falls back
 * to a slug for the id. The slug is carried through only when the backend
 * provides a usable string (browse filters key off it).
 */
export function normalizeCategories(raw: unknown): CategorySummary[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item): CategorySummary | null => {
      if (!item || typeof item !== "object") return null
      const c = item as RawCategory
      const id = c._id !== undefined ? String(c._id) : c.id !== undefined ? String(c.id) : ""
      if (!id || typeof c.name !== "string") return null
      return {
        id,
        name: c.name,
        ...(typeof c.slug === "string" && c.slug.trim().length > 0
          ? { slug: c.slug.trim() }
          : {}),
      }
    })
    .filter((c): c is CategorySummary => c !== null)
}

/* -------------------------------------------------------------------------- */
/* Listing creation API client                                                */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Listing editing                                                            */
/* -------------------------------------------------------------------------- */

/** Full seller-owned listing returned by `GET /api/v1/listings/:id` (owner). */
export interface SellerListingDetail {
  id: string
  title: string
  description: string
  price: number
  currency: "BDT"
  condition: SellerListingCondition
  status: SellerListingStatus
  /** True while a confirmed/shipped order locks critical fields (see edit form). */
  hasInProgressOrders?: boolean
  images: string[]
  location: string | null
  /** MongoDB ObjectId of the listing category. */
  categoryId: string
  sellerId: string
  rejectionReason: string | null
  createdAt: string
  updatedAt: string
}

/** Fields accepted by `PATCH /api/v1/listings/:id` (owner only). */
export interface UpdateListingRequest {
  title?: string
  description?: string
  price?: number
  categoryId?: string
  condition?: Condition
  images?: string[]
  location?: string
}

export type UpdateListingResponse = ApiResponse<SellerListingDetail>

/**
 * PATCHes a seller-owned listing through the Next proxy
 * `PATCH /api/seller/listings/:id`, which forwards to
 * `PATCH /api/v1/listings/:id` with a server-minted JWT.
 *
 * Ownership, field allowlisting and moderation rules are all enforced by the
 * backend; this only transports the payload.
 */
export async function updateSellerListing(
  listingId: string,
  payload: UpdateListingRequest,
): Promise<{ status: number; body: UpdateListingResponse }> {
  const res = await fetch(`/api/seller/listings/${encodeURIComponent(listingId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  })
  const body = (await res.json().catch(() => null)) as UpdateListingResponse | null
  return {
    status: res.status,
    body:
      body ??
      { success: false, message: "Request failed.", error: { code: "UNKNOWN_ERROR" } },
  }
}

/**
 * Deletes a seller-owned listing through `DELETE /api/seller/listings/:id`,
 * which proxies to the backend owner-only `DELETE /api/v1/listings/:id`.
 * The backend 409s listings referenced by orders/payments/reviews; the
 * message is surfaced verbatim so sellers understand why.
 */
export async function deleteSellerListing(
  listingId: string,
): Promise<{ status: number; body: ApiResponse<unknown> }> {
  try {
    const res = await fetch(`/api/seller/listings/${encodeURIComponent(listingId)}`, {
      method: "DELETE",
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    if (res.status === 204) {
      return {
        status: 204,
        body: { success: true, message: "Listing deleted", data: undefined },
      }
    }
    const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null
    return {
      status: res.status,
      body:
        body ??
        ({
          success: false,
          message: "Request failed.",
          error: { code: "UNKNOWN_ERROR" },
        } as ApiResponse<unknown>),
    }
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error while deleting the listing. Please try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

/**
 * Calls the frontend proxy `POST /api/listings`, which forwards to the
 * Express backend. Returns the raw status and parsed envelope so the caller
 * can distinguish 201 from 400/403/500 without leaking backend details.
 */
export async function createListing(
  payload: CreateListingRequest,
): Promise<{ status: number; body: CreateListingResponse }> {
  const res = await fetch("/api/listings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  const body = (await res.json().catch(() => null)) as CreateListingResponse | null
  return {
    status: res.status,
    body:
      body ??
      { success: false, message: "Request failed.", error: { code: "UNKNOWN_ERROR" } },
  }
}

/**
 * Calls the frontend proxy `POST /api/uploads/listings` for a single image.
 * Returns the raw status and parsed envelope.
 */
export async function uploadListingImage(
  image: string,
): Promise<{ status: number; body: ListingImageUploadResponse }> {
  const res = await fetch("/api/uploads/listings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image }),
  })
  const body = (await res.json().catch(() => null)) as ListingImageUploadResponse | null
  return {
    status: res.status,
    body:
      body ??
      { success: false, message: "Upload failed.", error: { code: "UNKNOWN_ERROR" } },
  }
}

/**
 * Calls the frontend proxy `GET /api/categories` to load real categories.
 * Handles the `{ success, data }` envelope and normalizes each backend
 * document's `_id` to `id` so the exact MongoDB ObjectId flows through to
 * the dropdown value and the listing submission payload.
 */
export async function fetchCategories(): Promise<{ status: number; body: CategoriesResponse }> {
  const res = await fetch("/api/categories", { cache: "no-store" })
  const parsed = (await res.json().catch(() => null)) as
    | { success?: boolean; message?: string; data?: unknown; error?: { code?: string; details?: Record<string, unknown> } }
    | null

  if (!parsed || typeof parsed !== "object") {
    return {
      status: res.status,
      body: {
        success: false,
        message: "Request failed.",
        error: { code: "UNKNOWN_ERROR" },
      },
    }
  }

  if (!parsed.success || !Array.isArray(parsed.data)) {
    return {
      status: res.status,
      body: {
        success: false,
        message: parsed.message ?? "Failed to load categories.",
        error: { code: parsed.error?.code ?? "UPSTREAM_ERROR", details: parsed.error?.details },
      },
    }
  }

  const categories = normalizeCategories(parsed.data)

  if (categories.length === 0) {
    return {
      status: res.status,
      body: {
        success: false,
        message: "No categories are available right now.",
        error: { code: "EMPTY_CATEGORIES" },
      },
    }
  }

  return {
    status: res.status,
    body: {
      success: true,
      message: parsed.message ?? "Categories retrieved",
      data: categories,
    },
  }
}
