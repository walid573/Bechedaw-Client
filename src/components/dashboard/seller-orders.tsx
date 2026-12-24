"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowUpRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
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
import {
  fetchSellerOrdersPage,
  parseSellerOrdersMeta,
  type SellerOrderRow,
  type SellerOrdersMeta,
  type SellerOrderStatus,
} from "@/lib/api/seller"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import { DASHBOARD_DATA_MIN_HEIGHT } from "@/components/dashboard/dashboard-layout"
import { StatusPill } from "@/components/dashboard/status-pill"

type StatusFilter = "all" | SellerOrderStatus

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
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

/** Matches the Buyer Orders page size; the backend paginates by page/limit. */
const PAGE_SIZE = 10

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

/** Ship-to snapshot for this seller's own order (never shown to anyone else). */
function ShippingAddressText({ order }: { order: SellerOrderRow }) {
  const address = order.shippingAddress
  if (!address) {
    return <p className="text-xs text-charcoal/45">No shipping address on this order</p>
  }
  return (
    <div className="text-xs leading-5 text-charcoal/65">
      <p className="font-semibold text-charcoal">
        {address.recipientName} · {address.phone}
      </p>
      <p>
        {address.streetAddress}, {address.district}, {address.city}
        {address.postalCode ? ` ${address.postalCode}` : ""}
      </p>
      {address.deliveryInstructions && (
        <p className="text-charcoal/50">{address.deliveryInstructions}</p>
      )}
    </div>
  )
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

export function SellerOrders({
  orders: initialOrders,
  meta: initialMeta,
}: {
  orders: SellerOrderRow[]
  meta: SellerOrdersMeta
}) {
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [query, setQuery] = React.useState("")
  const [debouncedQuery, setDebouncedQuery] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [orders, setOrders] = React.useState<SellerOrderRow[]>(initialOrders)
  const [meta, setMeta] = React.useState<SellerOrdersMeta>(initialMeta)
  const [fetching, setFetching] = React.useState(false)
  const [fetchError, setFetchError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)
  const [busyOrderId, setBusyOrderId] = React.useState<string | null>(null)
  const [feedback, setFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)
  const requestIdRef = React.useRef(0)
  // Key of the page/filter/search combination already rendered from the
  // server, so mounting does not duplicate the initial request.
  const loadedKeyRef = React.useRef("1|all||0")

  // Debounce search input; page reset happens in the change handlers.
  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  React.useEffect(() => {
    const key = `${page}|${status}|${debouncedQuery}|${reloadNonce}`
    if (loadedKeyRef.current === key) return
    loadedKeyRef.current = key
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    let cancelled = false
    setFetching(true)

    void (async () => {
      try {
        const res = await fetchSellerOrdersPage({
          page,
          limit: PAGE_SIZE,
          status: status === "all" ? undefined : status,
          search: debouncedQuery || undefined,
        })
        if (cancelled || requestIdRef.current !== requestId) return
        if (!res.body.success) {
          setFetchError(res.body.message || "Couldn't load orders. Please try again.")
          return
        }
        const nextMeta = parseSellerOrdersMeta(res.body.meta, {
          page,
          limit: PAGE_SIZE,
          orders: res.body.data.orders,
        })
        // The current page may no longer exist (e.g. an action moved the last
        // row off it); fall back to the last valid page instead of empty.
        if (nextMeta.total > 0 && page > nextMeta.totalPages) {
          setPage(nextMeta.totalPages)
          return
        }
        setOrders(res.body.data.orders)
        setMeta(nextMeta)
        setFetchError(null)
      } catch {
        if (!cancelled && requestIdRef.current === requestId) {
          setFetchError("Couldn't load orders. Please check your connection and try again.")
        }
      } finally {
        if (!cancelled && requestIdRef.current === requestId) setFetching(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [page, status, debouncedQuery, reloadNonce])

  const statusCounts = meta.counts
  const overallTotal = React.useMemo(
    () => Object.values(statusCounts).reduce((sum, count) => sum + count, 0),
    [statusCounts],
  )

  const stats = {
    total: overallTotal,
    pending: statusCounts.pending,
    confirmed: statusCounts.confirmed,
    delivered: statusCounts.delivered,
    earned: meta.earned,
  }

  const visibleTabs = React.useMemo(
    () =>
      STATUS_TABS.filter(
        (tab) =>
          tab.value === "all" || tab.value === status || statusCounts[tab.value] > 0,
      ),
    [status, statusCounts],
  )

  // Filtering/searching is server-side; `orders` is already the active page.
  const filtered = orders

  const hasActiveFilters = status !== "all" || query.trim().length > 0

  function clearFilters() {
    setStatus("all")
    setQuery("")
    setPage(1)
    searchInputRef.current?.focus()
  }

  async function runOrderAction(order: SellerOrderRow, action: "confirm" | "ship") {
    if (busyOrderId) return
    setBusyOrderId(order.id)
    setFeedback(null)
    const fallbackMessage =
      action === "confirm"
        ? "We couldn't confirm this order. Please try again."
        : "We couldn't mark this order as shipped. Please try again."
    try {
      const res = await fetch(`/api/seller/orders/${order.id}/${action}`, {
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
            : fallbackMessage
        setFeedback({ tone: "error", message: `${order.orderNumber}: ${message}` })
        return
      }

      setFeedback({
        tone: "success",
        message:
          action === "confirm"
            ? `${order.orderNumber} confirmed.`
            : `${order.orderNumber} marked as shipped.`,
      })
      // Refetch the current page (filters preserved); the fetch effect also
      // steps back if this action emptied the page.
      setReloadNonce((nonce) => nonce + 1)
    } catch {
      setFeedback({
        tone: "error",
        message: `${order.orderNumber}: We couldn't reach the server. Check your connection and try again.`,
      })
    } finally {
      setBusyOrderId(null)
    }
  }

  function renderAction(order: SellerOrderRow) {
    const busy = busyOrderId === order.id
    const actionButtonClass = cn(
      "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-burgundy px-3.5 text-xs font-semibold text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.95)] transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
      focusRing,
    )

    if (order.status === "pending" && order.paymentStatus === "paid") {
      return (
        <button
          type="button"
          onClick={() => void runOrderAction(order, "confirm")}
          disabled={busyOrderId !== null}
          aria-label={`Confirm ${order.orderNumber}`}
          className={actionButtonClass}
        >
          {busy ? (
            <>
              <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
              Confirming…
            </>
          ) : (
            <>
              <CircleCheck className="size-3.5" aria-hidden="true" />
              Confirm order
            </>
          )}
        </button>
      )
    }

    if (order.status === "confirmed" && order.paymentStatus === "paid") {
      return (
        <button
          type="button"
          onClick={() => void runOrderAction(order, "ship")}
          disabled={busyOrderId !== null}
          aria-label={`Mark ${order.orderNumber} as shipped`}
          className={actionButtonClass}
        >
          {busy ? (
            <>
              <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
              Shipping…
            </>
          ) : (
            <>
              <Truck className="size-3.5" aria-hidden="true" />
              Mark as shipped
            </>
          )}
        </button>
      )
    }

    let hint: string | null = null
    if (order.status === "delivered") {
      const deliveredOn = formatOrderDate(order.deliveredAt)
      hint = deliveredOn ? `Delivered ${deliveredOn}` : "Delivered"
    } else if (order.status === "shipped") {
      const shippedOn = formatOrderDate(order.shippedAt)
      hint = shippedOn
        ? `Shipped ${shippedOn} — awaiting buyer confirmation`
        : "Shipped — awaiting buyer confirmation"
    } else if (order.status === "confirmed") {
      hint = "Confirmed — ready to ship"
    } else if (order.status === "pending") {
      hint =
        order.paymentStatus === "failed"
          ? "Payment failed — buyer can retry"
          : order.paymentStatus === "expired"
            ? "Checkout expired — buyer can retry"
            : "Awaiting payment"
    } else if (order.status === "cancelled") {
      hint = "Cancelled"
    } else if (order.status === "refunded") {
      hint = "Refunded"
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
      label: "Pending",
      value: String(stats.pending),
      hint: "Waiting on payment or confirmation",
      icon: Clock3,
      iconTone: "border border-burgundy/10 bg-warm-ivory text-charcoal/65",
    },
    {
      key: "ready",
      label: "Ready to ship",
      value: String(stats.confirmed),
      hint: "Confirmed — mark as shipped",
      icon: Truck,
      iconTone: "bg-peach/40 text-burgundy",
    },
    {
      key: "earned",
      label: "Total earned",
      value: formatPrice(stats.earned, "BDT"),
      hint: "From confirmed, shipped & delivered orders",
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
            Confirm paid orders, ship them to the buyer&apos;s address, and track
            delivery once the buyer confirms receipt.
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
              const count = tab.value === "all" ? overallTotal : statusCounts[tab.value]
              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStatus(tab.value)
                    setPage(1)
                  }}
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
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Search order, item, buyer…"
              autoComplete="off"
              className="h-10 w-full rounded-xl border border-burgundy/10 bg-warm-ivory/50 pl-9 pr-9 text-sm text-charcoal outline-none transition-colors duration-150 placeholder:text-charcoal/40 hover:border-burgundy/20 focus:border-burgundy/40 focus:bg-white focus:ring-2 focus:ring-burgundy/10 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  setPage(1)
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
          {meta.total} {meta.total === 1 ? "order" : "orders"}
          {fetching && (
            <span className="ml-2 inline-flex items-center gap-1.5 text-charcoal/45">
              <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
              Loading…
            </span>
          )}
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

      {/* Fetch error (previous page stays visible underneath) */}
      {fetchError && !fetching && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-burgundy/20 bg-burgundy/5 px-3.5 py-3 text-sm text-burgundy"
        >
          <p className="min-w-0 flex-1 font-medium leading-6">
            Couldn&apos;t load orders. {fetchError}
          </p>
          <button
            type="button"
            onClick={() => setReloadNonce((nonce) => nonce + 1)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-burgundy/20 bg-white px-3 text-xs font-semibold text-burgundy transition-colors hover:bg-warm-ivory"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Orders list / empty states — stable height keeps pagination and the footer put */}
      <div className={DASHBOARD_DATA_MIN_HEIGHT}>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-burgundy/20 bg-white px-6 py-14 text-center">
          <span
            className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy"
            aria-hidden="true"
          >
            {overallTotal === 0 ? (
              <ShoppingBag className="size-5" />
            ) : (
              <SearchX className="size-5" />
            )}
          </span>
          <h2 className="mt-4 text-base font-semibold tracking-tight text-charcoal">
            {overallTotal === 0 ? "No orders yet" : "No orders match your filters"}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-charcoal/55">
            {overallTotal === 0
              ? "When a buyer places an order on one of your listings, it will show up here."
              : `Try a different search or clear the filters to see all ${overallTotal} ${overallTotal === 1 ? "order" : "orders"}.`}
          </p>
          {overallTotal === 0 ? (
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
                    <div className="mt-2">
                      <ShippingAddressText order={order} />
                    </div>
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
                  <th scope="col" className="px-4 py-3.5 font-semibold">
                    Ship to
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
                    <td className="max-w-[240px] px-4 py-4 align-middle">
                      <ShippingAddressText order={order} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right align-middle text-sm font-semibold tabular-nums text-charcoal">
                      {formatPrice(order.amount, order.currency)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 align-middle">
                      <StatusPill status={order.status} />
                      {order.paymentStatus && (
                        <p className="mt-1 text-[11px] capitalize text-charcoal/45">
                          Payment: {order.paymentStatus}
                        </p>
                      )}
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

      {/* Pagination */}
      {overallTotal > 0 && (
        <nav
          aria-label="Orders pagination"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-burgundy/10 bg-white px-4 py-3 text-xs text-charcoal/60"
        >
          <span>
            Page <strong className="text-charcoal">{meta.page}</strong> of{" "}
            <strong className="text-charcoal">{meta.totalPages}</strong> ({meta.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || fetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-lg border border-burgundy/10 bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                focusRing,
              )}
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              disabled={!meta.hasNext || fetching}
              onClick={() => setPage((p) => p + 1)}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-lg border border-burgundy/10 bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                focusRing,
              )}
            >
              Next
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}

      {/* Small footnote for seller clarity */}
      <p className="flex items-start gap-1.5 text-xs leading-5 text-charcoal/45">
        <ArrowUpRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Only paid pending orders can be confirmed, and only confirmed orders can
        be shipped. Buyers confirm delivery themselves once an order arrives.
      </p>
    </div>
  )
}
