import type { ApiResponse } from "@/lib/api/types"

/**
 * Seller dashboard API contract.
 *
 * Only the receiving types live here — no requests are wired yet.
 * `src/lib/data/seller-dashboard.ts` returns sample data behind this exact
 * shape, so swapping it for the real endpoint needs no UI changes.
 */

/**
 * TODO(api): confirm the final Express routes.
 * The documented seller listing endpoint already exists in the API docs;
 * the dashboard summary endpoint is proposed and not implemented server-side.
 */
export const SELLER_API_ENDPOINTS = {
  dashboard: "/api/v1/sellers/me/dashboard",
  /** Query params per docs: `status`, `page`, `limit`. */
  listings: "/api/v1/sellers/me/listings",
  orders: "/api/v1/sellers/me/orders",
} as const

/* -------------------------------------------------------------------------- */
/* Profile                                                                     */
/* -------------------------------------------------------------------------- */

export interface SellerProfile {
  id: string
  name: string
  /** Short display location, e.g. "Dhaka, BD". */
  location: string
  avatar: string
  memberSince?: string
}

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
