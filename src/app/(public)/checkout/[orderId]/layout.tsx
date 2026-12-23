import { redirect } from "next/navigation"
import { backendRequest } from "@/lib/api/server"

/**
 * Server-side authentication guard for the checkout review page.
 *
 * Mirrors the established `app/(public)/listing/create/layout.tsx` pattern:
 * the BetterAuth session cookie is resolved server-side through
 * `GET /api/v1/me`, and unauthenticated visitors are redirected to the
 * existing `/signin` page with a safe `next` return path before any order
 * content renders. The page's own client-side guard stays in place as a
 * second layer, and the backend remains the final authorization boundary
 * (order data is only ever served for the order's owner).
 *
 * Only a definitive 401 redirects. Transient backend failures (network
 * errors, 5xx) fall through to the page's client guard so a backend outage
 * cannot create an authentication redirect loop or break the payment flow.
 *
 * The Stripe return pages (`/checkout/success`, `/checkout/cancel`) are
 * intentionally NOT guarded: they render no user-specific data, and a server
 * redirect there could trap a buyer whose session expired during payment.
 */
export default async function CheckoutOrderLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params
  const { status } = await backendRequest("/api/v1/me")

  if (status === 401) {
    redirect(`/signin?next=${encodeURIComponent(`/checkout/${orderId}`)}`)
  }

  return children
}
