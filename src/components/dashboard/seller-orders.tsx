"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowUpRight,
  Banknote,
  CircleCheck,
  CircleX,
  Clock3,
  Package,
  RefreshCw,
  Search,
  SearchX,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react"
import type {
  SellerOrderRow,
  SellerOrdersData,
  SellerOrderStatus,
} from "@/lib/api/seller"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import { DASHBOARD_DATA_MIN_HEIGHT } from "@/components/dashboard/dashboard-layout"
import { StatusPill } from "@/components/dashboard/status-pill"

type StatusFilter = "all" | SellerOrderStatus

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "delivered", label: "Delivered" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const primaryActionClass = cn(
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 focus-visible:ring-offset-warm-ivory",
)

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

function formatOrderDate(iso: string | null): string {
  if (!iso) return ""
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date)
}

function isSvgImage(src: string): boolean {
  return src.toLowerCase().endsWith(".svg")
}

function OrderItemTitle({
  order,
  className,
}: {
  order: SellerOrderRow
  className?: string
}) {
  const publicId = order.listing.publicId
  if (publicId) {
    return (
      <Link
        href={`/listing/${publicId}`}
        className={cn(
          "transition-colors duration-150 hover:text-burgundy hover:underline",
          focusRing,
          className,
        )}
      >
        {order.listing.title}
        <span className="sr-only"> — view listing</span>
      </Link>
    )
  }
  return <span className={className}>{order.listing.title}</span>
}

function OrderThumbnail({
  order,
  sizeClass,
  sizes,
}: {
  order: SellerOrderRow
  sizeClass: string
  sizes: string
}) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-xl bg-warm-ivory",
        sizeClass,
      )}
    >
      <Image
        src={order.listing.image}
        alt={order.listing.imageAlt}
        fill
        sizes={sizes}
        unoptimized={isSvgImage(order.listing.image)}
        className="object-cover"
      />
    </div>
  )
}

