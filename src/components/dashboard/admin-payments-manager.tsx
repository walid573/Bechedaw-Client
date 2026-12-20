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
  Package,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"

import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
} from "@/components/dashboard/dashboard-layout"

type PaymentStatus = "pending" | "paid" | "failed" | "expired" | "refunded"
type PaymentProvider = "stripe"
type OrderStatus = "pending" | "paid" | "delivered" | "failed" | "cancelled"

interface SamplePayment {
  id: string
  paymentId: string
  orderNumber: string
  orderStatus: OrderStatus
  buyer: { name: string; email: string }
  amount: number
  currency: "BDT"
  provider: PaymentProvider
  status: PaymentStatus
  transactionId: string | null
  createdAt: string
  paidAt: string | null
  failureReason: string | null
  requiresManualReview: boolean
  manualReviewReason: string | null
  listing: { title: string; price: number; image: string | null }
}

// Illustrative sample values only. Statuses and provider match the backend
// enums (PAYMENT_STATUSES, provider "stripe") — no invented payment states.
const SAMPLE_PAYMENTS: SamplePayment[] = [
  {
    id: "pay-1",
    paymentId: "PAY-9051042",
    orderNumber: "ORD-8421",
    orderStatus: "pending",
    buyer: { name: "Tasnim Rahman", email: "tasnim.rahman@gmail.com" },
    amount: 45000,
    currency: "BDT",
    provider: "stripe",
    status: "pending",
    transactionId: "cs_test_a1B2c3D4e5F6",
    createdAt: "2026-12-18T14:20:00.000Z",
    paidAt: null,
    failureReason: null,
    requiresManualReview: true,
    manualReviewReason: "Checkout session expired before confirmation; verifying gateway events.",
    listing: {
      title: "Apple iPhone 13 — 128GB",
      price: 45000,
      image:
        "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-2",
    paymentId: "PAY-9048817",
    orderNumber: "ORD-8416",
    orderStatus: "paid",
    buyer: { name: "Nadia Islam", email: "nadia.islam@outlook.com" },
    amount: 18500,
    currency: "BDT",
    provider: "stripe",
    status: "paid",
    transactionId: "pi_3Qx8Ab2eZvKYlo2C1",
    createdAt: "2026-12-16T11:05:00.000Z",
    paidAt: "2026-12-16T11:08:00.000Z",
    failureReason: null,
    requiresManualReview: false,
    manualReviewReason: null,
    listing: {
      title: "Sony WH-1000XM4 Headphones",
      price: 18500,
      image:
        "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-3",
    paymentId: "PAY-9045109",
    orderNumber: "ORD-8409",
    orderStatus: "paid",
    buyer: { name: "Farhan Kabir", email: "farhan.kabir@gmail.com" },
    amount: 6200,
    currency: "BDT",
    provider: "stripe",
    status: "paid",
    transactionId: "pi_3Qx4Cd9fGhIJkl4M2",
    createdAt: "2026-12-14T16:45:00.000Z",
    paidAt: "2026-12-14T16:49:00.000Z",
    failureReason: null,
    requiresManualReview: false,
    manualReviewReason: null,
    listing: {
      title: "Mechanical Keyboard (Keychron K2)",
      price: 6200,
      image:
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-4",
    paymentId: "PAY-9039884",
    orderNumber: "ORD-8381",
    orderStatus: "delivered",
    buyer: { name: "Tanvir Hasan", email: "tanvir.hasan@gmail.com" },
    amount: 38000,
    currency: "BDT",
    provider: "stripe",
    status: "paid",
    transactionId: "pi_3Qw9Ef1gHiJKlm5N3",
    createdAt: "2026-12-09T09:30:00.000Z",
    paidAt: "2026-12-09T09:33:00.000Z",
    failureReason: null,
    requiresManualReview: false,
    manualReviewReason: null,
    listing: {
      title: "Canon EOS M50 Mirrorless Camera",
      price: 38000,
      image:
        "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-5",
    paymentId: "PAY-9032110",
    orderNumber: "ORD-8365",
    orderStatus: "delivered",
    buyer: { name: "Mahmudul Haque", email: "mahmudul.h@gmail.com" },
    amount: 4500,
    currency: "BDT",
    provider: "stripe",
    status: "paid",
    transactionId: "pi_3Qv7Gh2iJkLMno6P4",
    createdAt: "2026-12-04T18:10:00.000Z",
    paidAt: "2026-12-04T18:14:00.000Z",
    failureReason: null,
    requiresManualReview: false,
    manualReviewReason: null,
    listing: {
      title: "Classic Leather Wristwatch",
      price: 4500,
      image:
        "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-6",
    paymentId: "PAY-9024778",
    orderNumber: "ORD-8342",
    orderStatus: "failed",
    buyer: { name: "Rafiul Karim", email: "rafiul.karim@gmail.com" },
    amount: 12400,
    currency: "BDT",
    provider: "stripe",
    status: "failed",
    transactionId: "cs_test_f9E8d7C6b5A4",
    createdAt: "2026-11-28T13:15:00.000Z",
    paidAt: null,
    failureReason: "Card was declined by the issuing bank.",
    requiresManualReview: false,
    manualReviewReason: null,
    listing: {
      title: "Minimalist Study Desk (Teak Wood)",
      price: 12400,
      image:
        "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-7",
    paymentId: "PAY-9019004",
    orderNumber: "ORD-8319",
    orderStatus: "cancelled",
    buyer: { name: "Zahin Karim", email: "zahin.karim@gmail.com" },
    amount: 3200,
    currency: "BDT",
    provider: "stripe",
    status: "expired",
    transactionId: null,
    createdAt: "2026-11-21T10:00:00.000Z",
    paidAt: null,
    failureReason: null,
    requiresManualReview: true,
    manualReviewReason: "Session ended without completion; confirming no duplicate charge exists.",
    listing: {
      title: "Running Sneakers (Size 42)",
      price: 3200,
      image:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=200&q=80",
    },
  },
  {
    id: "pay-8",
    paymentId: "PAY-9011026",
    orderNumber: "ORD-8290",
    orderStatus: "delivered",
    buyer: { name: "Farhana Akter", email: "farhana.akter@gmail.com" },
    amount: 7800,
    currency: "BDT",
    provider: "stripe",
    status: "refunded",
    transactionId: "pi_3Qu1Ij3kLmNOpq7R5",
    createdAt: "2026-11-12T15:40:00.000Z",
    paidAt: "2026-11-12T15:44:00.000Z",
    failureReason: null,
    requiresManualReview: true,
    manualReviewReason: "Refund issued after buyer cancellation; awaiting finance reconciliation.",
    listing: {
      title: "Minimalist Wooden Desk Lamp",
      price: 7800,
      image:
        "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=200&q=80",
    },
  },
]

const STATUS_TABS: Array<{ label: string; value: PaymentStatus | "" }> = [
  { label: "All Transactions", value: "" },
  { label: "Paid", value: "paid" },
  { label: "Pending", value: "pending" },
  { label: "Failed", value: "failed" },
  { label: "Expired", value: "expired" },
  { label: "Refunded", value: "refunded" },
]

// Date filters are relative to the newest sample payment so the demo stays
// self-consistent without depending on a hardcoded calendar date.
const LATEST_SAMPLE_PAYMENT_MS = SAMPLE_PAYMENTS.reduce((latest, payment) => {
  const ms = new Date(payment.createdAt).getTime()
  return ms > latest ? ms : latest
}, 0)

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

export function AdminPaymentsManager() {
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<PaymentStatus | "">("")
  const [providerFilter, setProviderFilter] = React.useState<PaymentProvider | "">("")
  const [dateRange, setDateRange] = React.useState<"all" | "7d" | "30d" | "90d">("all")
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest")
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(6)

  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [selectedPayment, setSelectedPayment] = React.useState<SamplePayment | null>(null)

  const detailDialogRef = React.useRef<HTMLDivElement | null>(null)
  const lastFocusedRef = React.useRef<HTMLElement | null>(null)

  function openPaymentDetails(payment: SamplePayment) {
    lastFocusedRef.current = document.activeElement as HTMLElement | null
    setSelectedPayment(payment)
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

  const kpis = React.useMemo(() => {
    let successfulAmount = 0
    let pendingAmount = 0
    let failedAmount = 0
    let totalAmount = 0
    let successful = 0
    let pending = 0
    let failed = 0

    for (const payment of SAMPLE_PAYMENTS) {
      totalAmount += payment.amount
      if (payment.status === "paid") {
        successful += 1
        successfulAmount += payment.amount
      } else if (payment.status === "pending") {
        pending += 1
        pendingAmount += payment.amount
      } else if (payment.status === "failed") {
        failed += 1
        failedAmount += payment.amount
      }
    }

    return {
      total: SAMPLE_PAYMENTS.length,
      totalAmount,
      successful,
      successfulAmount,
      pending,
      pendingAmount,
      failed,
      failedAmount,
    }
  }, [])

  const reviewPayments = React.useMemo(
    () => SAMPLE_PAYMENTS.filter((payment) => payment.requiresManualReview),
    [],
  )

  const filteredPayments = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const windowDays =
      dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : dateRange === "90d" ? 90 : null

    const list = SAMPLE_PAYMENTS.filter((payment) => {
      if (statusFilter && payment.status !== statusFilter) return false
      if (providerFilter && payment.provider !== providerFilter) return false
      if (windowDays !== null) {
        const paymentMs = new Date(payment.createdAt).getTime()
        if (LATEST_SAMPLE_PAYMENT_MS - paymentMs > windowDays * 24 * 60 * 60 * 1000) return false
      }
      if (q) {
        const haystack =
          `${payment.paymentId} ${payment.orderNumber} ${payment.buyer.name}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    return list.sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      return sortOrder === "oldest" ? diff : -diff
    })
  }, [search, statusFilter, providerFilter, dateRange, sortOrder])

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize))
  const safePage = Math.min(page, totalPages)
  const paginatedPayments = React.useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredPayments.slice(start, start + pageSize)
  }, [filteredPayments, safePage, pageSize])

  const hasActiveFilters =
    search.trim() !== "" ||
    statusFilter !== "" ||
    providerFilter !== "" ||
    dateRange !== "all" ||
    sortOrder !== "newest"

  function handleClearFilters() {
    setSearch("")
    setStatusFilter("")
    setProviderFilter("")
    setDateRange("all")
    setSortOrder("newest")
    setPage(1)
  }

  function handleRefresh() {
    if (refreshing) return
    setError(null)
    setRefreshing(true)
    setTimeout(() => setRefreshing(false), 300)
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
            <span className="font-semibold text-charcoal">Payments</span>
          </nav>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
            style={{ fontFamily: "var(--font-admin-heading)" }}
          >
            Payments Management
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Monitor transactions and review payment activity across the marketplace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full bg-[#F5E4DE] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-burgundy">
            Illustrative Sample Values
          </span>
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
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Total Transactions</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
                <Banknote className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {kpis.total}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">
              {formatBdt(kpis.totalAmount)} processed volume
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Successful Payments</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {kpis.successful}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">
              {formatBdt(kpis.successfulAmount)} settled
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Pending Payments</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                <Clock3 className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {kpis.pending}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">
              {formatBdt(kpis.pendingAmount)} awaiting confirmation
            </p>
          </div>

          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#8B8585]">Failed Payments</p>
              <span className="flex size-8 items-center justify-center rounded-full bg-red-50 text-red-700">
                <AlertCircle className="size-4" aria-hidden="true" />
              </span>
            </div>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {kpis.failed}
            </p>
            <p className="mt-1 text-[11px] text-[#8B8585]">
              {formatBdt(kpis.failedAmount)} declined
            </p>
          </div>
        </div>
      </section>

      {/* Status Tabs */}
      <section aria-label="Payment status tabs">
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
      <section aria-label="Search and filter payments">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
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
              setStatusFilter(e.target.value as PaymentStatus | "")
              setPage(1)
            }}
            aria-label="Filter by payment status"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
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
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-2",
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
            aria-label="Sort payments"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal lg:col-span-1",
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
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl border border-[#F1D4CA] bg-white text-burgundy">
              <ShieldAlert className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                className="text-sm font-bold text-charcoal"
                style={{ fontFamily: "var(--font-admin-heading)" }}
              >
                Manual Review Queue
              </h2>
              <p className="mt-0.5 text-[11px] text-[#8B8585]">
                Inspection only — gateway webhooks remain authoritative for confirmation.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-burgundy">
            {reviewPayments.length} flagged
          </span>
        </div>

        {reviewPayments.length === 0 ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#F1D4CA] bg-white px-4 py-3 text-xs text-[#8B8585]">
            <CheckCircle2 className="size-4 text-emerald-600" aria-hidden="true" />
            No payments currently require manual review.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {reviewPayments.map((payment) => (
              <div
                key={payment.id}
                className="rounded-xl border border-[#F1D4CA] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-burgundy">{payment.paymentId}</p>
                    <p className="mt-0.5 text-[11px] text-[#8B8585]">
                      Order {payment.orderNumber}
                    </p>
                  </div>
                  <PaymentStatusBadge status={payment.status} />
                </div>
                <p className="mt-2 text-sm font-bold text-charcoal">{formatBdt(payment.amount)}</p>
                <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[#8B8585]">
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
              : `${filteredPayments.length} payment${filteredPayments.length === 1 ? "" : "s"} found.`}
        </p>

        {error ? (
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
              No payments match your filters
            </p>
            <p className="mt-1 text-xs text-[#8B8585]">
              Try clearing your search or selecting a different payment status.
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
              <table className="w-full min-w-[1120px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#F3E7E2] text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    <th className="px-5 py-3.5">Payment ID</th>
                    <th className="px-4 py-3.5">Order Number</th>
                    <th className="px-4 py-3.5">Buyer</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Currency</th>
                    <th className="px-4 py-3.5">Provider</th>
                    <th className="px-4 py-3.5">Payment Status</th>
                    <th className="px-4 py-3.5">Transaction Date</th>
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
                        {payment.orderNumber}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        {payment.buyer.name}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-charcoal">
                        {formatBdt(payment.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {payment.currency}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-charcoal">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EFE2DC] bg-white px-2 py-1 text-[11px] font-semibold capitalize text-charcoal/80">
                          <CreditCard className="size-3 text-burgundy" aria-hidden="true" />
                          {payment.provider}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <PaymentStatusBadge status={payment.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(payment.createdAt)}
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
                      <p className="text-xs font-bold text-burgundy">{payment.paymentId}</p>
                      <p className="text-[11px] text-[#8B8585]">Order {payment.orderNumber}</p>
                    </div>
                    <PaymentStatusBadge status={payment.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B8585]">
                    <span>
                      Buyer: <strong className="text-charcoal">{payment.buyer.name}</strong> ·{" "}
                      <span className="capitalize">{payment.provider}</span>
                    </span>
                    <ManualReviewBadge required={payment.requiresManualReview} />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <span className="font-bold text-charcoal">
                      {formatBdt(payment.amount)}{" "}
                      <span className="font-normal text-[#8B8585]">
                        · {payment.currency} · {formatDate(payment.createdAt)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => openPaymentDetails(payment)}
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
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    id="payment-detail-title"
                    className="text-lg font-bold text-charcoal"
                    style={{ fontFamily: "var(--font-admin-heading)" }}
                  >
                    Payment {selectedPayment.paymentId}
                  </h2>
                  <PaymentStatusBadge status={selectedPayment.status} />
                </div>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Created {formatDate(selectedPayment.createdAt)} · Read-only inspection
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
                  <dd className="truncate font-mono text-[11px] text-charcoal">
                    {selectedPayment.transactionId ?? "Not assigned"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Created Date</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.createdAt)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#8B8585]">Paid Date</dt>
                  <dd className="font-semibold text-charcoal">
                    {formatDate(selectedPayment.paidAt)}
                  </dd>
                </div>
              </dl>

              {/* Related Order */}
              <div className="rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Related Order
                </p>
                <div className="mt-3 flex items-center gap-3.5">
                  {selectedPayment.listing.image ? (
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
                      {selectedPayment.listing.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8B8585]">
                      Order <span className="font-semibold text-charcoal">{selectedPayment.orderNumber}</span>
                      {" · "}
                      <span className="capitalize">{selectedPayment.orderStatus}</span>
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-burgundy">
                      {formatBdt(selectedPayment.listing.price)} ({selectedPayment.currency})
                    </p>
                  </div>
                </div>
              </div>

              {/* Buyer Information */}
              <div className="rounded-xl border border-[#F3E7E2] bg-white p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Buyer Information
                </p>
                <p className="mt-2 font-semibold text-charcoal">{selectedPayment.buyer.name}</p>
                <p className="mt-0.5 text-[#8B8585]">{selectedPayment.buyer.email}</p>
              </div>

              {/* Additional Information */}
              <div className="rounded-xl border border-[#F1D4CA] bg-[#FDF7F3] p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Additional Information
                </p>
                <dl className="mt-2 space-y-2">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#8B8585]">Failure Reason</dt>
                    <dd className="max-w-[65%] text-right font-semibold text-charcoal">
                      {selectedPayment.failureReason ?? "—"}
                    </dd>
                  </div>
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
                </dl>
                <p className="mt-3 border-t border-[#F1D4CA] pt-3 text-[11px] leading-relaxed text-[#8B8585]">
                  This view is for inspection only. Payment confirmation is driven by provider
                  webhooks; no manual status changes are available here.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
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
    </div>
  )
}
