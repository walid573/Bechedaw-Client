"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Loader2,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  AdminApiError,
  fetchAdminPayments,
  refundAdminPayment,
  type AdminPaymentItem,
  type AdminPaymentStatus,
  type AdminPaymentProvider,
  type AdminOrderStatus,
  type AdminRefundStatus,
  type AdminPaymentsResponse,
} from "@/lib/api/admin"

import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
} from "@/components/dashboard/dashboard-layout"

type PaymentStatus = AdminPaymentStatus
type PaymentProvider = AdminPaymentProvider
type OrderStatus = AdminOrderStatus

/** One live row from `GET /api/v1/admin/payments` (admin DTO). */
type PaymentRow = AdminPaymentItem

type StatusTab =
  | { label: string; kind: "status"; value: PaymentStatus | "" }
  | { label: string; kind: "manual_review"; value: "" }
  | { label: string; kind: "refund_processing"; value: "" }

const STATUS_TABS: StatusTab[] = [
  { label: "All Payments", kind: "status", value: "" },
  { label: "Paid", kind: "status", value: "paid" },
  { label: "Pending", kind: "status", value: "pending" },
  { label: "Failed", kind: "status", value: "failed" },
  { label: "Expired", kind: "status", value: "expired" },
  { label: "Refunded", kind: "status", value: "refunded" },
  { label: "Manual Review", kind: "manual_review", value: "" },
  { label: "Refund Processing", kind: "refund_processing", value: "" },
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

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        PAID
      </span>
    )
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
        PENDING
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
  if (status === "expired") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E8DCD7] bg-[#F6EFEA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal/70">
        EXPIRED
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
      REFUNDED
    </span>
  )
}

function ManualReviewBadge({ required }: { required: boolean }) {
  if (!required) {
    return <span className="text-xs text-[#8B8585]">—</span>
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
      <AlertTriangle className="size-3" aria-hidden="true" />
      Review
    </span>
  )
}

function RefundStatusBadge({ status }: { status: AdminRefundStatus }) {
  if (status === "none") {
    return <span className="text-xs text-[#8B8585]">—</span>
  }
  if (status === "processing") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-700">
        <Clock3 className="size-3" aria-hidden="true" />
        Processing
      </span>
    )
  }
  if (status === "succeeded") {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
        Refunded
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
      Failed
    </span>
  )
}

function OrderStatusBadge({ status }: { status: OrderStatus | null | undefined }) {
  if (!status) return <span className="text-xs text-[#8B8585]">—</span>
  const closed = status === "cancelled" || status === "refunded"
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        closed
          ? "border-red-200 bg-red-50 text-red-700"
          : status === "delivered"
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-700"
            : "border-[#F1D4CA] bg-[#FDF1EC] text-burgundy",
      )}
    >
      {status}
    </span>
  )
}

function refundActionLabel(payment: PaymentRow): string {
  if (payment.refundStatus === "processing") return "Retry Refund Reconciliation"
  if (payment.refundStatus === "failed") return "Retry Refund"
  return "Refund Payment"
}

