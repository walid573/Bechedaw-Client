"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
  DashboardTableSkeleton,
} from "@/components/dashboard/dashboard-layout"

import {
  fetchAdminOrders,
  type AdminOrdersCounts,
  type AdminOrderItem,
  type AdminOrderStatus,
  type AdminPaymentStatus,
  type AdminRefundStatus,
} from "@/lib/api/admin"

type OrderStatus = AdminOrderStatus
type PaymentStatus = AdminPaymentStatus
type RefundStatus = AdminRefundStatus

const STATUS_TABS: Array<{ label: string; value: OrderStatus | "" }> = [
  { label: "All Orders", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Refunded", value: "refunded" },
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function formatDate(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

function formatBdt(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString("en-IN")}`
}

function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === "delivered") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
        DELIVERED
      </span>
    )
  }
  if (status === "confirmed") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E5D4CE] bg-[#FDF2EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
        CONFIRMED
      </span>
    )
  }
  if (status === "shipped") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
        SHIPPED
      </span>
    )
  }
  if (status === "cancelled" || status === "refunded") {
    return (
      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
        {status.toUpperCase()}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
      PENDING
    </span>
  )
}

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        PAID
      </span>
    )
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
        FAILED
      </span>
    )
  }
  if (status === "expired" || status === "refunded") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E8DCD7] bg-[#F6EFEA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal/80">
        {status.toUpperCase()}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
      PENDING
    </span>
  )
}

function RefundStatusBadge({ status }: { status: RefundStatus | null | undefined }) {
  if (!status || status === "none") {
    return <span className="text-xs text-[#8B8585]">—</span>
  }
  if (status === "processing") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
        PROCESSING
      </span>
    )
  }
  if (status === "succeeded") {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
        REFUNDED
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
      FAILED
    </span>
  )
}

const PAGE_LIMIT = 6

export function AdminOrdersManager() {
  const [orders, setOrders] = React.useState<AdminOrderItem[]>([])
  const [counts, setCounts] = React.useState<AdminOrdersCounts>({
    total: 0,
    pending: 0,
    confirmed: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    refunded: 0,
  })

  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<OrderStatus | "">("")
  const [paymentStatusFilter, setPaymentStatusFilter] = React.useState<PaymentStatus | "">("")
  const [dateRange, setDateRange] = React.useState<"all" | "7d" | "30d" | "90d">("all")
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(PAGE_LIMIT)
  const [totalPages, setTotalPages] = React.useState(1)
  const [total, setTotal] = React.useState(0)

  const [loading, setLoading] = React.useState(true)
  const [fetching, setFetching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = React.useState<AdminOrderItem | null>(null)

  const detailDialogRef = React.useRef<HTMLDivElement | null>(null)
  const lastFocusedRef = React.useRef<HTMLElement | null>(null)
  const requestIdRef = React.useRef(0)

  function openOrderDetails(order: AdminOrderItem) {
    lastFocusedRef.current = document.activeElement as HTMLElement | null
    setSelectedOrder(order)
  }

  // Production-ready dialog behaviour: lock background scroll, move focus
  // into the dialog, and restore it to the trigger on close (including Esc).
  React.useEffect(() => {
    if (!selectedOrder) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    detailDialogRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedOrder(null)
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
      lastFocusedRef.current?.focus()
    }
  }, [selectedOrder])

  // Debounce search so typing does not fire a request per keystroke.
  React.useEffect(() => {
    if (searchInput === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  const loadOrders = React.useCallback(async () => {
    const requestId = ++requestIdRef.current
    setFetching(true)
    setError(null)
    try {
      const res = await fetchAdminOrders({
        search: debouncedSearch,
        status: statusFilter,
        paymentStatus: paymentStatusFilter,
        dateRange,
        sort: sortOrder,
        page,
        limit: pageSize,
      })
      if (requestId !== requestIdRef.current) return
      setOrders(res.items)
      setCounts(res.meta.counts)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setTotal(res.meta.total)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setOrders([])
      setError(err instanceof Error ? err.message : "Failed to load orders.")
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
        setFetching(false)
      }
    }
  }, [debouncedSearch, statusFilter, paymentStatusFilter, dateRange, sortOrder, page, pageSize])

  // Fetch in the effect with state updates in async callbacks (not in the
  // effect body) so fast filter/page changes cannot cause cascading renders.
  // The request id + active guards prevent stale responses from overwriting
  // newer searches.
  React.useEffect(() => {
    let active = true
    const requestId = ++requestIdRef.current
    fetchAdminOrders({
      search: debouncedSearch,
      status: statusFilter,
      paymentStatus: paymentStatusFilter,
      dateRange,
      sort: sortOrder,
      page,
      limit: pageSize,
    })
      .then((res) => {
        if (!active || requestId !== requestIdRef.current) return
        setError(null)
        setOrders(res.items)
        setCounts(res.meta.counts)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setTotal(res.meta.total)
      })
      .catch((err) => {
        if (!active || requestId !== requestIdRef.current) return
        setOrders([])
        setError(err instanceof Error ? err.message : "Failed to load orders.")
      })
      .finally(() => {
        if (!active || requestId !== requestIdRef.current) return
        setLoading(false)
        setFetching(false)
      })
    return () => {
      active = false
    }
  }, [debouncedSearch, statusFilter, paymentStatusFilter, dateRange, sortOrder, page, pageSize])

  function handlePageChange(nextPage: number) {
    if (fetching || nextPage === page || nextPage < 1 || nextPage > totalPages) return
    setFetching(true)
    setPage(nextPage)
  }

  const safePage = Math.min(page, totalPages)

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    statusFilter !== "" ||
    paymentStatusFilter !== "" ||
    dateRange !== "all" ||
    sortOrder !== "newest"

  function handleClearFilters() {
    setSearchInput("")
    setDebouncedSearch("")
    setStatusFilter("")
    setPaymentStatusFilter("")
    setDateRange("all")
    setSortOrder("newest")
    setPage(1)
  }

  function handleRefresh() {
    if (fetching) return
    void loadOrders()
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-xs text-[#8B8585]">
            <Link href="/dashboard/admin" className="hover:text-burgundy">
              Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-charcoal">Orders</span>
          </nav>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
           
          >
            Orders Management
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Monitor and manage all marketplace orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={fetching}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-xl border border-[#EFE2DC] bg-white px-3.5 text-xs font-semibold text-charcoal shadow-xs transition-colors hover:border-burgundy/30 hover:bg-warm-ivory disabled:opacity-60",
              focusRing,
            )}
          >
            <RefreshCw
              className={cn("size-3.5 text-burgundy", fetching && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <section aria-label="Order overview statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Total Orders</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
                <ShoppingBag className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {counts.total}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">All marketplace orders</p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Pending Orders</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-warm-ivory text-peach">
                <Clock3 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {counts.pending}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">Awaiting payment or seller confirmation</p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Confirmed Orders</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
                <CreditCard className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-burgundy"
             
            >
              {counts.confirmed}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">Awaiting shipment</p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Delivered Orders</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {counts.delivered}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">Completed transactions</p>
          </div>
        </div>
      </section>

      {/* Status Filter Pills */}
      <section aria-label="Order status tabs">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value)
                  setPage(1)
                }}
                className={cn(
                  "h-9 rounded-full px-4 text-xs font-semibold transition-colors",
                  focusRing,
                  active
                    ? "bg-burgundy text-white shadow-sm"
                    : "border border-[#EFE2DC] bg-white text-charcoal/80 hover:bg-warm-ivory hover:text-burgundy",
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* Search & Filters */}
      <section aria-label="Search and filter orders">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value)
                setPage(1)
              }}
              placeholder="Search order number, buyer, seller..."
              aria-label="Search by order number, buyer name, or seller name"
              className={cn(
                "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white pl-9 pr-3 text-xs text-charcoal placeholder:text-[#8B8585]",
                focusRing,
              )}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as OrderStatus | "")
              setPage(1)
            }}
            aria-label="Filter by order status"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
              focusRing,
            )}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value as PaymentStatus | "")
              setPage(1)
            }}
            aria-label="Filter by payment status"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
              focusRing,
            )}
          >
            <option value="">All Payment Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="expired">Expired</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as "all" | "7d" | "30d" | "90d")
              setPage(1)
            }}
            aria-label="Filter by date range"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
              focusRing,
            )}
          >
            <option value="all">All Dates</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value as "newest" | "oldest")
              setPage(1)
            }}
            aria-label="Sort orders"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
              focusRing,
            )}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={handleClearFilters}
            className={cn(
              "h-10 rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45 lg:col-span-2",
              focusRing,
            )}
          >
            Clear Filters
          </button>
        </div>
      </section>

      {/* Orders Table / Cards */}
      <section aria-label="Marketplace orders" className={DASHBOARD_DATA_MIN_HEIGHT}>
        <p className="sr-only" aria-live="polite">
          {loading
            ? "Loading orders."
            : error
              ? error
              : `${total} order${total === 1 ? "" : "s"} found.`}
        </p>
        {loading ? (
          <DashboardTableSkeleton rows={pageSize} />
        ) : error ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-white p-8 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <AlertCircle className="size-8 text-red-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-charcoal">{error}</p>
            <button
              type="button"
              onClick={handleRefresh}
              className={cn(
                "mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-[#EFE2DC] bg-white p-10 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <ShoppingBag className="size-9 text-peach" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-charcoal">
              No orders match your filters
            </p>
            <p className="mt-1 text-xs text-[#8B8585]">
              Try clearing your search or selecting a different order status.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className={cn(
                  "mt-4 h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                  focusRing,
                )}
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#F3E7E2] text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    <th className="px-5 py-3.5">Order Number</th>
                    <th className="px-4 py-3.5">Listing</th>
                    <th className="px-4 py-3.5">Buyer</th>
                    <th className="px-4 py-3.5">Seller</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Order Status</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-4 py-3.5">Refund Status</th>
                    <th className="px-4 py-3.5">Created Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5] text-sm">
                  {orders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-warm-ivory/35">
                      <td className="px-5 py-3.5 text-xs font-semibold text-charcoal">
                        {order.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          {order.listing?.image ? (
                            <Image
                              src={order.listing.image!}
                              alt={order.listing?.title ?? "Listing"}
                              width={40}
                              height={40}
                              unoptimized
                              className="size-10 shrink-0 rounded-xl border border-[#EFE2DC] object-cover"
                            />
                          ) : (
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#EFE2DC] bg-warm-ivory text-burgundy">
                              <Package className="size-4" aria-hidden="true" />
                            </span>
                          )}
                          <span className="line-clamp-2 max-w-[180px] text-xs font-semibold text-charcoal">
                            {order.listing?.title ?? "Listing unavailable"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {order.buyer?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {order.seller?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-charcoal">
                        {formatBdt(order.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <OrderStatusBadge status={order.orderStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        {order.payment ? <PaymentStatusBadge status={order.payment.status} /> : <span className="text-xs text-[#8B8585]">—</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        <RefundStatusBadge status={order.payment?.refundStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openOrderDetails(order)}
                          className={cn(
                            "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory",
                            focusRing,
                          )}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tablet & Mobile Cards */}
            <div className="divide-y divide-[#F5EAE5] lg:hidden">
              {orders.map((order) => (
                <div key={order.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      {order.listing?.image ? (
                        <Image
                          src={order.listing.image!}
                          alt={order.listing?.title ?? "Listing"}
                          width={44}
                          height={44}
                          unoptimized
                          className="size-11 shrink-0 rounded-xl border border-[#EFE2DC] object-cover"
                        />
                      ) : (
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#EFE2DC] bg-warm-ivory text-burgundy">
                          <Package className="size-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-burgundy">
                          {order.orderNumber}
                        </p>
                        <p className="line-clamp-1 text-sm font-semibold text-charcoal">
                          {order.listing?.title ?? "Listing unavailable"}
                        </p>
                      </div>
                    </div>
                    <OrderStatusBadge status={order.orderStatus} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B8585]">
                    <span>
                      Buyer: <strong className="text-charcoal">{order.buyer?.name ?? "—"}</strong> · Seller:{" "}
                      <strong className="text-charcoal">{order.seller?.name ?? "—"}</strong>
                    </span>
                    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      {order.payment ? <PaymentStatusBadge status={order.payment.status} /> : <span className="text-xs text-[#8B8585]">—</span>}
                      <RefundStatusBadge status={order.payment?.refundStatus} />
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <span className="font-bold text-charcoal">
                      {formatBdt(order.amount)}{" "}
                      <span className="font-normal text-[#8B8585]">
                        · {formatDate(order.createdAt)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal",
                        focusRing,
                      )}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className={cn(dashboardPaginationClass)}>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Page <strong className="text-charcoal">{safePage}</strong> of{" "}
                  <strong className="text-charcoal">{totalPages}</strong> ({total}{" "}
                  orders)
                </span>
                <label className="inline-flex items-center gap-1.5">
                  <span>Per page:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value))
                      setPage(1)
                    }}
                    aria-label="Items per page"
                    className={cn(
                      "h-7 rounded-md border border-[#E8DCD7] bg-white px-2 text-xs font-semibold text-charcoal",
                      focusRing,
                    )}
                  >
                    <option value={6}>6</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => handlePageChange(safePage - 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => handlePageChange(safePage + 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
        >
          <div
            ref={detailDialogRef}
            tabIndex={-1}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    id="order-detail-title"
                    className="text-lg font-bold text-charcoal"
                   
                  >
                    Order {selectedOrder.orderNumber}
                  </h2>
                  <OrderStatusBadge status={selectedOrder.orderStatus} />
                </div>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Placed on {formatDate(selectedOrder.createdAt)} · Read-only admin inspection
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Listing Information */}
              <div className="rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Listing Information
                </p>
                <div className="mt-3 flex items-center gap-3.5">
                  {selectedOrder.listing?.image ? (
                    <Image
                      src={selectedOrder.listing.image!}
                      alt={selectedOrder.listing?.title ?? "Listing"}
                      width={56}
                      height={56}
                      unoptimized
                      className="size-14 shrink-0 rounded-xl border border-[#EFE2DC] object-cover"
                    />
                  ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-[#EFE2DC] bg-white text-burgundy">
                      <Package className="size-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-charcoal">
                      {selectedOrder.listing?.title ?? "Listing unavailable"}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-burgundy">
                      {formatBdt(selectedOrder.listing?.price ?? 0)} ({selectedOrder.currency})
                    </p>
                  </div>
                </div>
              </div>

              {/* Order & Payment Information */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <dl className="space-y-2.5 rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    Order Information
                  </p>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Order Number</dt>
                    <dd className="font-semibold text-charcoal">{selectedOrder.orderNumber}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Order Date</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.createdAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Order Status</dt>
                    <dd>
                      <OrderStatusBadge status={selectedOrder.orderStatus} />
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Total Amount</dt>
                    <dd className="font-bold text-charcoal">
                      {formatBdt(selectedOrder.amount)} {selectedOrder.currency}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Confirmed At</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.confirmedAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Shipped At</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.shippedAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Delivered At</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.deliveredAt)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Refunded At</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.refundedAt)}
                    </dd>
                  </div>
                  {selectedOrder.shippingAddress && (
                    <div className="border-t border-[#F3E7E2] pt-2.5">
                      <dt className="text-[#8B8585]">Shipping Address</dt>
                      <dd className="mt-1 leading-5 text-charcoal">
                        {selectedOrder.shippingAddress.recipientName} ·{" "}
                        {selectedOrder.shippingAddress.phone}
                        <br />
                        {selectedOrder.shippingAddress.streetAddress},{" "}
                        {selectedOrder.shippingAddress.district},{" "}
                        {selectedOrder.shippingAddress.city}
                        {selectedOrder.shippingAddress.postalCode
                          ? ` ${selectedOrder.shippingAddress.postalCode}`
                          : ""}
                        {selectedOrder.shippingAddress.deliveryInstructions && (
                          <>
                            <br />
                            {selectedOrder.shippingAddress.deliveryInstructions}
                          </>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>

                <dl className="space-y-2.5 rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    Payment Information
                  </p>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Payment Status</dt>
                    <dd>
                      {selectedOrder.payment ? <PaymentStatusBadge status={selectedOrder.payment.status} /> : <span className="text-xs text-[#8B8585]">—</span>}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Provider</dt>
                    <dd className="font-semibold text-charcoal">
                      {selectedOrder.payment?.provider ?? "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Transaction ID</dt>
                    <dd className="truncate font-mono text-[11px] text-charcoal">
                      {selectedOrder.payment?.transactionId ?? "Not assigned"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Payment Date</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.payment?.paidAt ?? null)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Refund Status</dt>
                    <dd>
                      <RefundStatusBadge status={selectedOrder.payment?.refundStatus} />
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Refunded Date</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedOrder.payment?.refundedAt ?? null)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Buyer & Seller Information */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    Buyer Information
                  </p>
                  <p className="mt-2 font-semibold text-charcoal">
                    {selectedOrder.buyer?.name ?? "—"}
                  </p>
                  <p className="mt-0.5 text-[#8B8585]">{selectedOrder.buyer?.email ?? "—"}</p>
                </div>
                <div className="rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    Seller Information
                  </p>
                  <p className="mt-2 font-semibold text-charcoal">
                    {selectedOrder.seller?.name ?? "—"}
                  </p>
                  <p className="mt-0.5 text-[#8B8585]">{selectedOrder.seller?.email ?? "—"}</p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className={cn(
                  "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                  focusRing,
                )}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
