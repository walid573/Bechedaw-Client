"use client"

import * as React from "react"
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  SearchX,
  ShieldX,
  Store,
  X,
} from "lucide-react"
import { toast } from "@/components/ui/toast"
import { UserAvatar } from "@/components/user-avatar"
import {
  approveAdminSellerApplication,
  fetchAdminSellers,
  rejectAdminSellerApplication,
  updateAdminUserBan,
  type AdminSellerItem,
  type AdminSellersCounts,
  type AdminSellerStatus,
} from "@/lib/api/admin"
import { cn } from "@/lib/utils"
import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
  DashboardTableSkeleton,
} from "@/components/dashboard/dashboard-layout"

const PAGE_LIMIT = 10

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const secondaryButtonClass = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E8DCD7] bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy",
  focusRing,
)

const primaryButtonClass = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-burgundy px-3.5 text-xs font-semibold text-white transition-colors hover:bg-burgundy/90 disabled:opacity-50",
  focusRing,
)

const dangerButtonClass = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50",
  focusRing,
)

const fieldClass =
  "w-full rounded-xl border border-[#E8DCD7] bg-white p-3 text-xs text-charcoal outline-none placeholder:text-[#B9AFAA] focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10"

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
}

function StatusBadge({ seller }: { seller: AdminSellerItem }) {
  if (seller.isBanned) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
        Banned
      </span>
    )
  }
  if (seller.sellerStatus === "approved" && seller.role === "seller") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
        <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
        Approved seller
      </span>
    )
  }
  if (seller.sellerStatus === "pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-peach/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal">
        Pending applicant
      </span>
    )
  }
  if (seller.sellerStatus === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-charcoal/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal/55">
        Rejected applicant
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E8DCD7] bg-[#FAF6F4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-charcoal/70">
      {seller.sellerStatus}
    </span>
  )
}

type StatusFilter = "" | AdminSellerStatus

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "", label: "All" },
  { value: "approved", label: "Approved sellers" },
  { value: "pending", label: "Pending applicants" },
  { value: "rejected", label: "Rejected applicants" },
]