export function AdminPaymentsManager() {
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<PaymentStatus | "">("")
  const [manualReviewFilter, setManualReviewFilter] = React.useState<"true" | "">("")
  const [refundProcessingFilter, setRefundProcessingFilter] = React.useState(false)
  const [providerFilter, setProviderFilter] = React.useState<PaymentProvider | "">("")
  const [dateRange, setDateRange] = React.useState<"all" | "7d" | "30d" | "90d">("all")
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(6)

  const [items, setItems] = React.useState<PaymentRow[]>([])
  const [meta, setMeta] = React.useState<AdminPaymentsResponse["meta"] | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [reviewItems, setReviewItems] = React.useState<PaymentRow[]>([])
  const [selectedPayment, setSelectedPayment] = React.useState<PaymentRow | null>(null)

  // Refund action state (confirmation dialog + safe result reporting).
  const [refundTarget, setRefundTarget] = React.useState<PaymentRow | null>(null)
  const [refunding, setRefunding] = React.useState(false)
  const [refundError, setRefundError] = React.useState<string | null>(null)
  const [refundNotice, setRefundNotice] = React.useState<string | null>(null)

  const detailDialogRef = React.useRef<HTMLDivElement | null>(null)
  const lastFocusedRef = React.useRef<HTMLElement | null>(null)
  const requestIdRef = React.useRef(0)

  function openPaymentDetails(payment: PaymentRow) {
    lastFocusedRef.current = document.activeElement as HTMLElement | null
    setRefundError(null)
    setRefundNotice(null)
    setRefundTarget(null)
    setSelectedPayment(payment)
  }

  function selectTab(tab: StatusTab) {
    if (tab.kind === "status") {
      setStatusFilter(tab.value)
      setManualReviewFilter("")
      setRefundProcessingFilter(false)
    } else if (tab.kind === "manual_review") {
      setStatusFilter("")
      setManualReviewFilter("true")
      setRefundProcessingFilter(false)
    } else {
      setStatusFilter("")
      setManualReviewFilter("")
      setRefundProcessingFilter(true)
    }
    setPage(1)
  }

  function isTabActive(tab: StatusTab): boolean {
    if (tab.kind === "status") {
      return statusFilter === tab.value && manualReviewFilter === "" && !refundProcessingFilter
    }
    if (tab.kind === "manual_review") {
      return manualReviewFilter === "true" && statusFilter === "" && !refundProcessingFilter
    }
    return refundProcessingFilter && statusFilter === "" && manualReviewFilter === ""
  }

  function handleStatusSelectChange(value: PaymentStatus | "") {
    setStatusFilter(value)
    setManualReviewFilter("")
    setRefundProcessingFilter(false)
    setPage(1)
  }

  async function handleConfirmRefund() {
    if (!refundTarget || refunding) return
    setRefunding(true)
    setRefundError(null)
    try {
      const result = await refundAdminPayment(refundTarget.id)
      setSelectedPayment(result.payment)
      setItems((prev) =>
        prev.map((payment) => (payment.id === result.payment.id ? result.payment : payment)),
      )
      setReviewItems((prev) => {
        const updated = prev.map((payment) =>
          payment.id === result.payment.id ? result.payment : payment,
        )
        return result.payment.requiresManualReview
          ? updated
          : updated.filter((payment) => payment.id !== result.payment.id)
      })
      setRefundTarget(null)
      setRefundNotice(result.message)
      void load({ quiet: true })
    } catch (err) {
      setRefundError(
        err instanceof AdminApiError
          ? err.message
          : "Could not process the refund. Please try again.",
      )
    } finally {
      setRefunding(false)
    }
  }

  // Production-ready dialog behaviour: lock background scroll, move focus
  // into the dialog, and restore it to the trigger on close (including Esc).
  React.useEffect(() => {
    if (!selectedPayment) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    detailDialogRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedPayment(null)
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
      lastFocusedRef.current?.focus()
    }
  }, [selectedPayment])

  const load = React.useCallback(
    async (options: { quiet?: boolean } = {}) => {
      const requestId = requestIdRef.current + 1
      requestIdRef.current = requestId
      if (options.quiet) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError(null)
      try {
        // The backend owns filtering, sorting and pagination for payments.
        const response = await fetchAdminPayments({
          search,
          status: statusFilter,
          provider: providerFilter,
          refundStatus: refundProcessingFilter ? "processing" : "",
          requiresManualReview: manualReviewFilter,
          dateRange,
          sort: sortOrder,
          page,
          limit: pageSize,
        })
        if (requestIdRef.current !== requestId) return
        setItems(response.items)
        setMeta(response.meta)

        // The manual-review queue mirrors the whole matching set, not just the
        // current page, so it is fetched separately and bounded.
        const reviewResponse = await fetchAdminPayments({
          search,
          provider: providerFilter,
          dateRange,
          sort: sortOrder,
          requiresManualReview: "true",
          page: 1,
          limit: 6,
        })
        if (requestIdRef.current !== requestId) return
        setReviewItems(reviewResponse.items)
      } catch {
        if (requestIdRef.current !== requestId) return
        setError("Could not load payments. Please check your connection and try again.")
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [search, statusFilter, manualReviewFilter, refundProcessingFilter, providerFilter, dateRange, sortOrder, page, pageSize],
  )

  // Debounced reload whenever filters, sort, page or page size change.
  React.useEffect(() => {
    const timer = setTimeout(() => {
      void load()
    }, 250)
    return () => clearTimeout(timer)
  }, [load])

  // KPI cards are driven entirely by the backend's counts + amount totals.
  const counts = meta?.counts
  const kpis = React.useMemo(
    () => ({
      total: counts?.total ?? 0,
      totalAmount: counts?.totals.all ?? 0,
      successful: counts?.paid ?? 0,
      successfulAmount: counts?.totals.paid ?? 0,
      pending: counts?.pending ?? 0,
      pendingAmount: counts?.totals.pending ?? 0,
      failed: counts?.failed ?? 0,
      failedAmount: counts?.totals.failed ?? 0,
      expired: counts?.expired ?? 0,
      refunded: counts?.refunded ?? 0,
      refundedAmount: counts?.totals.refunded ?? 0,
      refundProcessing: counts?.refundProcessing ?? 0,
      manualReview: counts?.requiresManualReview ?? 0,
    }),
    [counts],
  )

  const reviewPayments = reviewItems
  const filteredPayments = items
  const totalPages = Math.max(1, meta?.totalPages ?? 1)
  const safePage = Math.min(page, totalPages)
  const paginatedPayments = filteredPayments

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "" ||
    manualReviewFilter !== "" ||
    refundProcessingFilter ||
    providerFilter !== "" ||
    dateRange !== "all" ||
    sortOrder !== "newest"

  function handleClearFilters() {
    setSearch("")
    setStatusFilter("")
    setManualReviewFilter("")
    setRefundProcessingFilter(false)
    setProviderFilter("")
    setDateRange("all")
    setSortOrder("newest")
    setPage(1)
  }

  function handleRefresh() {
    if (refreshing || loading) return
    void load({ quiet: true })
  }

    return (
    <div className="min-w-0 space-y-6">
      {/* Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-xs text-[#8B8585]">
            <Link href="/dashboard/admin" className="hover:text-burgundy">
              Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-charcoal">Payments</span>
          </nav>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
           
          >
            Payments Management
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Monitor transactions and review payment activity across the marketplace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-xl border border-[#EFE2DC] bg-white px-3.5 text-xs font-semibold text-charcoal shadow-xs transition-colors hover:border-burgundy/30 hover:bg-warm-ivory disabled:opacity-60",
              focusRing,
            )}
          >
            <RefreshCw
              className={cn("size-3.5 text-burgundy", refreshing && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </header>

      {/* Payment Statistics */}
      <section aria-label="Payment statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Total Transactions</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
                <Banknote className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {kpis.total}
            </p>
            <p className="mt-1 break-words text-[11px] text-[#8B8585]">
              {formatBdt(kpis.totalAmount)} processed volume
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Successful Payments</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {kpis.successful}
            </p>
            <p className="mt-1 break-words text-[11px] text-[#8B8585]">
              {formatBdt(kpis.successfulAmount)} net retained ·{" "}
              {formatBdt(kpis.refundedAmount)} refunded
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Pending Payments</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                <Clock3 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {kpis.pending}
            </p>
            <p className="mt-1 break-words text-[11px] text-[#8B8585]">
              {formatBdt(kpis.pendingAmount)} awaiting confirmation
            </p>
          </div>

          <div className="min-w-0 rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Failed Payments</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-red-50 text-red-700">
                <AlertCircle className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {kpis.failed}
            </p>
            <p className="mt-1 break-words text-[11px] text-[#8B8585]">
              {formatBdt(kpis.failedAmount)} declined
            </p>
          </div>
        </div>
      </section>

      {/* Status Tabs */}
      <section aria-label="Payment status tabs">
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-x-visible lg:pb-0">
          {STATUS_TABS.map((tab) => {
            const active = isTabActive(tab)
            // Every status tab shows its live count from the backend's
            // filter-aware totals, so an empty tab (e.g. Pending with no
            // in-flight checkouts) is explicit rather than mysterious.
            const countBadge =
              tab.kind === "manual_review"
                ? kpis.manualReview
                : tab.kind === "refund_processing"
                  ? kpis.refundProcessing
                  : tab.kind === "status"
                    ? tab.value === ""
                      ? kpis.total
                      : tab.value === "paid"
                        ? kpis.successful
                        : tab.value === "pending"
                          ? kpis.pending
                          : tab.value === "failed"
                            ? kpis.failed
                            : tab.value === "expired"
                              ? kpis.expired
                              : kpis.refunded
                    : null
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => selectTab(tab)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors",
                  focusRing,
                  active
                    ? "bg-burgundy text-white shadow-sm"
                    : "border border-[#EFE2DC] bg-white text-charcoal/80 hover:bg-warm-ivory hover:text-burgundy",
                )}
              >
                {tab.label}
                {countBadge !== null && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                      active ? "bg-white/20 text-white" : "bg-warm-ivory text-burgundy",
                    )}
                  >
                    {countBadge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* Search & Filters */}
      <section aria-label="Search and filter payments">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative min-w-0 lg:col-span-4">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search payment ID, order number, buyer..."
              aria-label="Search by payment ID, order number, or buyer name"
              className={cn(
                "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white pl-9 pr-3 text-xs text-charcoal placeholder:text-[#8B8585]",
                focusRing,
              )}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              handleStatusSelectChange(e.target.value as PaymentStatus | "")
            }}
            aria-label="Filter by payment status"
            className={cn(
              "h-10 w-full min-w-0 rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
              focusRing,
            )}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
            <option value="expired">Expired</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={providerFilter}
            onChange={(e) => {
              setProviderFilter(e.target.value as PaymentProvider | "")
              setPage(1)
            }}
            aria-label="Filter by payment provider"
            className={cn(
              "h-10 w-full min-w-0 rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
              focusRing,
            )}
          >
            <option value="">All Providers</option>
            <option value="stripe">Stripe</option>
          </select>

          <select
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as "all" | "7d" | "30d" | "90d")
              setPage(1)
            }}
            aria-label="Filter by date range"
            className={cn(
              "h-10 w-full min-w-0 rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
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
            aria-label="Sort payments"
            className={cn(
              "h-10 w-full min-w-0 rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-1",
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
              "h-10 rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45 lg:col-span-1",
              focusRing,
            )}
          >
            Clear Filters
          </button>
        </div>
      </section>

      {/* Manual Review Section */}
      <section
        aria-label="Payments requiring manual review"
        className="rounded-2xl border border-[#F1D4CA] bg-[#FDF7F3] p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-[#F1D4CA] bg-white text-burgundy">
              <ShieldAlert className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                className="text-sm font-bold text-charcoal"
               
              >
                Manual Review Queue
              </h2>
              <p className="mt-0.5 break-words text-[11px] text-[#8B8585]">
                Inspect flagged payments and initiate a full Stripe refund where eligible.
                Gateway webhooks remain authoritative for refund confirmation.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center rounded-full border border-[#F1D4CA] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-burgundy">
            {reviewPayments.length} flagged
          </span>
        </div>

        {reviewPayments.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#F1D4CA] bg-white px-4 py-3 text-xs text-[#8B8585]">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
            No payments currently require manual review.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {reviewPayments.map((payment) => (
              <div
                key={payment.id}
                className="min-w-0 rounded-xl border border-[#F1D4CA] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-all text-xs font-bold text-burgundy">{payment.paymentId}</p>
                    <p className="mt-0.5 text-[11px] text-[#8B8585]">
                      Order {payment.order?.orderNumber ?? "—"}
                    </p>
                  </div>
                  <PaymentStatusBadge status={payment.status} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-charcoal">
                    {formatBdt(payment.amount)}{" "}
                    <span className="text-[11px] font-normal text-[#8B8585]">
                      {payment.currency}
                    </span>
                  </p>
                  {payment.refundStatus !== "none" && (
                    <RefundStatusBadge status={payment.refundStatus} />
                  )}
                </div>
                <p className="mt-1.5 line-clamp-3 break-words text-[11px] leading-relaxed text-[#8B8585]">
                  {payment.manualReviewReason ?? "Reason not recorded."}
                </p>
                <button
                  type="button"
                  onClick={() => openPaymentDetails(payment)}
                  className={cn(
                    "mt-3 inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory",
                    focusRing,
                  )}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Payments Table / Cards */}
      <section aria-label="Marketplace payments" className={DASHBOARD_DATA_MIN_HEIGHT}>
        <p className="sr-only" aria-live="polite">
          {refreshing
            ? "Refreshing payments."
            : error
              ? error
              : `${meta?.total ?? 0} payment${(meta?.total ?? 0) === 1 ? "" : "s"} found.`}
        </p>

        {loading ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-[#EFE2DC] bg-white p-10 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <RefreshCw className="size-8 animate-spin text-peach" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-charcoal">Loading payments…</p>
            <p className="mt-1 text-xs text-[#8B8585]">Fetching the latest marketplace transactions.</p>
          </div>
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
        ) : paginatedPayments.length === 0 ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-[#EFE2DC] bg-white p-10 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <CreditCard className="size-9 text-peach" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-charcoal">
              {refundProcessingFilter
                ? "No refunds currently processing."
                : hasActiveFilters
                  ? "No payments match your filters"
                  : "No payments yet"}
            </p>
            <p className="mt-1 text-xs text-[#8B8585]">
              {refundProcessingFilter
                ? "Refunds appear here after an admin initiates one and until Stripe confirms the final state."
                : hasActiveFilters
                  ? "Try clearing your search or selecting a different payment status."
                  : "Payments will appear here once buyers start checking out."}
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
              <table className="w-full min-w-[1560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#F3E7E2] text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    <th className="px-5 py-3.5">Payment ID</th>
                    <th className="px-4 py-3.5">Order Number</th>
                    <th className="px-4 py-3.5">Buyer</th>
                    <th className="px-4 py-3.5">Seller</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-4 py-3.5">Order Status</th>
                    <th className="px-4 py-3.5">Refund Status</th>
                    <th className="px-4 py-3.5">Created</th>
                    <th className="px-4 py-3.5">Paid</th>
                    <th className="px-4 py-3.5">Refunded</th>
                    <th className="px-4 py-3.5">Manual Review</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5] text-sm">
                  {paginatedPayments.map((payment) => (
                    <tr key={payment.id} className="transition-colors hover:bg-warm-ivory/35">
                      <td className="px-5 py-3.5 text-xs font-semibold text-charcoal">
                        {payment.paymentId}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {payment.order?.orderNumber ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {payment.buyer?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {payment.seller?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-charcoal">
                        {formatBdt(payment.amount)}{" "}
                        <span className="text-[10px] font-normal text-[#8B8585]">
                          {payment.currency}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <PaymentStatusBadge status={payment.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <OrderStatusBadge status={payment.order?.orderStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <RefundStatusBadge status={payment.refundStatus} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(payment.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(payment.paidAt)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(payment.refundedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <ManualReviewBadge required={payment.requiresManualReview} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => openPaymentDetails(payment)}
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
              {paginatedPayments.map((payment) => (
                <div key={payment.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-all text-xs font-bold text-burgundy">{payment.paymentId}</p>
                      <p className="text-[11px] text-[#8B8585]">Order {payment.order?.orderNumber ?? "—"}</p>
                    </div>
                    <PaymentStatusBadge status={payment.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B8585]">
                    <span>
                      Buyer: <strong className="text-charcoal">{payment.buyer?.name ?? "—"}</strong> ·
                      Seller: <strong className="text-charcoal">{payment.seller?.name ?? "—"}</strong>
                    </span>
                    <span className="inline-flex flex-wrap items-center gap-1.5">
                      <PaymentStatusBadge status={payment.status} />
                      <RefundStatusBadge status={payment.refundStatus} />
                      <ManualReviewBadge required={payment.requiresManualReview} />
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8B8585]">
                    <span>Order status: </span>
                    <OrderStatusBadge status={payment.order?.orderStatus} />
                    <span>Paid: {formatDate(payment.paidAt)}</span>
                    {payment.refundedAt && <span>Refunded: {formatDate(payment.refundedAt)}</span>}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="min-w-0 break-words font-bold text-charcoal">
                      {formatBdt(payment.amount)}{" "}
                      <span className="font-normal text-[#8B8585]">
                        · {payment.currency} · {formatDate(payment.createdAt)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openPaymentDetails(payment)}
                      className={cn(
                        "inline-flex h-8 shrink-0 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal",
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
                  <strong className="text-charcoal">{totalPages}</strong> ({filteredPayments.length}{" "}
                  payments)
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
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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

      {/* Payment Details Modal */}
      {selectedPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="payment-detail-title"
        >
          <div
            ref={detailDialogRef}
            tabIndex={-1}
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    id="payment-detail-title"
                    className="text-lg font-bold text-charcoal"
                   
                  >
                    Payment {selectedPayment.paymentId}
                  </h2>
                  <PaymentStatusBadge status={selectedPayment.status} />
                </div>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Created {formatDate(selectedPayment.createdAt)} · Admin payment management
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
                aria-label="Close payment details"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Payment Information */}
              <dl className="space-y-2.5 rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Payment Information
                </p>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Payment ID</dt>
                  <dd className="font-semibold text-charcoal">{selectedPayment.paymentId}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Payment Status</dt>
                  <dd>
                    <PaymentStatusBadge status={selectedPayment.status} />
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Provider</dt>
                  <dd className="font-semibold capitalize text-charcoal">
                    {selectedPayment.provider}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Amount</dt>
                  <dd className="font-bold text-charcoal">{formatBdt(selectedPayment.amount)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Currency</dt>
                  <dd className="font-semibold text-charcoal">{selectedPayment.currency}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Transaction ID</dt>
                  <dd className="min-w-0 truncate font-mono text-[11px] text-charcoal">
                    {selectedPayment.transactionId ?? "Not assigned"}
                  </dd>
                </div>
                {selectedPayment.failureReason && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Failure Reason</dt>
                    <dd className="max-w-[65%] text-right font-semibold text-charcoal">
                      {selectedPayment.failureReason}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Created Date</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.createdAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Updated Date</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.updatedAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Paid Date</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.paidAt)}
                  </dd>
                </div>
              </dl>

              {/* Refund Information */}
              <dl className="space-y-2.5 rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Refund Information
                </p>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Refund Status</dt>
                  <dd>
                    <RefundStatusBadge status={selectedPayment.refundStatus} />
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Refund Amount</dt>
                  <dd className="font-semibold text-charcoal">
                    {selectedPayment.refundAmount !== null
                      ? `${formatBdt(selectedPayment.refundAmount)} ${selectedPayment.currency}`
                      : "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Refund Requested</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.refundRequestedAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Refunded Date</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.refundedAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Refund Failed</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.refundFailedAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Stripe Refund ID</dt>
                  <dd className="min-w-0 truncate font-mono text-[11px] text-charcoal">
                    {selectedPayment.refundId ?? "Not assigned"}
                  </dd>
                </div>
                {selectedPayment.refundFailureReason && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Refund Failure</dt>
                    <dd className="max-w-[65%] text-right font-semibold text-charcoal">
                      {selectedPayment.refundFailureReason}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Related Order */}
              <div className="rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Related Order
                </p>
                {selectedPayment.order || selectedPayment.listing ? (
                  <div className="mt-3 flex items-center gap-3.5">
                    {selectedPayment.listing?.image ? (
                      <Image
                        src={selectedPayment.listing.image}
                        alt={selectedPayment.listing.title}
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
                        {selectedPayment.listing?.title ?? "Listing no longer available"}
                      </p>
                      <p className="mt-0.5 text-xs text-[#8B8585]">
                        Order{" "}
                        <span className="font-semibold text-charcoal">
                          {selectedPayment.order?.orderNumber ?? "—"}
                        </span>
                        {selectedPayment.order ? (
                          <>
                            {" · "}
                            <span className="capitalize">{selectedPayment.order.orderStatus}</span>
                          </>
                        ) : null}
                      </p>
                      {selectedPayment.listing ? (
                        <p className="mt-0.5 text-xs font-bold text-burgundy">
                          {formatBdt(selectedPayment.listing.price)} ({selectedPayment.currency})
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#EFE2DC] bg-white px-4 py-3 text-xs text-[#8B8585]">
                    <AlertCircle className="size-4 text-peach" aria-hidden="true" />
                    The related order or listing is no longer available.
                  </div>
                )}
              </div>

              {/* Buyer & Seller Information */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    Buyer Information
                  </p>
                  <p className="mt-2 font-semibold text-charcoal">
                    {selectedPayment.buyer?.name ?? "Buyer record no longer available"}
                  </p>
                  <p className="mt-0.5 text-[#8B8585]">{selectedPayment.buyer?.email ?? "—"}</p>
                </div>
                <div className="rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    Seller Information
                  </p>
                  <p className="mt-2 font-semibold text-charcoal">
                    {selectedPayment.seller?.name ?? "Seller record no longer available"}
                  </p>
                  <p className="mt-0.5 text-[#8B8585]">{selectedPayment.seller?.email ?? "—"}</p>
                </div>
              </div>

              {/* Manual Review Information */}
              <div className="rounded-xl border border-[#F1D4CA] bg-[#FDF7F3] p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Manual Review
                </p>
                <dl className="mt-2 space-y-2">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Manual Review Required</dt>
                    <dd>
                      <ManualReviewBadge required={selectedPayment.requiresManualReview} />
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Review Reason</dt>
                    <dd className="max-w-[65%] text-right font-semibold text-charcoal">
                      {selectedPayment.manualReviewReason ?? "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Review Resolved</dt>
                    <dd className="font-semibold text-charcoal">
                      {formatDate(selectedPayment.manualReviewResolvedAt)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 border-t border-[#F1D4CA] pt-3 text-[11px] leading-relaxed text-[#8B8585]">
                  Refund actions initiate a full Stripe refund. Payment and order statuses only
                  change after Stripe confirms the refund; manual status edits are not available.
                  {selectedPayment.refundStatus !== "none" &&
                    selectedPayment.refundStatus !== "succeeded" &&
                    ` ${
                      selectedPayment.refundIneligibleReason ??
                      "Check the refund state before retrying."
                    }`}
                </p>
              </div>

              {refundNotice && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-[#E5D4CE] bg-[#FDF7F3] px-4 py-3 text-xs text-charcoal"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
                  <span>{refundNotice}</span>
                </div>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              {selectedPayment.refundEligible ? (
                <button
                  type="button"
                  disabled={refunding}
                  onClick={() => {
                    setRefundError(null)
                    setRefundNotice(null)
                    setRefundTarget(selectedPayment)
                  }}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-60",
                    focusRing,
                  )}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  {refundActionLabel(selectedPayment)}
                </button>
              ) : selectedPayment.refundStatus !== "succeeded" &&
                selectedPayment.status === "paid" ? (
                <span className="text-[11px] text-[#8B8585]">
                  {selectedPayment.refundIneligibleReason ?? "Not eligible for a refund."}
                </span>
              ) : null}
              <button
                type="button"
                onClick={() => setSelectedPayment(null)}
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

      {/* Refund Confirmation Dialog */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="refund-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl border border-[#F1D4CA] bg-[#FDF7F3] text-burgundy">
                  <RotateCcw className="size-4" aria-hidden="true" />
                </span>
                <h2
                  id="refund-confirm-title"
                  className="text-lg font-bold text-charcoal"
                 
                >
                  Confirm Full Refund
                </h2>
              </div>
              <button
                type="button"
                disabled={refunding}
                onClick={() => setRefundTarget(null)}
                aria-label="Close refund confirmation"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy disabled:opacity-50",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 space-y-2.5 rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#8B8585]">Order Number</dt>
                <dd className="font-semibold text-charcoal">
                  {refundTarget.order?.orderNumber ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8B8585]">Payment ID</dt>
                <dd className="font-semibold text-charcoal">{refundTarget.paymentId}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#8B8585]">Full Refund Amount</dt>
                <dd className="font-bold text-burgundy">
                  {formatBdt(refundTarget.amount)} ({refundTarget.currency})
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-[#8B8585]">
              This action initiates a full refund of this payment through Stripe (test mode).
              The payment and order are only marked as refunded after Stripe confirms the
              refund. Refunds cannot be undone from Bechedaw.
            </p>

            {refundError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{refundError}</span>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={refunding}
                onClick={() => setRefundTarget(null)}
                className={cn(
                  "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory disabled:opacity-50",
                  focusRing,
                )}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={refunding}
                onClick={() => void handleConfirmRefund()}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-60",
                  focusRing,
                )}
              >
                {refunding ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    Initiating refund…
                  </>
                ) : (
                  <>
                    <RotateCcw className="size-3.5" aria-hidden="true" />
                    Confirm Refund
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
