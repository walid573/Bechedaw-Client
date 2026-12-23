import type { ApiResponse } from "@/lib/api/types"
import type { ClientApiResult, OrderListingSummary, OrderPartySummary, OrderStatus, PaymentStatus } from "@/lib/api/orders"

export interface BuyerMarketplaceProfile {
  id: string
  name: string
  email: string
  image: string | null
  phone: string
  city: string
  bio: string
  language: "en" | "bn"
  currency: "BDT" | "USD"
  role: "user" | "seller" | "admin"
  sellerStatus: "none" | "pending" | "approved" | "rejected"
  /** Seller-only suspension state from `GET /api/v1/me` (buyer access unaffected). */
  isSellerSuspended?: boolean
  sellerSuspendedAt?: string | null
  sellerSuspensionReason?: string | null
  createdAt: string | null
}

export interface BuyerProfileUpdateInput {
  name?: string
  phone?: string
  city?: string
  bio?: string
  language?: "en" | "bn"
  currency?: "BDT" | "USD"
  /** Cloudinary avatar URL, or null/"" to clear the custom avatar. */
  image?: string | null
}

export interface BuyerOrderSummary {
  totalOrders: number
  pendingOrders: number
  confirmedOrders: number
  shippedOrders: number
  deliveredOrders: number
  cancelledOrders: number
  refundedOrders: number
  totalSpent: number
}

export interface BuyerOrderRow {
  id: string
  orderNumber: string
  status: OrderStatus
  paymentStatus: PaymentStatus | null
  amount: number
  currency: string
  paymentId: string | null
  placedAt: string
  paidAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  listing: OrderListingSummary
  seller: OrderPartySummary
}

export interface WishlistItem {
  id: string
  title: string
  price: number
  currency: string
  condition: string
  location: string | null
  category: string
  image: string
  imageAlt: string
  sellerName: string
  status: "active"
}

export interface BuyerReviewItem {
  id: string
  orderId: string
  listingId: string
  listingTitle: string
  /** Public listing id while the listing is active; null once sold/removed. */
  listingPublicId?: string | null
  listingImage: string
  sellerName: string
  rating: number
  comment: string
  createdAt: string
}

export interface EligibleReviewOrder {
  orderId: string
  orderNumber: string
  listingId: string
  listingTitle: string
  listingImage: string
  sellerName: string
  deliveredAt: string | null
}

export interface BuyerReviewsPayload {
  reviews: BuyerReviewItem[]
  eligibleOrders: EligibleReviewOrder[]
}

async function requestJson<T>(
  input: string,
  init?: RequestInit,
): Promise<ClientApiResult<T>> {
  try {
    const res = await fetch(input, {
      ...init,
      headers: {
        accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    })
    let parsed: unknown = null
    try {
      parsed = await res.json()
    } catch {
      parsed = null
    }
    if (parsed && typeof parsed === "object" && "success" in parsed) {
      return { status: res.status, body: parsed as ApiResponse<T> }
    }
    return {
      status: res.status,
      body: {
        success: false,
        message: res.ok
          ? "The server returned an unexpected response."
          : `Request failed with status ${res.status}.`,
        error: { code: "UPSTREAM_ERROR" },
      },
    }
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error. Please check your connection and try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

export async function getBuyerProfile(): Promise<
  ClientApiResult<{ user: BuyerMarketplaceProfile }>
> {
  return requestJson("/api/me")
}

export async function updateBuyerProfile(
  payload: BuyerProfileUpdateInput,
): Promise<ClientApiResult<{ user: BuyerMarketplaceProfile }>> {
  return requestJson("/api/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  })
}

export async function getBuyerOrderSummary(): Promise<
  ClientApiResult<BuyerOrderSummary>
> {
  return requestJson("/api/orders/summary")
}

export async function listBuyerOrders(options?: {
  status?: OrderStatus
  page?: number
  limit?: number
}): Promise<ClientApiResult<BuyerOrderRow[]>> {
  const qs = new URLSearchParams()
  if (options?.status) qs.set("status", options.status)
  if (options?.page) qs.set("page", String(options.page))
  if (options?.limit) qs.set("limit", String(options.limit))
  const query = qs.toString()
  return requestJson(query ? `/api/orders?${query}` : "/api/orders")
}

export async function cancelBuyerOrder(
  orderId: string,
): Promise<
  ClientApiResult<{
    id: string
    orderNumber: string
    status: "cancelled"
    cancelledAt: string
  }>
> {
  return requestJson(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
  })
}

/** Buyer confirms receipt of a shipped order (shipped → delivered). */
export async function confirmDelivery(
  orderId: string,
): Promise<
  ClientApiResult<{
    id: string
    orderNumber: string
    status: "delivered"
    deliveredAt: string
  }>
> {
  return requestJson(`/api/orders/${encodeURIComponent(orderId)}/confirm-delivery`, {
    method: "POST",
  })
}

export async function getBuyerWishlist(): Promise<
  ClientApiResult<WishlistItem[]>
> {
  return requestJson("/api/wishlist")
}

export async function addBuyerWishlist(
  listingId: string,
): Promise<ClientApiResult<{ listingId: string; total: number }>> {
  return requestJson("/api/wishlist", {
    method: "POST",
    body: JSON.stringify({ listingId }),
  })
}

export async function removeBuyerWishlist(
  listingId: string,
): Promise<ClientApiResult<{ listingId: string; total: number }>> {
  return requestJson(`/api/wishlist/${encodeURIComponent(listingId)}`, {
    method: "DELETE",
  })
}

export async function getBuyerReviews(): Promise<
  ClientApiResult<BuyerReviewsPayload>
> {
  return requestJson("/api/reviews")
}

export async function submitBuyerReview(payload: {
  orderId: string
  rating: number
  comment?: string
}): Promise<ClientApiResult<{ id: string }>> {
  return requestJson("/api/reviews", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export async function deleteBuyerReview(
  reviewId: string,
): Promise<ClientApiResult<{ id: string }>> {
  return requestJson(`/api/reviews/${encodeURIComponent(reviewId)}`, {
    method: "DELETE",
  })
}
