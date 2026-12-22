"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Receipt,
  RefreshCw,
  ShoppingBag,
} from "lucide-react"
import { listBuyerOrders, type BuyerOrderRow } from "@/lib/api/buyer"
import type { OrderStatus } from "@/lib/api/orders"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import { DASHBOARD_DATA_MIN_HEIGHT } from "@/components/dashboard/dashboard-layout"
import { StatusPill } from "@/components/dashboard/status-pill"

/**
 * "My Purchases" - orders this account placed as a **buyer**.
 *
 * Sellers can also buy on Bechedaw, so this page reuses the existing buyer
 * order API (`GET /api/v1/orders/me` through `/api/orders`) and its DTOs. It is
 * deliberately separate from `SellerOrders` (`GET /api/v1/sellers/me/orders`),
 * which lists orders received on the seller's own listings.
 */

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

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const PAGE_SIZE = 10

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date)
}

export function SellerPurchases() {
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all")
  const [page, setPage] = React.useState(1)
  const [orders, setOrders] = React.useState<BuyerOrderRow[]>([])
  const [meta, setMeta] = React.useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
    hasNext: false,
  })
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    async function load() {
      const res = await listBuyerOrders({
        status: statusFilter === "all" ? undefined : statusFilter,
        page,
        limit: PAGE_SIZE,
      })
      if (cancelled) return

      if (!res.body.success) {
        setOrders([])
        setError(res.body.message)
        setLoading(false)
        return
      }

      setOrders(res.body.data)
      if (res.body.meta) {
        setMeta({
          page: Number(res.body.meta.page ?? page),
          limit: Number(res.body.meta.limit ?? PAGE_SIZE),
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

  function retry() {
    setLoading(true)
    setError(null)
    setReloadNonce((nonce) => nonce + 1)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px] sm:leading-tight">
            My Purchases
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-charcoal/60">
            Orders you placed as a buyer. Orders received on your own listings live
            under{" "}
            <Link
              href="/dashboard/seller/orders"
              className="font-semibold text-burgundy underline-offset-2 hover:underline"
            >
              Orders
            </Link>
            .
          </p>
        </div>
        <Link
          href="/browse"
          className={cn(
            "inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-burgundy/20 bg-white px-4 text-sm font-semibold text-charcoal transition-colors duration-150 hover:border-burgundy/40 hover:bg-warm-ivory hover:text-burgundy sm:self-auto",
            focusRing,
          )}
        >
          <ShoppingBag className="size-4" aria-hidden="true" />
          Browse Listings
        </Link>
      </header>

      {/* Status filters */}
      <div
        role="tablist"
        aria-label="Filter purchases by status"
        className="flex flex-wrap gap-2"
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
                "inline-flex h-9 items-center rounded-full px-3.5 text-xs font-semibold transition-[background-color,color,box-shadow,scale] duration-150 ease-out active:scale-[0.98]",
                focusRing,
                active
                  ? "bg-burgundy text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.95)]"
                  : "border border-burgundy/10 bg-white text-charcoal/65 hover:bg-warm-ivory hover:text-burgundy",
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* List */}
      <section
        aria-label="Your purchases"
        className={cn(
          "flex flex-col rounded-2xl border border-burgundy/10 bg-white",
          DASHBOARD_DATA_MIN_HEIGHT,
        )}
      >
        {loading ? (
          <ul className="divide-y divide-burgundy/10 px-5 sm:px-6" aria-busy="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <li
                key={index}
                className="flex animate-pulse items-center gap-4 py-5"
                aria-hidden="true"
              >
                <div className="size-16 shrink-0 rounded-xl bg-warm-ivory" />
                <div className="flex-1">
                  <div className="h-3 w-28 rounded bg-[#F1E4DF]" />
                  <div className="mt-2 h-4 w-48 rounded bg-[#F7ECE8]" />
                  <div className="mt-2 h-3 w-36 rounded bg-[#F7ECE8]" />
                </div>
                <div className="h-4 w-16 rounded bg-[#F1E4DF]" />
              </li>
            ))}
          </ul>
        ) : error ? (
          <div role="alert" className="flex flex-1 flex-col items-center justify-center p-10 text-center">
            <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-charcoal">
              Couldn&apos;t load your purchases
            </p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-charcoal/60">{error}</p>
            <button
              type="button"
              onClick={retry}
              className={cn(
                "mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy">
              <Receipt className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-bold text-charcoal">
              {statusFilter === "all"
                ? "You haven't bought anything yet"
                : `No ${statusFilter} purchases found`}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-charcoal/55">
              {statusFilter === "all"
                ? "Purchases you make as a buyer will appear here, separate from orders on your own listings."
                : "Try a different status filter to see your other purchases."}
            </p>
            {statusFilter === "all" ? (
              <Link
                href="/browse"
                className={cn(
                  "mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                  focusRing,
                )}
              >
                Browse Listings
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => selectStatus("all")}
                className={cn(
                  "mt-5 inline-flex h-10 items-center rounded-xl border border-burgundy/20 bg-white px-4 text-xs font-semibold text-burgundy hover:bg-warm-ivory",
                  focusRing,
                )}
              >
                Show all purchases
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-burgundy/10 px-5 sm:px-6">
            {orders.map((order) => (
              <li
                key={order.id}
                className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-burgundy/10 bg-warm-ivory">
                    <Image
                      src={order.listing.image || "/listing-placeholder.svg"}
                      alt={order.listing.imageAlt}
                      fill
                      sizes="64px"
                      unoptimized={
                        order.listing.image.startsWith("http") ||
                        order.listing.image.toLowerCase().endsWith(".svg")
                      }
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/50">
                        {order.orderNumber}
                      </span>
                      <StatusPill status={order.status} />
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-charcoal">
                      {order.listing.publicId ? (
                        <Link
                          href={`/listing/${order.listing.publicId}`}
                          className={cn(
                            "transition-colors hover:text-burgundy hover:underline",
                            focusRing,
                          )}
                        >
                          {order.listing.title}
                        </Link>
                      ) : (
                        order.listing.title
                      )}
                    </p>
                    <p className="text-xs text-charcoal/55">
                      Bought {formatDate(order.placedAt)} · Seller: {order.seller.name}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm font-extrabold tabular-nums text-charcoal">
                    {formatPrice(order.amount, order.currency)}
                  </span>
                  {order.status === "pending" && (
                    <Link
                      href={`/checkout/${order.id}`}
                      className={cn(
                        "inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-3.5 text-xs font-semibold text-white hover:bg-burgundy/90",
                        focusRing,
                      )}
                    >
                      Complete payment
                    </Link>
                  )}
                  {order.listing.publicId && (
                    <Link
                      href={`/listing/${order.listing.publicId}`}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-lg border border-charcoal/15 bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy",
                        focusRing,
                      )}
                    >
                      View listing
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Pagination */}
        {!loading && !error && orders.length > 0 && (
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-burgundy/10 px-5 py-3.5 text-xs text-charcoal/60 sm:px-6">
            <span role="status" aria-live="polite">
              Page {meta.page} of {meta.totalPages} · {meta.total}{" "}
              {meta.total === 1 ? "purchase" : "purchases"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg border border-charcoal/15 px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                  focusRing,
                )}
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
                Prev
              </button>
              <button
                type="button"
                disabled={!meta.hasNext}
                onClick={() => setPage((current) => current + 1)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg border border-charcoal/15 px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                  focusRing,
                )}
              >
                Next
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
