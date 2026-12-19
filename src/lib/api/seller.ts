import type { ApiResponse } from "@/lib/api/types"

/**
 * Seller dashboard API contract and receiving types.
 *
 * Implemented by bechedaw-server:
 *   GET  /api/v1/sellers/me/dashboard
 *   GET  /api/v1/sellers/me/listings?status=&page=&limit=
 *   GET  /api/v1/sellers/me/orders?status=&page=&limit=
 *   POST /api/v1/orders/:id/deliver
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

/* -------------------------------------------------------------------------- */
/* KPIs                                                                        */
/* -------------------------------------------------------------------------- */

export type SellerKpiIcon = "listings" | "active" | "pending" | "sold"

export interface SellerKpi {
  id: "total" | "active" | "pending" | "sold"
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

/** Matches the proposed `orders.status` enum in project-docs/03-DATABASE-DESIGN.md. */
export const SELLER_ORDER_STATUSES = [
  "pending",
  "paid",
  "delivered",
  "failed",
  "cancelled",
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
export const SELLER_LISTING_CONDITIONS = ["new", "like_new", "good", "fair"] as const

export type SellerListingCondition = (typeof SELLER_LISTING_CONDITIONS)[number]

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
  amount: number
  currency: "BDT"
  /** ISO-8601 timestamp. */
  placedAt: string
  paidAt: string | null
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

/** Data returned by `POST /orders/:id/deliver`. */
export interface DeliveredOrder {
  id: string
  orderNumber: string
  status: "delivered"
  /** ISO-8601 timestamp of when the seller marked the order delivered. */
  deliveredAt: string
}

export type DeliverOrderResponse = ApiResponse<DeliveredOrder>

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
