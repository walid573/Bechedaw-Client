"use client"

import * as React from "react"
import Image from "next/image"
import {
  AlertCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Package,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "@/components/ui/toast"
import {
  approveAdminListing,
  fetchAdminListings,
  fetchPublicCategories,
  rejectAdminListing,
  removeAdminListing,
  type AdminListingItem,
  type AdminListingSort,
  type AdminListingStatus,
  type AdminListingsCounts,
} from "@/lib/api/admin"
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
import { formatConditionLabel } from "@/lib/conditions"
import { cn } from "@/lib/utils"

import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
  DashboardTableSkeleton,
} from "@/components/dashboard/dashboard-layout"

const PAGE_LIMIT = 10

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function formatDate(iso: string | null): string {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

function formatBdt(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString("en-IN")}`
}

function ListingStatusBadge({ status }: { status: AdminListingStatus }) {
  if (status === "removed") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E8DCD7] bg-[#F6EFEA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal/60">
        REMOVED
      </span>
    )
  }
  if (status === "active") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E5D4CE] bg-[#FDF2EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
        ACTIVE
      </span>
    )
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
        REJECTED
      </span>
    )
  }
  if (status === "sold") {
    return (
      <span className="inline-flex items-center rounded-full border border-[#E8DCD7] bg-[#F6EFEA] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal/80">
        SOLD
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#F1D4CA] bg-[#FDF1EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-burgundy">
      PENDING
    </span>
  )
}

const STATUS_TABS: Array<{ label: string; value: AdminListingStatus | "" }> = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Active", value: "active" },
  { label: "Rejected", value: "rejected" },
  { label: "Sold", value: "sold" },
  { label: "Removed", value: "removed" },
]

export function AdminListingsManager() {
  const [listings, setListings] = React.useState<AdminListingItem[]>([])
  const [counts, setCounts] = React.useState<AdminListingsCounts>({
    total: 0,
    pending: 0,
    active: 0,
    rejected: 0,
    sold: 0,
    removed: 0,
  })
  const [categories, setCategories] = React.useState<Array<{ id: string; name: string }>>([])

  const [statusFilter, setStatusFilter] = React.useState<AdminListingStatus | "">("")
  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [categoryId, setCategoryId] = React.useState("")
  const [sellerFilterId, setSellerFilterId] = React.useState("")
  const [dateRange, setDateRange] = React.useState<"all" | "7d" | "30d">("all")
  const [sortOrder, setSortOrder] = React.useState<AdminListingSort>("newest")
  const [page, setPage] = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)
  const [total, setTotal] = React.useState(0)

  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [detailListing, setDetailListing] = React.useState<AdminListingItem | null>(null)
  const [approveTarget, setApproveTarget] = React.useState<AdminListingItem | null>(null)
  const [rejectTarget, setRejectTarget] = React.useState<AdminListingItem | null>(null)
  const [rejectionReason, setRejectionReason] = React.useState("")
  const [removeTarget, setRemoveTarget] = React.useState<AdminListingItem | null>(null)
  const [removeReason, setRemoveReason] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)

  React.useEffect(() => {
    void fetchPublicCategories().then(setCategories)
  }, [])

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadListings = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAdminListings({
        status: statusFilter,
        search: debouncedSearch,
        categoryId: categoryId || undefined,
        sellerId: sellerFilterId || undefined,
        dateRange,
        sort: sortOrder,
        page,
        limit: PAGE_LIMIT,
      })
      setListings(res.items)
      setCounts(res.meta.counts)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setTotal(res.meta.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load listings.")
    } finally {
      setLoading(false)
    }
  }, [statusFilter, debouncedSearch, categoryId, sellerFilterId, dateRange, sortOrder, page])

  React.useEffect(() => {
    let active = true
    fetchAdminListings({
      status: statusFilter,
      search: debouncedSearch,
      categoryId: categoryId || undefined,
      sellerId: sellerFilterId || undefined,
      dateRange,
      sort: sortOrder,
      page,
      limit: PAGE_LIMIT,
    })
      .then((res) => {
        if (!active) return
        setError(null)
        setListings(res.items)
        setCounts(res.meta.counts)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setTotal(res.meta.total)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : "Failed to load listings.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [statusFilter, debouncedSearch, categoryId, sellerFilterId, dateRange, sortOrder, page])

  const sellerOptions = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const item of listings) {
      if (item.seller?.id && item.seller.name) {
        map.set(item.seller.id, item.seller.name)
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [listings])

  async function handleConfirmApprove() {
    if (!approveTarget || submitting) return
    setSubmitting(true)
    try {
      await approveAdminListing(approveTarget.id)
      toast.add({
        title: "Listing approved",
        description: `"${approveTarget.title}" approved and is now active.`,
        type: "success",
      })
      setApproveTarget(null)
      if (detailListing?.id === approveTarget.id) setDetailListing(null)
      await loadListings()
    } catch (err) {
      toast.add({
        title: "Approval failed",
        description: err instanceof Error ? err.message : "Failed to approve listing.",
        type: "error",
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmReject() {
    if (!rejectTarget || submitting) return
    const trimmed = rejectionReason.trim()
    if (trimmed.length < 3 || trimmed.length > 500) {
      toast.add({
        title: "Invalid reason",
        description: "Rejection reason must be between 3 and 500 characters.",
        type: "error",
      })
      return
    }
    setSubmitting(true)
    try {
      await rejectAdminListing(rejectTarget.id, trimmed)
      toast.add({
        title: "Listing rejected",
        description: `"${rejectTarget.title}" rejected.`,
        type: "success",
      })
      setRejectTarget(null)
      setRejectionReason("")
      if (detailListing?.id === rejectTarget.id) setDetailListing(null)
      await loadListings()
    } catch (err) {
      toast.add({
        title: "Rejection failed",
        description: err instanceof Error ? err.message : "Failed to reject listing.",
        type: "error",
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmRemove() {
    if (!removeTarget || submitting) return
    const trimmed = removeReason.trim()
    // The backend requires a reason; keep the same fallback the dialogs used.
    const reason = trimmed.length >= 3 ? trimmed : "Admin removal"
    setSubmitting(true)
    try {
      await removeAdminListing(removeTarget.id, reason)
      toast.add({
        title: "Listing removed",
        description: `"${removeTarget.title}" is no longer publicly visible.`,
        type: "success",
      })
      setRemoveTarget(null)
      setRemoveReason("")
      if (detailListing?.id === removeTarget.id) setDetailListing(null)
      await loadListings()
    } catch (err) {
      toast.add({
        title: "Removal failed",
        description: err instanceof Error ? err.message : "Failed to remove listing.",
        type: "error",
      })
      setRemoveTarget(null)
      setRemoveReason("")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
           
          >
            Listing Management
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Review submitted products and manage marketplace listings.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#EFE2DC] bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal shadow-xs">
          <Eye className="size-3.5 text-burgundy" aria-hidden="true" />
          Only approved active listings appear publicly
        </span>
      </header>

      {/* Status Filter Pills */}
      <section aria-label="Listing status tabs">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value
            const badgeCount =
              tab.value === "" ? counts.total : counts[tab.value]
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value)
                  setPage(1)
                }}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors",
                  focusRing,
                  active
                    ? "bg-burgundy text-white shadow-sm"
                    : "border border-[#EFE2DC] bg-white text-charcoal/80 hover:bg-warm-ivory hover:text-burgundy",
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px]",
                    active ? "bg-white/20 text-white" : "bg-warm-ivory text-[#8B8585]",
                  )}
                >
                  {badgeCount}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Filter Bar */}
      <section aria-label="Filter listings">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search product title..."
              aria-label="Search product title"
              className={cn(
                "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white pl-9 pr-3 text-xs text-charcoal placeholder:text-[#8B8585]",
                focusRing,
              )}
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by category"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={sellerFilterId}
            onChange={(e) => {
              setSellerFilterId(e.target.value)
              setPage(1)
            }}
            aria-label="Filter by seller"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="">All Sellers</option>
            {sellerOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => {
              setDateRange(e.target.value as "all" | "7d" | "30d")
              setPage(1)
            }}
            aria-label="Filter by submitted date"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="all">All Dates</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value as AdminListingSort)
              setPage(1)
            }}
            aria-label="Sort listings"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </select>
        </div>
      </section>

      {/* Listings Table / Cards */}
      <section aria-label="Marketplace listings" className={DASHBOARD_DATA_MIN_HEIGHT}>
        {loading ? (
          <DashboardTableSkeleton rows={PAGE_LIMIT} />
        ) : error ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-white p-8 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <AlertCircle className="size-8 text-red-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-charcoal">{error}</p>
            <button
              type="button"
              onClick={() => void loadListings()}
              className={cn(
                "mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-[#EFE2DC] bg-white p-10 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <Package className="size-9 text-peach" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-charcoal">
              No listings match these filters
            </p>
            <p className="mt-1 text-xs text-[#8B8585]">
              Try clearing your search or switching status tabs.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              {/* min-width keeps the actions column intact on narrower desktop/
                  tablet viewports: the table scrolls horizontally instead of
                  squeezing and clipping the action buttons. */}
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#F3E7E2] text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-4 py-3.5">Seller</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="whitespace-nowrap px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5] text-sm">
                  {listings.map((item) => {
                    const thumb = item.images[0]
                    return (
                      <tr key={item.id} className="transition-colors hover:bg-warm-ivory/35">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            {thumb ? (
                              <Image
                                src={thumb}
                                alt={item.title}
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
                            <span className="line-clamp-2 max-w-[210px] text-xs font-semibold text-charcoal">
                              {item.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-charcoal">
                          {item.seller?.name ?? "Unknown"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                          {item.category?.name ?? "Uncategorized"}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-bold text-charcoal">
                          {formatBdt(item.price)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <ListingStatusBadge status={item.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex flex-col items-end gap-2">
                            {item.status === "pending" && (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setApproveTarget(item)}
                                  className={cn(
                                    "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-burgundy px-2.5 text-[11px] font-semibold text-white hover:bg-burgundy/90",
                                    focusRing,
                                  )}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTarget(item)
                                    setRejectionReason("")
                                  }}
                                  className={cn(
                                    "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E8DCD7] bg-white px-2.5 text-[11px] font-semibold text-charcoal hover:border-red-300 hover:bg-red-50 hover:text-red-700",
                                    focusRing,
                                  )}
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            {item.status === "active" && (
                              <AlertDialog>
                                {/* AlertDialogContent must be a SIBLING of the
                                    trigger, not its child: Base UI merges the
                                    render element's own children over the
                                    component's children, so a dialog nested
                                    inside the trigger is silently dropped and
                                    the confirmation never opens. */}
                                <AlertDialogTrigger
                                  render={
                                    <button
                                      type="button"
                                      onClick={() => setRemoveTarget(item)}
                                      className={cn(
                                        "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-red-200 bg-red-50 px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-100",
                                        focusRing,
                                      )}
                                    >
                                      <Trash2 className="size-3 shrink-0" aria-hidden="true" />
                                      Remove
                                    </button>
                                  }
                                />
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Remove this active listing?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        <strong>{item.title}</strong> will be soft-removed (status → removed)
                                        and hidden from public browse. Historical orders, payments, and
                                        reviews are preserved. This cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => void handleConfirmRemove()}
                                        disabled={submitting}
                                        className="bg-red-700 text-white hover:bg-red-800 disabled:opacity-50"
                                      >
                                        {submitting ? "Removing..." : "Confirm Remove"}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            <button
                              type="button"
                              onClick={() => setDetailListing(item)}
                              className={cn(
                                "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-[#E8DCD7] bg-white px-2.5 text-[11px] font-semibold text-charcoal hover:border-burgundy/30 hover:bg-warm-ivory",
                                focusRing,
                              )}
                            >
                              View Details
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#F5EAE5] md:hidden">
              {listings.map((item) => {
                const thumb = item.images[0]
                return (
                  <div key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      {thumb ? (
                        <Image
                          src={thumb}
                          alt={item.title}
                          width={48}
                          height={48}
                          unoptimized
                          className="size-12 shrink-0 rounded-xl border border-[#EFE2DC] object-cover"
                        />
                      ) : (
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-[#EFE2DC] bg-warm-ivory text-burgundy">
                          <Package className="size-5" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-sm font-semibold text-charcoal">
                            {item.title}
                          </p>
                          <ListingStatusBadge status={item.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-[#8B8585]">
                          {item.seller?.name ?? "Unknown"} · {item.category?.name ?? "—"}
                        </p>
                        <p className="mt-1 text-xs font-bold text-charcoal">
                          {formatBdt(item.price)} ·{" "}
                          <span className="font-normal text-[#8B8585]">
                            {formatDate(item.createdAt)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {item.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setApproveTarget(item)}
                            className={cn(
                              "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-burgundy px-3 text-xs font-semibold text-white",
                              focusRing,
                            )}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTarget(item)
                              setRejectionReason("")
                            }}
                            className={cn(
                              "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700",
                              focusRing,
                            )}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {item.status === "active" && (
                        <AlertDialog>
                          {/* Sibling, not child — see the desktop note above:
                              nesting inside the trigger drops the dialog. */}
                          <AlertDialogTrigger
                            render={
                              <button
                                type="button"
                                onClick={() => setRemoveTarget(item)}
                                className={cn(
                                  "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700",
                                  focusRing,
                                )}
                              >
                                <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
                                Remove
                              </button>
                            }
                          />
                          <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove this active listing?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  <strong>{item.title}</strong> will be soft-removed (status → removed)
                                  and hidden from public browse. Historical orders, payments, and
                                  reviews are preserved. This cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => void handleConfirmRemove()}
                                  disabled={submitting}
                                  className="bg-red-700 text-white hover:bg-red-800 disabled:opacity-50"
                                >
                                  {submitting ? "Removing..." : "Confirm Remove"}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailListing(item)}
                        className={cn(
                          "inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal",
                          focusRing,
                        )}
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination */}
            <div className={cn(dashboardPaginationClass)}>
              <span>
                Showing page <strong className="text-charcoal">{page}</strong> of{" "}
                <strong className="text-charcoal">{totalPages}</strong> ({total} matching)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal disabled:opacity-45",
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

      {/* Listing Detail Modal */}
      {detailListing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="listing-detail-title"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="listing-detail-title"
                    className="text-lg font-bold text-charcoal"
                   
                  >
                    {detailListing.title}
                  </h2>
                  <ListingStatusBadge status={detailListing.status} />
                </div>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Submitted by {detailListing.seller?.name ?? "Unknown"} on{" "}
                  {formatDate(detailListing.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailListing(null)}
                aria-label="Close listing details"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {detailListing.images.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {detailListing.images.slice(0, 3).map((img, idx) => (
                  <Image
                    key={`${img}-${idx}`}
                    src={img}
                    alt={`${detailListing.title} image ${idx + 1}`}
                    width={160}
                    height={112}
                    unoptimized
                    className="h-24 w-full rounded-xl border border-[#EFE2DC] object-cover"
                  />
                ))}
              </div>
            )}

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4 text-xs">
              <div>
                <dt className="text-[#8B8585]">Price</dt>
                <dd className="mt-1 font-bold text-burgundy">
                  {formatBdt(detailListing.price)}
                </dd>
              </div>
              <div>
                <dt className="text-[#8B8585]">Category</dt>
                <dd className="mt-1 font-semibold text-charcoal">
                  {detailListing.category?.name ?? "Uncategorized"}
                </dd>
              </div>
              <div>
                <dt className="text-[#8B8585]">Condition</dt>
                <dd className="mt-1 font-semibold text-charcoal">
                  {formatConditionLabel(detailListing.condition)}
                </dd>
              </div>
              <div>
                <dt className="text-[#8B8585]">Location</dt>
                <dd className="mt-1 font-semibold text-charcoal">
                  {detailListing.location || "Not specified"}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#8B8585]">Description</dt>
                <dd className="mt-1 whitespace-pre-line leading-relaxed text-charcoal">
                  {detailListing.description}
                </dd>
              </div>
              {detailListing.rejectionReason && (
                <div className="col-span-2">
                  <dt className="text-red-700">Rejection Reason</dt>
                  <dd className="mt-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800">
                    {detailListing.rejectionReason}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {detailListing.status === "pending" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectTarget(detailListing)
                      setRejectionReason("")
                    }}
                    className={cn(
                      "h-9 rounded-lg border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100",
                      focusRing,
                    )}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => setApproveTarget(detailListing)}
                    className={cn(
                      "h-9 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                      focusRing,
                    )}
                  >
                    Approve Listing
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setDetailListing(null)}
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

      {/* Approve Confirmation Dialog */}
      {approveTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-listing-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="approve-listing-title"
              className="text-base font-bold text-charcoal"
             
            >
              Approve Listing?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#8B8585]">
              Approving <strong className="text-charcoal">{approveTarget.title}</strong> will change its status to <strong>active</strong> and make it publicly visible on Bechedaw.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setApproveTarget(null)}
                className={cn(
                  "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal",
                  focusRing,
                )}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmApprove()}
                className={cn(
                  "h-9 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:opacity-50",
                  focusRing,
                )}
              >
                {submitting ? "Approving..." : "Confirm Approve"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Confirmation Dialog */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-listing-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="reject-listing-title"
              className="text-base font-bold text-charcoal"
             
            >
              Reject Listing
            </h3>
            <p className="mt-1 text-xs text-[#8B8585]">
              Provide a clear reason for rejecting{" "}
              <strong className="text-charcoal">{rejectTarget.title}</strong>.
            </p>
            <textarea
              rows={3}
              maxLength={500}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason (3–500 characters)..."
              aria-label="Listing rejection reason"
              className={cn(
                "mt-3 w-full rounded-xl border border-[#E8DCD7] bg-white p-3 text-xs text-charcoal placeholder:text-[#8B8585]",
                focusRing,
              )}
            />
            <div className="mt-1 text-right text-[11px] text-[#8B8585]">
              {rejectionReason.trim().length}/500
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setRejectTarget(null)
                  setRejectionReason("")
                }}
                className={cn(
                  "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal",
                  focusRing,
                )}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting || rejectionReason.trim().length < 3}
                onClick={() => void handleConfirmReject()}
                className={cn(
                  "h-9 rounded-lg bg-red-700 px-4 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50",
                  focusRing,
                )}
              >
                {submitting ? "Rejecting..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