export function SellerOrders({ orders: initialOrders }: { orders: SellerOrdersData["orders"] }) {
  const router = useRouter()
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [query, setQuery] = React.useState("")
  const [deliveringId, setDeliveringId] = React.useState<string | null>(null)
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)
  // Optimistically show a delivered order immediately after the API confirms,
  // before the refreshed server payload arrives.
  const [deliveredOverrides, setDeliveredOverrides] = React.useState<
    Record<string, string>
  >({})
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  const orders = React.useMemo<SellerOrderRow[]>(
    () =>
      initialOrders.map((order) => {
        const deliveredAt = deliveredOverrides[order.id]
        if (!deliveredAt || order.status !== "paid") return order
        return { ...order, status: "delivered", deliveredAt }
      }),
    [initialOrders, deliveredOverrides],
  )

  const statusCounts = React.useMemo(() => {
    const counts: Record<SellerOrderStatus, number> = {
      pending: 0,
      paid: 0,
      delivered: 0,
      failed: 0,
      cancelled: 0,
    }
    for (const order of orders) counts[order.status] += 1
    return counts
  }, [orders])

  const stats = React.useMemo(() => {
    let earned = 0
    for (const order of orders) {
      if (order.status === "paid" || order.status === "delivered") {
        earned += order.amount
      }
    }
    return {
      total: orders.length,
      pending: statusCounts.pending,
      paid: statusCounts.paid,
      delivered: statusCounts.delivered,
      earned,
    }
  }, [orders, statusCounts])

  const visibleTabs = React.useMemo(
    () =>
      STATUS_TABS.filter(
        (tab) =>
          tab.value === "all" || tab.value === status || statusCounts[tab.value] > 0,
      ),
    [status, statusCounts],
  )

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return orders.filter((order) => {
      if (status !== "all" && order.status !== status) return false
      if (!q) return true
      return `${order.orderNumber} ${order.listing.title} ${order.listing.category ?? ""} ${order.buyer.name}`
        .toLowerCase()
        .includes(q)
    })
  }, [orders, status, query])

  const hasActiveFilters = status !== "all" || query.trim().length > 0

  function clearFilters() {
    setStatus("all")
    setQuery("")
    searchInputRef.current?.focus()
  }

  async function markDelivered(order: SellerOrderRow) {
    if (deliveringId) return
    setDeliveringId(order.id)
    setFeedback(null)
    try {
      const res = await fetch(`/api/seller/orders/${order.id}/deliver`, {
        method: "POST",
      })
      let payload: unknown = null
      try {
        payload = await res.json()
      } catch {
        payload = null
      }

      const succeeded =
        res.ok &&
        typeof payload === "object" &&
        payload !== null &&
        (payload as { success?: unknown }).success === true

      if (!succeeded) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          typeof (payload as { message?: unknown }).message === "string"
            ? (payload as { message: string }).message
            : "We couldn't mark this order as delivered. Please try again."
        setFeedback({ tone: "error", message: `${order.orderNumber}: ${message}` })
        return
      }

      const deliveredAt =
        typeof payload === "object" &&
        payload !== null &&
        typeof (payload as { data?: { deliveredAt?: unknown } }).data?.deliveredAt ===
          "string"
          ? (payload as { data: { deliveredAt: string } }).data.deliveredAt
          : new Date().toISOString()

      setDeliveredOverrides((current) => ({ ...current, [order.id]: deliveredAt }))
      setFeedback({
        tone: "success",
        message: `${order.orderNumber} marked as delivered.`,
      })
      router.refresh()
    } catch {
      setFeedback({
        tone: "error",
        message: `${order.orderNumber}: We couldn't reach the server. Check your connection and try again.`,
      })
    } finally {
      setDeliveringId(null)
    }
  }

  function renderAction(order: SellerOrderRow) {
    if (order.status === "paid") {
      const isDelivering = deliveringId === order.id
      return (
        <button
          type="button"
          onClick={() => markDelivered(order)}
          disabled={deliveringId !== null}
          aria-label={`Mark ${order.orderNumber} as delivered`}
          className={cn(
            "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-burgundy px-3.5 text-xs font-semibold text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.95)] transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
            focusRing,
          )}
        >
          {isDelivering ? (
            <>
              <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
              Marking…
            </>
          ) : (
            <>
              <Truck className="size-3.5" aria-hidden="true" />
              Mark delivered
            </>
          )}
        </button>
      )
    }

    let hint: string | null = null
    if (order.status === "delivered") {
      const deliveredOn = formatOrderDate(order.deliveredAt)
      hint = deliveredOn ? `Delivered ${deliveredOn}` : "Delivered"
    } else if (order.status === "pending") {
      hint = "Awaiting payment"
    } else if (order.status === "failed") {
      hint = "Payment failed"
    } else if (order.status === "cancelled") {
      hint = "Cancelled"
    }

    return (
      <p className="text-right text-xs font-medium text-charcoal/50">{hint ?? "—"}</p>
    )
  }

  const statCards = [
    {
      key: "orders",
      label: "Total orders",
      value: String(stats.total),
      hint: `${stats.delivered} delivered`,
      icon: ShoppingBag,
      iconTone: "bg-burgundy/10 text-burgundy",
    },
    {
      key: "pending",
      label: "Pending payment",
      value: String(stats.pending),
      hint: "Waiting on the buyer",
      icon: Clock3,
      iconTone: "border border-burgundy/10 bg-warm-ivory text-charcoal/65",
    },
    {
      key: "ready",
      label: "Ready to deliver",
      value: String(stats.paid),
      hint: "Paid — hand over to deliver",
      icon: Truck,
      iconTone: "bg-peach/40 text-burgundy",
    },
    {
      key: "earned",
      label: "Total earned",
      value: formatPrice(stats.earned, "BDT"),
      hint: "From paid & delivered orders",
      icon: Banknote,
      iconTone: "bg-charcoal text-warm-ivory",
    },
  ] as const

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px] sm:leading-tight">
            Orders
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-charcoal/60">
            Track payments and hand over paid orders. Mark an order delivered once
            the buyer has received it.
          </p>
        </div>
        <Link
          href="/dashboard/seller/listings"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-burgundy/15 bg-white px-4 text-sm font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 focus-visible:ring-offset-warm-ivory sm:self-auto"
        >
          <Package className="size-4" aria-hidden="true" />
          My Listings
        </Link>
      </header>

      {/* Order summary */}
      <section aria-label="Order summary">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon
            return (
              <li
                key={card.key}
                className="rounded-2xl border border-burgundy/10 bg-white p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-charcoal/50">
                    {card.label}
                  </p>
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      card.iconTone,
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="size-[18px]" />
                  </span>
                </div>
                <p
                  className={cn(
                    "mt-3 font-bold tracking-tight tabular-nums text-charcoal",
                    card.key === "earned"
                      ? "text-[22px] leading-8 sm:text-2xl"
                      : "text-3xl leading-none",
                  )}
                >
                  {card.value}
                </p>
                <p className="mt-2.5 text-xs leading-5 text-charcoal/50">{card.hint}</p>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Action feedback */}
      {feedback && (
        <div
          role={feedback.tone === "error" ? "alert" : "status"}
          aria-live={feedback.tone === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm",
            feedback.tone === "error"
              ? "border-burgundy/20 bg-burgundy/5 text-burgundy"
              : "border-burgundy/10 bg-white text-charcoal",
          )}
        >
          {feedback.tone === "error" ? (
            <CircleX className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
          )}
          <p className="min-w-0 flex-1 font-medium leading-6">{feedback.message}</p>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className={cn(
              "-my-1 -mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-lg text-charcoal/45 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
              focusRing,
            )}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Status filters + search */}
      <section
        aria-label="Filter orders"
        className="rounded-2xl border border-burgundy/10 bg-white p-3 sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter by order status"
            className="flex flex-wrap gap-1.5"
          >
            {visibleTabs.map((tab) => {
              const active = status === tab.value
              const count = tab.value === "all" ? orders.length : statusCounts[tab.value]
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-[background-color,color,box-shadow,scale] duration-150 ease-out active:scale-[0.98]",
                    focusRing,
                    active
                      ? "bg-burgundy text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.95)]"
                      : "bg-warm-ivory/80 text-charcoal/65 hover:bg-warm-ivory hover:text-burgundy",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums",
                      active ? "bg-white/15 text-white" : "bg-charcoal/5 text-charcoal/55",
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full lg:w-64 lg:shrink-0">
            <label htmlFor="order-search" className="sr-only">
              Search your orders
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-charcoal/40"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="order-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search order, item, buyer…"
              autoComplete="off"
              className="h-10 w-full rounded-xl border border-burgundy/10 bg-warm-ivory/50 pl-9 pr-9 text-sm text-charcoal outline-none transition-colors duration-150 placeholder:text-charcoal/40 hover:border-burgundy/20 focus:border-burgundy/40 focus:bg-white focus:ring-2 focus:ring-burgundy/10 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  searchInputRef.current?.focus()
                }}
                aria-label="Clear search"
                className={cn(
                  "absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-charcoal/45 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Result meta */}
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-xs font-medium text-charcoal/55">
          Showing <span className="font-semibold text-charcoal">{filtered.length}</span> of{" "}
          {orders.length} {orders.length === 1 ? "order" : "orders"}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className={cn(
              "-my-1 inline-flex h-8 items-center rounded-lg px-2 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-white",
              focusRing,
            )}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Orders list / empty states — stable height keeps pagination and the footer put */}
      <div className={DASHBOARD_DATA_MIN_HEIGHT}>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-burgundy/20 bg-white px-6 py-14 text-center">
          <span
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy"
            aria-hidden="true"
          >
            {orders.length === 0 ? (
              <ShoppingBag className="size-5" />
            ) : (
              <SearchX className="size-5" />
            )}
          </span>
          <h2 className="mt-4 text-base font-semibold tracking-tight text-charcoal">
            {orders.length === 0 ? "No orders yet" : "No orders match your filters"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-charcoal/55">
            {orders.length === 0
              ? "When a buyer places an order on one of your listings, it will show up here."
              : `Try a different search or clear the filters to see all ${orders.length} ${orders.length === 1 ? "order" : "orders"}.`}
          </p>
          {orders.length === 0 ? (
            <Link href="/dashboard/seller/listings" className={cn(primaryActionClass, "mt-5")}>
              <Package className="size-4" aria-hidden="true" />
              View my listings
            </Link>
          ) : (
            <button
              type="button"
              onClick={clearFilters}
              className={cn(
                "mt-5 inline-flex h-10 items-center justify-center rounded-xl border border-burgundy/15 bg-white px-4 text-xs font-semibold text-burgundy transition-colors duration-150 hover:bg-warm-ivory",
                focusRing,
              )}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Small / medium screens: stacked order cards */}
          <ul aria-label="Your orders" className="grid gap-3 md:grid-cols-2 xl:hidden">
            {filtered.map((order) => (
              <li
                key={order.id}
                className="flex flex-col rounded-2xl border border-burgundy/10 bg-white p-4"
              >
                <div className="flex items-start gap-3">
                  <OrderThumbnail order={order} sizeClass="size-16" sizes="64px" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="pt-0.5 font-mono text-[11px] font-medium text-charcoal/55">
                        {order.orderNumber}
                      </p>
                      <StatusPill status={order.status} className="shrink-0" />
                    </div>
                    <OrderItemTitle
                      order={order}
                      className="mt-1 block text-sm font-semibold leading-snug text-charcoal [overflow-wrap:anywhere]"
                    />
                    <p className="mt-1 text-xs leading-5 text-charcoal/50">
                      {order.listing.category ?? "Uncategorised"}
                      <span className="px-1 text-charcoal/25" aria-hidden="true">
                        &middot;
                      </span>
                      {order.buyer.name}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between gap-3 border-t border-burgundy/10 pt-3.5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-charcoal/40">
                      Amount
                    </p>
                    <p className="mt-0.5 text-base font-bold tabular-nums text-burgundy">
                      {formatPrice(order.amount, order.currency)}
                    </p>
                    <p className="mt-1 text-[11px] text-charcoal/50">
                      Placed {formatOrderDate(order.placedAt)}
                    </p>
                  </div>
                  {renderAction(order)}
                </div>
              </li>
            ))}
          </ul>

          {/* Large screens: desktop table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-burgundy/10 bg-white xl:block">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <caption className="sr-only">
                Orders placed on your listings, newest first
              </caption>
              <thead>
                <tr className="border-b border-burgundy/10 bg-warm-ivory/40 text-[10px] font-semibold uppercase tracking-[0.12em] text-charcoal/45">
                  <th scope="col" className="px-5 py-3.5 font-semibold">
                    Order
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    Item
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    Buyer
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right font-semibold">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-burgundy/10">
                {filtered.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors duration-150 hover:bg-warm-ivory/40"
                  >
                    <td className="whitespace-nowrap px-5 py-4 align-middle">
                      <p className="font-mono text-xs font-medium text-charcoal/75">
                        {order.orderNumber}
                      </p>
                      <p className="mt-1 text-[11px] text-charcoal/45">
                        {formatOrderDate(order.placedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4 align-middle">
                      <div className="flex items-center gap-3">
                        <OrderThumbnail order={order} sizeClass="size-11" sizes="44px" />
                        <div className="min-w-0">
                          <OrderItemTitle
                            order={order}
                            className="block max-w-[240px] truncate text-sm font-medium text-charcoal"
                          />
                          <p className="mt-0.5 text-[11px] text-charcoal/45">
                            {order.listing.category ?? "Uncategorised"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle text-sm text-charcoal/75">
                      {order.buyer.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right align-middle text-sm font-semibold tabular-nums text-charcoal">
                      {formatPrice(order.amount, order.currency)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      <StatusPill status={order.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right align-middle">
                      {renderAction(order)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>

      {/* Small footnote for seller clarity */}
      <p className="flex items-start gap-1.5 text-xs leading-5 text-charcoal/45">
        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Only paid orders can be marked as delivered. Failed and cancelled orders
        stay in your history for reference.
      </p>
    </div>
  )
}
