"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, ShoppingBag } from "lucide-react"
import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { StatusPill } from "@/components/dashboard/status-pill"
import { listBuyerOrders, type BuyerOrderRow } from "@/lib/api/buyer"
import type { OrderStatus } from "@/lib/api/orders"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import {
  DASHBOARD_DATA_MIN_HEIGHT,
  DashboardTableSkeleton,
} from "@/components/dashboard/dashboard-layout"

type StatusFilter = "all" | OrderStatus

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
]

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date)
}

export default function BuyerOrdersPage() {
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [page, setPage] = React.useState(1)
  const [orders, setOrders] = React.useState<BuyerOrderRow[]>([])
  const [meta, setMeta] = React.useState<{
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
  }>({ page: 1, limit: 10, total: 0, totalPages: 1, hasNext: false })
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      const res = await listBuyerOrders({
        status: statusFilter === "all" ? undefined : statusFilter,
        page,
        limit: 10,
      })

      if (cancelled) return

      if (!res.body.success) {
        setError(res.body.message)
        setLoading(false)
        return
      }

      setOrders(res.body.data)
      if (res.body.meta) {
        setMeta({
          page: Number(res.body.meta.page ?? page),
          limit: Number(res.body.meta.limit ?? 10),
          total: Number(res.body.meta.total ?? res.body.data.length),
          totalPages: Math.max(1, Number(res.body.meta.totalPages ?? 1)),
          hasNext: Boolean(res.body.meta.hasNext),
        })
      }
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [statusFilter, page, reloadNonce])

  function selectStatus(next: StatusFilter) {
    setStatusFilter(next)
    setPage(1)
  }

  return (
    <BuyerShell>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Track your marketplace orders, complete pending payments, or review delivered items.
          </p>
        </div>
        <Link
          href="/browse"
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-charcoal/15 bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory hover:text-burgundy"
        >
          Browse More Listings
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter orders by status"
        className="mt-6 flex flex-wrap gap-2"
      >
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab.value
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectStatus(tab.value)}
              className={cn(
                "inline-flex h-9 items-center rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy",
                active
                  ? "bg-burgundy text-white shadow-xs"
                  : "border border-charcoal/10 bg-white text-charcoal/70 hover:bg-warm-ivory hover:text-burgundy",
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Orders List */}
      <section className={cn("mt-6 rounded-2xl border border-charcoal/10 bg-white shadow-xs", DASHBOARD_DATA_MIN_HEIGHT)}>
        {loading ? (
          <DashboardTableSkeleton rows={10} rowClassName="h-[100px] sm:h-[80px]" />
        ) : error ? (
          <div role="alert" className="p-8 text-center">
            <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-charcoal">
              Couldn&apos;t load your orders
            </p>
            <p className="mt-1 text-xs text-charcoal/60">{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setReloadNonce((n) => n + 1)
              }}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-charcoal/10 bg-white p-12 text-center shadow-xs">
            <ShoppingBag className="mx-auto size-9 text-charcoal/25" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-charcoal">
              {statusFilter === "all"
                ? "You haven't placed any orders yet"
                : `No ${statusFilter} orders found`}
            </p>
            <p className="mt-1 text-xs text-charcoal/55">
              Explore pre-loved listings to place your first order.
            </p>
            <Link
              href="/browse"
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
            >
              Browse Listings
            </Link>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-charcoal/10 px-6">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-charcoal/10 bg-warm-ivory">
                      <Image
                        src={order.listing.image || "/listing-placeholder.svg"}
                        alt={order.listing.imageAlt}
                        fill
                        sizes="64px"
                        unoptimized={order.listing.image.startsWith("http")}
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/50">
                          {order.orderNumber}
                        </span>
                        <StatusPill status={order.status} />
                        {order.paymentStatus === "paid" && (
                          <span
                            data-testid="payment-paid-pill"
                            className="inline-flex h-6 items-center justify-center whitespace-nowrap rounded-full bg-burgundy/10 px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-burgundy"
                          >
                            Paid
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm font-bold text-charcoal">
                        {order.listing.title}
                      </p>
                      <p className="text-xs text-charcoal/55">
                        Placed {formatDate(order.placedAt)} · Seller: {order.seller.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <span className="text-sm font-extrabold text-charcoal">
                      {formatPrice(order.amount, order.currency)}
                    </span>
                    {order.status === "pending" && order.paymentStatus !== "paid" && (
                      <Link
                        href={`/checkout/${order.id}`}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-3.5 text-xs font-semibold text-white hover:bg-burgundy/90"
                      >
                        Proceed to Payment
                      </Link>
                    )}
                    <Link
                      href={`/dashboard/buyer/orders/${order.id}`}
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-charcoal/15 bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy"
                    >
                      View Details
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            {/* Pagination - anchored to bottom using margin-top: auto */}
            {meta.totalPages >= 1 && (
              <div className="mt-auto flex items-center justify-between border-t border-charcoal/10 px-6 py-4 text-xs text-charcoal/60">
                <span>
                  Page {meta.page} of {meta.totalPages} ({meta.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1))
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-charcoal/15 px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="size-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={!meta.hasNext}
                    onClick={() => {
                      setPage((p) => p + 1)
                    }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-charcoal/15 px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Next
                    <ChevronRight className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </BuyerShell>
  )
}
