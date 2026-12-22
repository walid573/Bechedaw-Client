import type { ApiResponse } from "@/lib/api/types"

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"

export type PaymentStatus = "pending" | "paid" | "failed" | "expired" | "refunded"

/** Immutable shipping snapshot captured on the order at creation. */
export interface ShippingAddressInput {
  recipientName: string
  phone: string
  streetAddress: string
  city: string
  district: string
  postalCode?: string | null
  deliveryInstructions?: string | null
}

export interface ShippingAddressDto {
  recipientName: string
  phone: string
  streetAddress: string
  city: string
  district: string
  postalCode: string | null
  deliveryInstructions: string | null
}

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
  /** Separate payment lifecycle state (null until a payment attempt exists). */
  paymentStatus: PaymentStatus | null
  amount: number
  currency: string
  paymentId: string | null
  shippingAddress: ShippingAddressDto | null
  placedAt: string
  paidAt: string | null
  confirmedAt: string | null
  shippedAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  refundedAt?: string | null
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

/** Creates a pending single-listing order (with shipping snapshot) via the authenticated Next API proxy. */
export async function createOrder(
  listingId: string,
  shippingAddress: ShippingAddressInput,
): Promise<ClientApiResult<OrderDetail>> {
  try {
    // The backend's strict schema accepts optional fields as strings (or
    // omitted) and transforms blank values to null. Sending JSON `null` for an
    // empty optional field fails validation, so omit those fields instead.
    const normalizedShippingAddress: Record<string, string> = {
      recipientName: shippingAddress.recipientName,
      phone: shippingAddress.phone,
      streetAddress: shippingAddress.streetAddress,
      city: shippingAddress.city,
      district: shippingAddress.district,
    }
    const postalCode = shippingAddress.postalCode?.trim()
    if (postalCode) normalizedShippingAddress.postalCode = postalCode
    const deliveryInstructions = shippingAddress.deliveryInstructions?.trim()
    if (deliveryInstructions) {
      normalizedShippingAddress.deliveryInstructions = deliveryInstructions
    }

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: {
        accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ listingId, shippingAddress: normalizedShippingAddress }),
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
