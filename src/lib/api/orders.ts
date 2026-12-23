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

/** Receipt payload from `GET /api/v1/orders/:id/receipt` (owning buyer, paid only). */
export interface OrderReceipt {
  brand: string
  orderId: string
  orderNumber: string
  paymentReference: string | null
  purchaseDate: string | null
  productTitle: string
  productPrice: number
  totalPaid: number
  currency: string
  buyerName: string
  sellerName: string
  paymentStatus: PaymentStatus
  orderStatus: OrderStatus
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function formatReceiptDate(iso: string | null): string {
  if (!iso) return "—"
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }) + " UTC"
}

function formatReceiptAmount(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(currency, "৳")
}

/**
 * Builds a clean, printable HTML receipt from server-provided data only and
 * downloads it as a `.html` file (printable / save-as-PDF from any browser).
 * Every interpolated value is escaped; nothing is invented client-side.
 */
export function buildReceiptHtml(receipt: OrderReceipt): string {
  const rows: Array<[string, string]> = [
    ["Receipt / Order number", receipt.orderNumber],
    ["Payment reference", receipt.paymentReference ?? "—"],
    ["Purchase date", formatReceiptDate(receipt.purchaseDate)],
    ["Product", receipt.productTitle],
    ["Product price", formatReceiptAmount(receipt.productPrice, receipt.currency)],
    ["Total paid", formatReceiptAmount(receipt.totalPaid, receipt.currency)],
    ["Buyer", receipt.buyerName],
    ["Seller", receipt.sellerName],
    ["Payment status", receipt.paymentStatus],
    ["Order status", receipt.orderStatus],
  ]
  const bodyRows = rows
    .map(
      ([label, value]) =>
        `<tr><td>${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
    )
    .join("")

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Receipt ${escapeHtml(receipt.orderNumber)} — ${escapeHtml(receipt.brand)}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; color: #292326; margin: 40px auto; max-width: 640px; padding: 0 20px; }
  h1 { color: #702d3c; font-size: 28px; margin: 0 0 4px; }
  .brand-sub { color: #8b8585; font-size: 13px; margin: 0 0 24px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  td { padding: 10px 8px; border-bottom: 1px solid #efe2dc; vertical-align: top; }
  td:first-child { color: #8b8585; width: 38%; }
  td:last-child { font-weight: 600; text-align: right; }
  .footer { margin-top: 28px; color: #8b8585; font-size: 12px; line-height: 1.6; }
  @media print { body { margin: 0 auto; } }
</style>
</head>
<body>
  <h1>${escapeHtml(receipt.brand)}</h1>
  <p class="brand-sub">Payment receipt — thank you for your purchase.</p>
  <table>${bodyRows}</table>
  <p class="footer">This receipt was generated from your Bechedaw order record. Please keep it for reference; payment was processed securely via Stripe.</p>
</body>
</html>`
}

/**
 * Downloads the receipt for a paid order owned by the signed-in buyer.
 * Returns a client result so callers can surface the backend message
 * (e.g. unpaid orders) via toast instead of failing silently.
 */
export async function downloadOrderReceipt(
  orderId: string,
): Promise<ClientApiResult<OrderReceipt>> {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/receipt`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    const result = await parseApiResult<OrderReceipt>(res)
    if (result.body.success && result.body.data && typeof document !== "undefined") {
      const html = buildReceiptHtml(result.body.data)
      const blob = new Blob([html], { type: "text/html" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `bechedaw-receipt-${result.body.data.orderNumber}.html`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    }
    return result
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error while loading your receipt. Please try again.",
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
