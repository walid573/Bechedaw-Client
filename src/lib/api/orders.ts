import type { ApiResponse } from "@/lib/api/types"

export type OrderStatus =
  | "pending"
  | "paid"
  | "delivered"
  | "failed"
  | "cancelled"

export interface OrderListingSummary {
  id: string
  title: string
  category: string | null
  image: string
  imageAlt: string
  publicId: string | null
}

export interface OrderPartySummary {
  id: string
  name: string
}

export interface OrderDetail {
  id: string
  orderNumber: string
  status: OrderStatus
  amount: number
  currency: string
  paymentId: string | null
  placedAt: string
  paidAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  listing: OrderListingSummary
  buyer: OrderPartySummary
  seller: OrderPartySummary
}

export interface CheckoutSessionResult {
  paymentId: string
  sessionId: string
  sessionUrl: string
  expiresAt: string | null
}

export interface ClientApiResult<T> {
  status: number
  body: ApiResponse<T>
}

async function parseApiResult<T>(res: Response): Promise<ClientApiResult<T>> {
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
}

/** Creates a pending single-listing order via the authenticated Next API proxy. */
export async function createOrder(
  listingId: string,
): Promise<ClientApiResult<OrderDetail>> {
  try {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: {
        accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ listingId }),
      cache: "no-store",
    })
    return parseApiResult<OrderDetail>(res)
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error while creating your order. Please check your connection and try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

/** Fetches an order by ID for the authenticated buyer, seller, or admin. */
export async function getOrderById(
  orderId: string,
): Promise<ClientApiResult<OrderDetail>> {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    return parseApiResult<OrderDetail>(res)
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error while loading order details. Please try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

/** Initiates or reuses a Stripe Checkout Session for a pending order. */
export async function createCheckoutSession(
  orderId: string,
): Promise<ClientApiResult<CheckoutSessionResult>> {
  try {
    const res = await fetch(
      `/api/orders/${encodeURIComponent(orderId)}/checkout-session`,
      {
        method: "POST",
        headers: {
          accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
        cache: "no-store",
      },
    )
    return parseApiResult<CheckoutSessionResult>(res)
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error while connecting to checkout. Please try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

/**
 * Validates that a Checkout Session redirect URL is HTTPS and points to
 * Stripe's hosted checkout domain before calling `window.location.assign`.
 */
export function isValidStripeCheckoutUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== "string" || !rawUrl) return false
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== "https:") return false
    return (
      parsed.hostname === "checkout.stripe.com" ||
      parsed.hostname.endsWith(".stripe.com")
    )
  } catch {
    return false
  }
}
