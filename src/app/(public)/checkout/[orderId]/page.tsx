"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Store,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { CheckoutHeader } from "@/components/checkout/checkout-header"
import { toast } from "@/components/ui/toast"
import {
  createCheckoutSession,
  getOrderById,
  isValidStripeCheckoutUrl,
  type OrderDetail,
  type OrderStatus,
} from "@/lib/api/orders"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"

const STATUS_BADGE: Record<OrderStatus, { label: string; className: string }> = {
  pending: {
    label: "Pending Payment",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  confirmed: {
    label: "Confirmed",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  shipped: {
    label: "Shipped",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  delivered: {
    label: "Delivered",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-charcoal/15 bg-charcoal/5 text-charcoal/65",
  },
  refunded: {
    label: "Refunded",
    className: "border-charcoal/15 bg-charcoal/5 text-charcoal/65",
  },
}

export default function CheckoutReviewPage() {
  const params = useParams<{ orderId: string }>()
  const orderId = typeof params?.orderId === "string" ? params.orderId : ""
  const router = useRouter()
  const { user, hydrated } = useAuth()

  const [order, setOrder] = React.useState<OrderDetail | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<{
    status: number
    message: string
  } | null>(null)
  const [imgSrc, setImgSrc] = React.useState<string>("/listing-placeholder.svg")

  const [isRedirecting, setIsRedirecting] = React.useState(false)
  const [checkoutError, setCheckoutError] = React.useState<{
    message: string
    retryable: boolean
  } | null>(null)
  const [retryNonce, setRetryNonce] = React.useState(0)
  const submittingRef = React.useRef(false)

  React.useEffect(() => {
    if (!hydrated) return
    if (!user) {
      router.replace(`/signin?next=${encodeURIComponent(`/checkout/${orderId}`)}`)
      return
    }

    let cancelled = false

    const fetchOrder = async () => {
      if (!orderId) {
        if (!cancelled) {
          setLoadError({ status: 400, message: "Invalid order reference." })
          setLoading(false)
        }
        return
      }

      const { status, body } = await getOrderById(orderId)
      if (cancelled) return

      if (status === 401) {
        router.replace(`/signin?next=${encodeURIComponent(`/checkout/${orderId}`)}`)
        return
      }

      if (!body.success || !body.data) {
        setOrder(null)
        setLoadError({
          status,
          message: !body.success
            ? status === 404
              ? "Order not found or you do not have access to view it."
              : body.message
            : "Could not load your order details.",
        })
        setLoading(false)
        return
      }

      setLoadError(null)
      setOrder(body.data)
      setImgSrc(body.data.listing.image || "/listing-placeholder.svg")
      setLoading(false)
    }

    void fetchOrder()
    return () => {
      cancelled = true
    }
  }, [hydrated, user, orderId, retryNonce, router])

  function retryLoadOrder() {
    setLoading(true)
    setLoadError(null)
    setRetryNonce((n) => n + 1)
  }

  async function handleProceedToPayment() {
    if (!order || order.status !== "pending") return
    if (submittingRef.current || isRedirecting) return

    submittingRef.current = true
    setIsRedirecting(true)
    setCheckoutError(null)

    try {
      const { status, body } = await createCheckoutSession(order.id)

      if (status === 401) {
        router.replace(`/signin?next=${encodeURIComponent(`/checkout/${order.id}`)}`)
        return
      }

      if (!body.success || !body.data) {
        const message = !body.success
          ? status === 409
            ? "This order has a checkout conflict or is already being processed. Please refresh to check its latest status."
            : status === 403
              ? body.message
              : status === 404
                ? "This order could not be found or is no longer accessible."
                : body.message
          : "Unable to initiate Stripe Checkout."
        const retryable = status === 0 || status === 502 || status === 503
        setCheckoutError({ message, retryable })
        toast.add({
          title: "Checkout unavailable",
          description: message,
          type: "error",
        })
        return
      }

      const { sessionUrl } = body.data
      if (!isValidStripeCheckoutUrl(sessionUrl)) {
        const safeMsg = "Received an invalid checkout redirect URL. Payment was not started."
        setCheckoutError({ message: safeMsg, retryable: false })
        toast.add({
          title: "Invalid redirect URL",
          description: safeMsg,
          type: "error",
        })
        return
      }

      window.location.assign(sessionUrl)
    } finally {
      submittingRef.current = false
      setIsRedirecting(false)
    }
  }

  const backHref = order ? `/listing/${order.listing.id}` : "/browse"
  const backLabel = order ? "Back to Product" : "Browse Listings"

  return (
    <div className="min-h-screen bg-warm-ivory flex flex-col">
      <CheckoutHeader backHref={backHref} backLabel={backLabel} />

      <main className="container-custom flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-4xl">
          <header className="mb-8">
            <h1 className="text-2xl font-extrabold tracking-tight text-charcoal sm:text-3xl">
              Review Your Order
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-charcoal/60">
              Please check your order details before proceeding to payment.
            </p>
          </header>

          {loading || !hydrated || !user ? (
            <CheckoutSkeleton />
          ) : loadError || !order ? (
            <div
              role="alert"
              className="rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-sm"
            >
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-burgundy/10 text-burgundy">
                <AlertCircle className="size-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-charcoal">
                {loadError?.status === 404
                  ? "Order not available"
                  : "Unable to load order"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-charcoal/60">
                {loadError?.message ?? "We could not load this order."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {(loadError?.status === 0 || (loadError?.status ?? 0) >= 500) && (
                  <button
                    type="button"
                    onClick={retryLoadOrder}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Try Again
                  </button>
                )}
                <Link
                  href="/browse"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-charcoal/15 bg-white px-5 text-sm font-semibold text-charcoal transition-colors hover:bg-warm-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                >
                  Browse Listings
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column — Product & Payment Info */}
              <div className="space-y-6 lg:col-span-7">
                {/* Product Information Card */}
                <section
                  aria-labelledby="checkout-product-heading"
                  className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/10 pb-4">
                    <div>
                      <h2
                        id="checkout-product-heading"
                        className="text-sm font-bold uppercase tracking-wider text-charcoal/55"
                      >
                        Item Details
                      </h2>
                      <p className="mt-0.5 text-xs font-medium text-charcoal/55">
                        Order{" "}
                        <span className="font-semibold text-charcoal">
                          {order.orderNumber}
                        </span>
                      </p>
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
                        STATUS_BADGE[order.status].className,
                      )}
                    >
                      {STATUS_BADGE[order.status].label}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="relative aspect-4/3 w-full shrink-0 overflow-hidden rounded-xl border border-charcoal/10 bg-warm-ivory sm:w-36">
                      <Image
                        src={imgSrc}
                        alt={order.listing.imageAlt}
                        fill
                        sizes="(max-width: 640px) 100vw, 144px"
                        unoptimized={imgSrc.startsWith("http")}
                        onError={() => setImgSrc("/listing-placeholder.svg")}
                        className="object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      {order.listing.category && (
                        <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-charcoal/45">
                          {order.listing.category}
                        </span>
                      )}
                      <h3 className="text-lg font-bold leading-snug text-charcoal">
                        {order.listing.title}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-charcoal/65">
                        <Store className="size-3.5 text-burgundy shrink-0" aria-hidden="true" />
                        <span>Sold by {order.seller.name}</span>
                      </div>
                      <p className="text-base font-extrabold text-burgundy">
                        {formatPrice(order.amount, order.currency)}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Payment Information */}
                <section
                  aria-labelledby="checkout-payment-info-heading"
                  className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-peach/20 text-burgundy">
                      <ShieldCheck className="size-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h2
                        id="checkout-payment-info-heading"
                        className="text-base font-bold text-charcoal"
                      >
                        Hosted Payment via Stripe
                      </h2>
                      <p className="mt-1.5 text-sm leading-6 text-charcoal/65">
                        After reviewing your order, you&apos;ll continue to Stripe&apos;s
                        secure hosted checkout to complete your payment. Bechedaw never
                        stores or collects your card details directly.
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* Right Column — Order Summary & Actions */}
              <aside className="lg:col-span-5">
                <div className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-sm">
                  <h2 className="text-base font-bold text-charcoal">
                    Order Summary
                  </h2>

                  <dl className="mt-4 space-y-3 border-t border-charcoal/10 pt-4 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-charcoal/60">Subtotal</dt>
                      <dd className="font-semibold text-charcoal">
                        {formatPrice(order.amount, order.currency)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-charcoal/60">Currency</dt>
                      <dd className="font-medium text-charcoal">{order.currency}</dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-charcoal/10 pt-3">
                      <dt className="text-base font-bold text-charcoal">Total</dt>
                      <dd className="text-xl font-extrabold text-burgundy">
                        {formatPrice(order.amount, order.currency)}
                      </dd>
                    </div>
                  </dl>

                  {order.status !== "pending" || order.paymentStatus === "paid" ? (
                    <div className="mt-6 space-y-3">
                      <div
                        role="status"
                        className="rounded-xl border border-charcoal/10 bg-warm-ivory p-4 text-sm text-charcoal/75"
                      >
                        {order.status === "pending" && order.paymentStatus === "paid"
                          ? "Payment received — waiting for the seller to confirm your order."
                          : order.status === "confirmed" ||
                              order.status === "shipped" ||
                              order.status === "delivered"
                            ? "This order has already been paid and cannot be charged again."
                            : `This order is currently ${order.status} and cannot proceed to payment.`}
                      </div>
                      <Link
                        href="/dashboard/buyer"
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                      >
                        View My Orders
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-6 space-y-3">
                      <button
                        type="button"
                        disabled={isRedirecting}
                        onClick={() => void handleProceedToPayment()}
                        aria-busy={isRedirecting}
                        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                      >
                        {isRedirecting ? (
                          <>
                            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            Redirecting to Stripe…
                          </>
                        ) : (
                          <>
                            Proceed to Payment
                            <ExternalLink className="size-4" aria-hidden="true" />
                          </>
                        )}
                      </button>

                      {checkoutError && (
                        <div
                          role="alert"
                          className="rounded-xl border border-burgundy/15 bg-burgundy/5 p-3.5 text-xs font-medium leading-5 text-burgundy"
                        >
                          <p>{checkoutError.message}</p>
                          {checkoutError.retryable && (
                            <button
                              type="button"
                              onClick={() => void handleProceedToPayment()}
                              className="mt-2 inline-flex items-center gap-1.5 font-semibold underline hover:no-underline"
                            >
                              <RefreshCw className="size-3.5" aria-hidden="true" />
                              Retry Checkout
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <Link
                    href={`/listing/${order.listing.id}`}
                    className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-charcoal/15 bg-white px-4 text-sm font-semibold text-charcoal transition-colors hover:bg-warm-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Back to Product
                  </Link>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function CheckoutSkeleton() {
  return (
    <div
      aria-label="Loading order details"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="space-y-6 lg:col-span-7">
        <div className="h-52 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
        <div className="h-32 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
      </div>
      <div className="lg:col-span-5">
        <div className="h-72 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
      </div>
    </div>
  )
}