export function AdminSellersManager() {
  const [sellers, setSellers] = React.useState<AdminSellerItem[]>([])
  const [counts, setCounts] = React.useState<AdminSellersCounts>({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
    banned: 0,
  })
  const [totalPages, setTotalPages] = React.useState(1)
  const [page, setPage] = React.useState(1)

  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("")
  const [bannedOnly, setBannedOnly] = React.useState(false)
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest")

  const [loading, setLoading] = React.useState(true)
  const [fetching, setFetching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [detailTarget, setDetailTarget] = React.useState<AdminSellerItem | null>(null)
  const [rejectTarget, setRejectTarget] = React.useState<AdminSellerItem | null>(null)
  const [rejectReason, setRejectReason] = React.useState("")
  const [banTarget, setBanTarget] = React.useState<AdminSellerItem | null>(null)
  const [mutating, setMutating] = React.useState(false)
  const [actionError, setActionError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (searchInput === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  React.useEffect(() => {
    let active = true

    async function load() {
      try {
        const res = await fetchAdminSellers({
          search: debouncedSearch,
          sellerStatus: statusFilter,
          isBanned: bannedOnly ? "true" : "",
          sort: sortOrder,
          page,
          limit: PAGE_LIMIT,
        })
        if (!active) return
        setSellers(res.items)
        setCounts(res.meta.counts)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setError(null)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : "Failed to load sellers.")
      } finally {
        if (!active) return
        setLoading(false)
        setFetching(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [debouncedSearch, statusFilter, bannedOnly, sortOrder, page])

  async function reload() {
    setFetching(true)
    try {
      const res = await fetchAdminSellers({
        search: debouncedSearch,
        sellerStatus: statusFilter,
        isBanned: bannedOnly ? "true" : "",
        sort: sortOrder,
        page,
        limit: PAGE_LIMIT,
      })
      setSellers(res.items)
      setCounts(res.meta.counts)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load sellers.")
    } finally {
      setFetching(false)
    }
  }

  function isPendingApplicant(seller: AdminSellerItem): boolean {
    return seller.role === "user" && seller.sellerStatus === "pending"
  }

  function isSeller(seller: AdminSellerItem): boolean {
    return seller.role === "seller" && seller.sellerStatus === "approved"
  }

  async function runMutation(action: () => Promise<void>) {
    if (mutating) return
    setMutating(true)
    setActionError(null)
    try {
      await action()
    } finally {
      setMutating(false)
    }
  }

  async function handleApprove(seller: AdminSellerItem) {
    if (!seller.application) return
    await runMutation(async () => {
      try {
        await approveAdminSellerApplication(seller.application!.id)
        toast.add({
          title: "Seller approved",
          description: `${seller.name} can now create listings.`,
          type: "success",
        })
        setDetailTarget(null)
        await reload()
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to approve the seller."
        toast.add({ title: "Approval failed", description: message, type: "error" })
      }
    })
  }

  function openReject(seller: AdminSellerItem) {
    setRejectReason("")
    setActionError(null)
    setRejectTarget(seller)
  }

  async function handleReject() {
    const target = rejectTarget
    if (!target || !target.application || mutating) return

    const reason = rejectReason.trim()
    if (reason.length < 3 || reason.length > 500) {
      setActionError("A rejection reason between 3 and 500 characters is required.")
      return
    }

    await runMutation(async () => {
      try {
        await rejectAdminSellerApplication(target.application!.id, reason)
        toast.add({
          title: "Application rejected",
          description: `${target.name} will stay a buyer.`,
          type: "success",
        })
        setRejectTarget(null)
        setDetailTarget(null)
        await reload()
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to reject the application."
        setActionError(message)
        toast.add({ title: "Rejection failed", description: message, type: "error" })
      }
    })
  }

  async function handleBan(seller: AdminSellerItem) {
    await runMutation(async () => {
      try {
        await updateAdminUserBan(seller.id, true)
        toast.add({
          title: "Seller banned",
          description: `${seller.name} can no longer sign in or sell.`,
          type: "success",
        })
        setBanTarget(null)
        setDetailTarget(null)
        await reload()
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to ban the account."
        toast.add({ title: "Ban failed", description: message, type: "error" })
      }
    })
  }

  async function handleUnban(seller: AdminSellerItem) {
    await runMutation(async () => {
      try {
        await updateAdminUserBan(seller.id, false)
        toast.add({
          title: "Seller unbanned",
          description: `${seller.name} has access again.`,
          type: "success",
        })
        setDetailTarget(null)
        await reload()
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to unban the account."
        toast.add({ title: "Unban failed", description: message, type: "error" })
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header>
        <h1
          className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
          style={{ fontFamily: "var(--font-admin-heading)" }}
        >
          Sellers
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#8B8585]">
          Approved sellers alongside pending and rejected applications. Approvals and rejections use
          the seller application workflow; bans use account management.
        </p>
      </header>

      {/* Stat chips */}
      <section aria-label="Seller overview" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Approved sellers", value: counts.approved },
          { label: "Pending applicants", value: counts.pending },
          { label: "Rejected applicants", value: counts.rejected },
          { label: "Banned", value: counts.banned },
        ].map((chip) => (
          <div
            key={chip.label}
            className="rounded-2xl border border-[#EFE2DC] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]"
          >
            <p className="text-xs font-medium text-[#8B8585]">{chip.label}</p>
            <p
              className="mt-1 text-2xl font-bold tabular-nums text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              {chip.value.toLocaleString("en-US")}
            </p>
          </div>
        ))}
      </section>

      {/* Toolbar */}
      <section
        aria-label="Filter sellers"
        className="rounded-2xl border border-[#EFE2DC] bg-white p-3 sm:p-4"
      >
        <div className="flex flex-col gap-3">
          <div role="tablist" aria-label="Filter sellers by status" className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value
              const badge =
                tab.value === ""
                  ? counts.total
                  : counts[tab.value as keyof AdminSellersCounts]
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(tab.value)
                    setPage(1)
                  }}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors",
                    focusRing,
                    active
                      ? "bg-burgundy text-white shadow-[0_10px_20px_-14px_rgba(112,45,60,0.95)]"
                      : "bg-warm-ivory/80 text-charcoal/65 hover:bg-warm-ivory hover:text-burgundy",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none",
                      active ? "bg-white/15 text-white" : "bg-charcoal/5 text-charcoal/55",
                    )}
                  >
                    {badge.toLocaleString("en-US")}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <label htmlFor="seller-search" className="sr-only">
                Search sellers
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
                aria-hidden="true"
              />
              <input
                id="seller-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Name, email or business name…"
                autoComplete="off"
                className="h-10 w-full rounded-xl border border-[#E8DCD7] bg-white pl-9 pr-9 text-sm text-charcoal outline-none transition-colors placeholder:text-[#B9AFAA] focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className={cn(
                    "absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                    focusRing,
                  )}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-charcoal/70">
                <input
                  type="checkbox"
                  checked={bannedOnly}
                  onChange={(event) => {
                    setBannedOnly(event.target.checked)
                    setPage(1)
                  }}
                  className="size-4 accent-[#702D3C]"
                />
                Banned only
              </label>
              <select
                aria-label="Sort sellers"
                value={sortOrder}
                onChange={(event) => {
                  setSortOrder(event.target.value as "newest" | "oldest")
                  setPage(1)
                }}
                className="h-10 rounded-xl border border-[#E8DCD7] bg-white px-3 text-sm text-charcoal outline-none focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <button
                type="button"
                onClick={() => void reload()}
                aria-label="Refresh sellers"
                className={cn(secondaryButtonClass, "size-10 justify-center px-0")}
              >
                <RefreshCw className={cn("size-3.5", fetching && "animate-spin")} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#F3D4CE] bg-[#fff2ee] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
            <p className="text-sm text-charcoal">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
              focusRing,
            )}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      <section
        aria-label="Sellers"
        className={cn(
          "flex flex-col rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]",
          DASHBOARD_DATA_MIN_HEIGHT,
        )}
      >
        {loading ? (
          <DashboardTableSkeleton rows={6} rowClassName="h-[88px] sm:h-[72px]" />
        ) : sellers.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy">
              {debouncedSearch || statusFilter !== "" || bannedOnly ? (
                <SearchX className="size-5" />
              ) : (
                <Store className="size-5" />
              )}
            </span>
            <p className="mt-4 text-sm font-bold text-charcoal">
              {debouncedSearch || statusFilter !== "" || bannedOnly
                ? "No sellers match these filters"
                : "No sellers or applicants yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#8B8585]">
              {debouncedSearch || statusFilter !== "" || bannedOnly
                ? "Try a different search term, status or clear the banned filter."
                : "Seller applications and approved seller accounts will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F1E4DF] text-[11px] uppercase tracking-wider text-[#8B8585]">
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Account
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Business
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Listings
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Registered
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5]">
                  {sellers.map((seller) => (
                    <tr key={seller.id}>
                      <td className="max-w-[240px] px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            image={seller.image}
                            name={seller.name}
                            sizes="36px"
                            className="size-9 shrink-0 border border-[#EFE2DC]"
                            fallbackClassName="bg-warm-ivory text-xs font-bold"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-charcoal">
                              {seller.name}
                            </p>
                            <p className="truncate text-xs text-[#8B8585]">{seller.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge seller={seller} />
                      </td>
                      <td className="max-w-[180px] px-5 py-3.5">
                        <p className="truncate text-xs font-medium text-charcoal/80">
                          {seller.application?.businessName ?? "—"}
                        </p>
                        {seller.application?.city && (
                          <p className="truncate text-[11px] text-[#8B8585]">
                            {seller.application.city}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-sm tabular-nums text-charcoal">
                        {seller.listingCount.toLocaleString("en-US")}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#8B8585]">
                        {formatDate(seller.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(seller)}
                            aria-label={`View details for ${seller.name}`}
                            className={cn(secondaryButtonClass, "h-9")}
                          >
                            Details
                          </button>
                          {isPendingApplicant(seller) && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleApprove(seller)}
                                disabled={mutating}
                                aria-label={`Approve ${seller.name}`}
                                className={cn(primaryButtonClass, "h-9")}
                              >
                                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => openReject(seller)}
                                disabled={mutating}
                                aria-label={`Reject ${seller.name}`}
                                className={cn(dangerButtonClass, "h-9")}
                              >
                                <ShieldX className="size-3.5" aria-hidden="true" />
                                Reject
                              </button>
                            </>
                          )}
                          {isSeller(seller) &&
                            (seller.isBanned ? (
                              <button
                                type="button"
                                onClick={() => void handleUnban(seller)}
                                disabled={mutating}
                                aria-label={`Unban ${seller.name}`}
                                className={cn(primaryButtonClass, "h-9")}
                              >
                                Unban
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setBanTarget(seller)}
                                disabled={mutating}
                                aria-label={`Ban ${seller.name}`}
                                className={cn(dangerButtonClass, "h-9")}
                              >
                                <Ban className="size-3.5" aria-hidden="true" />
                                Ban
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={cn(dashboardPaginationClass, "mt-auto")}>
              <span role="status" aria-live="polite">
                Page {page} of {totalPages} · {counts.total}{" "}
                {counts.total === 1 ? "account" : "accounts"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || fetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || fetching}
                  onClick={() => setPage((current) => current + 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Detail dialog */}
      {detailTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="seller-detail-title"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserAvatar
                  image={detailTarget.image}
                  name={detailTarget.name}
                  sizes="44px"
                  className="size-11 border border-[#EFE2DC]"
                  fallbackClassName="bg-warm-ivory text-sm font-bold"
                />
                <div className="min-w-0">
                  <h3
                    id="seller-detail-title"
                    className="truncate text-base font-bold text-charcoal"
                    style={{ fontFamily: "var(--font-admin-heading)" }}
                  >
                    {detailTarget.name}
                  </h3>
                  <p className="truncate text-xs text-[#8B8585]">{detailTarget.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                aria-label="Close seller details"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge seller={detailTarget} />
              <span className="text-xs text-[#8B8585]">
                {detailTarget.listingCount.toLocaleString("en-US")}{" "}
                {detailTarget.listingCount === 1 ? "listing" : "listings"} · registered{" "}
                {formatDate(detailTarget.createdAt)}
              </span>
            </div>

            {detailTarget.application ? (
              <dl className="mt-4 space-y-2.5 rounded-xl border border-[#F1E4DF] bg-warm-ivory/50 p-4 text-xs">
                <div>
                  <dt className="font-semibold text-charcoal/70">Business name</dt>
                  <dd className="mt-0.5 text-charcoal">
                    {detailTarget.application.businessName ?? "—"}
                  </dd>
                </div>
                {detailTarget.application.businessDescription && (
                  <div>
                    <dt className="font-semibold text-charcoal/70">Business description</dt>
                    <dd className="mt-0.5 leading-5 text-charcoal">
                      {detailTarget.application.businessDescription}
                    </dd>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <dt className="font-semibold text-charcoal/70">Phone</dt>
                    <dd className="mt-0.5 text-charcoal">{detailTarget.application.phone ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-charcoal/70">City</dt>
                    <dd className="mt-0.5 text-charcoal">{detailTarget.application.city ?? "—"}</dd>
                  </div>
                </div>
                {detailTarget.application.reason && (
                  <div>
                    <dt className="font-semibold text-charcoal/70">Decision reason</dt>
                    <dd className="mt-0.5 leading-5 text-burgundy">
                      {detailTarget.application.reason}
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-4 rounded-xl border border-[#F1E4DF] bg-warm-ivory/50 p-4 text-xs leading-5 text-[#8B8585]">
                No seller application on file — this account was promoted directly or seeded.
              </p>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {isPendingApplicant(detailTarget) && detailTarget.application && (
                <>
                  <button
                    type="button"
                    onClick={() => void handleApprove(detailTarget)}
                    disabled={mutating}
                    className={cn(primaryButtonClass, "h-9")}
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => openReject(detailTarget)}
                    disabled={mutating}
                    className={cn(dangerButtonClass, "h-9")}
                  >
                    <ShieldX className="size-3.5" aria-hidden="true" />
                    Reject
                  </button>
                </>
              )}
              {isSeller(detailTarget) && !detailTarget.isBanned && (
                <button
                  type="button"
                  onClick={() => setBanTarget(detailTarget)}
                  disabled={mutating}
                  className={cn(dangerButtonClass, "h-9")}
                >
                  <Ban className="size-3.5" aria-hidden="true" />
                  Ban seller
                </button>
              )}
              {isSeller(detailTarget) && detailTarget.isBanned && (
                <button
                  type="button"
                  onClick={() => void handleUnban(detailTarget)}
                  disabled={mutating}
                  className={cn(primaryButtonClass, "h-9")}
                >
                  Unban seller
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className={cn(secondaryButtonClass, "h-9")}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject dialog */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-seller-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="reject-seller-title"
              className="text-base font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              Reject Seller Application
            </h3>
            <p className="mt-1 text-xs text-[#8B8585]">
              Provide a clear reason for rejecting{" "}
              <strong className="text-charcoal">{rejectTarget.name}</strong>. The reason is recorded
              on the application.
            </p>
            <textarea
              rows={3}
              maxLength={500}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="Enter rejection reason (3–500 characters)…"
              aria-label="Seller application rejection reason"
              className={cn("mt-3", fieldClass, focusRing)}
            />
            <div className="mt-1 text-right text-[11px] text-[#8B8585]">
              {rejectReason.trim().length}/500
            </div>
            {actionError && (
              <div role="alert" className="mt-2 rounded-lg bg-[#fff2ee] px-3 py-2">
                <p className="text-xs text-burgundy">{actionError}</p>
              </div>
            )}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRejectTarget(null)
                  setRejectReason("")
                  setActionError(null)
                }}
                disabled={mutating}
                className={cn(secondaryButtonClass, "h-9")}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleReject()}
                disabled={mutating || rejectReason.trim().length < 3}
                className={dangerButtonClass}
              >
                {mutating ? "Rejecting…" : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ban confirmation */}
      {banTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ban-seller-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="ban-seller-title"
              className="text-base font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              Ban Seller
            </h3>
            <p className="mt-2 text-sm leading-6 text-charcoal/80">
              Ban <strong>{banTarget.name}</strong> ({banTarget.email})? They will lose access to
              their account, and their{" "}
              <span className="font-semibold">
                {banTarget.listingCount.toLocaleString("en-US")}{" "}
                {banTarget.listingCount === 1 ? "listing" : "listings"}
              </span>{" "}
              stay in place for their existing orders.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                disabled={mutating}
                className={cn(secondaryButtonClass, "h-9")}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleBan(banTarget)}
                disabled={mutating}
                className={dangerButtonClass}
              >
                {mutating ? "Banning…" : "Confirm Ban"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
