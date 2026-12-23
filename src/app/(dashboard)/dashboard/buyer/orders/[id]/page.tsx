"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Download,
  ExternalLink,
  Loader2,
  PackageCheck,
  RefreshCw,
  Store,
  Truck,
  XCircle,
} from "lucide-react"
import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { DashboardDetailSkeleton } from "@/components/dashboard/dashboard-layout"
import { StatusPill } from "@/components/dashboard/status-pill"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "@/components/ui/toast"
import { cancelBuyerOrder, confirmDelivery } from "@/lib/api/buyer"
import { getOrderById, type OrderDetail } from "@/lib/api/orders"
import { downloadOrderReceipt } from "@/lib/api/orders"
import { formatPrice } from "@/lib/data/listings"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
})

function formatDateTime(iso: string | null): string {
  if (!iso) return "—"
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date)
}

export default function BuyerOrderDetailsPage() {
  const params = useParams<{ id: string }>()
  const orderId = typeof params?.id === "string" ? params.id : ""

  const [order, setOrder] = React.useState<OrderDetail | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [cancelling, setCancelling] = React.useState(false)
  const [confirmingDelivery, setConfirmingDelivery] = React.useState(false)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      if (!orderId) {
        setError("Invalid order ID.")
        setLoading(false)
        return
      }

      const res = await getOrderById(orderId)
      if (cancelled) return

      if (!res.body.success || !res.body.data) {
        setError(
          !res.body.success
            ? res.body.message
            : "Order not found or not accessible.",
        )
        setLoading(false)
        return
      }

      setOrder(res.body.data)
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [orderId, reloadNonce])

  async function handleConfirmCancel() {
    if (!order || order.status !== "pending" || cancelling) return
    setCancelling(true)

    try {
      const res = await cancelBuyerOrder(order.id)
      if (!res.body.success) {
        toast.add({
          title: "Cancellation failed",
          description: res.body.message,
          type: "error",
        })
        return
      }

      const cancelledAt = res.body.data.cancelledAt
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: "cancelled",
              cancelledAt,
            }
          : prev,
      )
      toast.add({
        title: "Order cancelled",
        description: `Order ${order.orderNumber} has been cancelled.`,
        type: "success",
      })
    } finally {
      setCancelling(false)
    }
  }

  async function handleConfirmDelivery() {
    if (!order || order.status !== "shipped" || confirmingDelivery) return
    setConfirmingDelivery(true)

    try {
      const res = await confirmDelivery(order.id)
      if (!res.body.success) {
        toast.add({
          title: "Could not confirm delivery",
          description: res.body.message,
          type: "error",
        })
        return
      }

      const deliveredAt = res.body.data.deliveredAt
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              status: "delivered",
              deliveredAt,
            }
          : prev,
      )
      toast.add({
        title: "Delivery confirmed",
        description: `Order ${order.orderNumber} has been marked as delivered.`,
        type: "success",
      })
    } finally {
      setConfirmingDelivery(false)
    }
  }

  return (
    <BuyerShell>
      <div className="mb-6">
        <Link
          href="/dashboard/buyer/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal/65 transition-colors hover:text-burgundy"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to My Orders
        </Link>
      </div>

      {loading ? (
        <DashboardDetailSkeleton />
      ) : error || !order ? (
        <div
          role="alert"
          className="rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-xs"
        >
          <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
          <h1 className="mt-3 text-lg font-bold text-charcoal">
            Order not available
          </h1>
          <p className="mt-1 text-sm text-charcoal/60">
            {error ?? "This order could not be loaded."}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setReloadNonce((n) => n + 1)
            }}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left: Order & Product */}
          <div className="space-y-6 lg:col-span-8">
            <section className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/10 pb-4">
                <div>
                  <h1 className="text-xl font-extrabold text-charcoal">
                    Order {order.orderNumber}
                  </h1>
                  <p className="mt-0.5 text-xs text-charcoal/55">
                    Placed on {formatDateTime(order.placedAt)} (UTC)
                  </p>
                </div>
                <StatusPill status={order.status} />
              </div>

              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative aspect-4/3 w-full shrink-0 overflow-hidden rounded-xl border border-charcoal/10 bg-warm-ivory sm:w-36">
                  <Image
                    src={order.listing.image || "/listing-placeholder.svg"}
                    alt={order.listing.imageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, 144px"
                    unoptimized={order.listing.image.startsWith("http")}
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  {order.listing.category && (
                    <span className="text-[11px] font-bold uppercase tracking-widest text-charcoal/45">
                      {order.listing.category}
                    </span>
                  )}
                  <h2 className="text-lg font-bold text-charcoal">
                    {order.listing.title}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-charcoal/65">
                    <Store className="size-3.5 text-burgundy" aria-hidden="true" />
                    Seller: {order.seller.name}
                  </p>
                  {order.listing.publicId && (
                    <Link
                      href={`/listing/${order.listing.publicId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy hover:underline"
                    >
                      View Listing
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </section>

            {/* Payment & Timeline Info */}
            <section className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs">
              <h2 className="flex items-center gap-2 text-base font-bold text-charcoal">
                <CreditCard className="size-4 text-burgundy" aria-hidden="true" />
                Payment &amp; Order Timeline
              </h2>
              <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-charcoal/55">Payment Status</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-charcoal">
                    {order.paymentStatus ?? "Not started"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Payment Reference</dt>
                  <dd className="mt-0.5 font-mono text-xs font-semibold text-charcoal">
                    {order.paymentId ?? "Not paid yet"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Paid At</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-charcoal">
                    {formatDateTime(order.paidAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Confirmed At</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-charcoal">
                    {formatDateTime(order.confirmedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Shipped At</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-charcoal">
                    {formatDateTime(order.shippedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Delivered At</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-charcoal">
                    {formatDateTime(order.deliveredAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-charcoal/55">Cancelled At</dt>
                  <dd className="mt-0.5 text-xs font-semibold text-charcoal">
                    {formatDateTime(order.cancelledAt)}
                  </dd>
                </div>
              </dl>

              {order.shippingAddress && (
                <div className="mt-5 border-t border-charcoal/10 pt-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-charcoal">
                    <Truck className="size-4 text-burgundy" aria-hidden="true" />
                    Shipping Address
                  </h3>
                  <div className="mt-2 text-sm leading-6 text-charcoal/75">
                    <p className="font-semibold text-charcoal">
                      {order.shippingAddress.recipientName} ·{" "}
                      {order.shippingAddress.phone}
                    </p>
                    <p>
                      {order.shippingAddress.streetAddress},{" "}
                      {order.shippingAddress.district}, {order.shippingAddress.city}
                      {order.shippingAddress.postalCode
                        ? ` ${order.shippingAddress.postalCode}`
                        : ""}
                    </p>
                    {order.shippingAddress.deliveryInstructions && (
                      <p className="text-charcoal/55">
                        {order.shippingAddress.deliveryInstructions}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right: Summary & Actions */}
          <aside className="lg:col-span-4">
            <div className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-charcoal">Summary</h2>
              <dl className="mt-4 space-y-3 border-t border-charcoal/10 pt-4 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-charcoal/60">Amount</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatPrice(order.amount, order.currency)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-charcoal/60">Currency</dt>
                  <dd className="font-medium text-charcoal">{order.currency}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-charcoal/10 pt-3">
                  <dt className="font-bold text-charcoal">Total</dt>
                  <dd className="text-xl font-extrabold text-burgundy">
                    {formatPrice(order.amount, order.currency)}
                  </dd>
                </div>
              </dl>

              {order.paymentStatus === "paid" && (
                <button
                  type="button"
                  onClick={() => void downloadOrderReceipt(order.id)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-charcoal/10 bg-white px-4 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-charcoal/5"
                >
                  <Download className="size-4" aria-hidden="true" />
                  Download Receipt
                </button>
              )}

              {order.status === "pending" && order.paymentStatus === "paid" && (
                <p
                  role="status"
                  className="mt-4 rounded-xl border border-burgundy/15 bg-[#fdf8f7] px-4 py-3 text-xs leading-5 text-charcoal/70"
                >
                  Payment received — waiting for the seller to confirm your order.
                  You&apos;ll be notified once it&apos;s confirmed and shipped.
                </p>
              )}

              {order.status === "pending" && order.paymentStatus !== "paid" && (
                <div className="mt-6 space-y-3">
                  <Link
                    href={`/checkout/${order.id}`}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 text-sm font-semibold text-white hover:bg-burgundy/90"
                  >
                    Proceed to Payment
                  </Link>

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <button
                          type="button"
                          disabled={cancelling}
                          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-burgundy/25 bg-white px-4 text-sm font-semibold text-burgundy transition-colors hover:bg-burgundy/5 disabled:opacity-60"
                        />
                      }
                    >
                      {cancelling ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-4" aria-hidden="true" />
                      )}
                      Cancel Order
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel this pending order?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Order {order.orderNumber} for {order.listing.title} will be
                          cancelled and the listing will become available for other buyers.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep Order</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => void handleConfirmCancel()}
                          className="bg-burgundy text-white hover:bg-burgundy/90"
                        >
                          Confirm Cancellation
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}

              {order.status === "shipped" && (
                <div className="mt-6 space-y-3">
                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <button
                          type="button"
                          disabled={confirmingDelivery}
                          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-burgundy px-4 text-sm font-semibold text-white hover:bg-burgundy/90 disabled:opacity-60"
                        />
                      }
                    >
                      {confirmingDelivery ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <PackageCheck className="size-4" aria-hidden="true" />
                      )}
                      Confirm Delivery
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirm delivery received?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Confirm that order {order.orderNumber} for {order.listing.title}{" "}
                          has arrived. This step completes the order and lets you leave a
                          review.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Not Yet</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => void handleConfirmDelivery()}
                          className="bg-burgundy text-white hover:bg-burgundy/90"
                        >
                          Confirm Delivery
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}

              {order.status === "delivered" && (
                <Link
                  href="/dashboard/buyer/reviews"
                  className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-burgundy px-4 text-sm font-semibold text-white hover:bg-burgundy/90"
                >
                  Write a Review
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </BuyerShell>
  )
}
