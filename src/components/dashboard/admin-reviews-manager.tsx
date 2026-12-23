"use client"

import * as React from "react"
import Image from "next/image"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  MessageSquareOff,
  RefreshCw,
  Search,
  SearchX,
  Star,
  X,
} from "lucide-react"
import { toast } from "@/components/ui/toast"
import {
  deleteAdminReview,
  fetchAdminReviews,
  type AdminReviewItem,
  type AdminReviewsCounts,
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

const dangerButtonClass = cn(
  "inline-flex h-9 items-center justify-center rounded-lg bg-red-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50",
  focusRing,
)

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
}

function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn("size-3.5", star <= rating ? "fill-peach text-peach" : "text-[#E3D6D0]")}
          aria-hidden="true"
        />
      ))}
      <span className="ml-1 text-xs font-bold tabular-nums text-charcoal">{rating}</span>
    </span>
  )
}

type RatingFilter = "" | 1 | 2 | 3 | 4 | 5

const RATING_TABS: Array<{ value: RatingFilter; label: string }> = [
  { value: "", label: "All ratings" },
  { value: 1, label: "1 star" },
  { value: 2, label: "2 stars" },
  { value: 3, label: "3 stars" },
  { value: 4, label: "4 stars" },
  { value: 5, label: "5 stars" },
]

export function AdminReviewsManager() {
  const [reviews, setReviews] = React.useState<AdminReviewItem[]>([])
  const [counts, setCounts] = React.useState<AdminReviewsCounts>({
    total: 0,
    rating1: 0,
    rating2: 0,
    rating3: 0,
    rating4: 0,
    rating5: 0,
  })
  const [totalPages, setTotalPages] = React.useState(1)
  // Filtered total (drives pagination text) — separate from the global
  // rating summary in `counts`, which always describes ALL reviews.
  const [filteredTotal, setFilteredTotal] = React.useState(0)
  const [page, setPage] = React.useState(1)

  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [ratingFilter, setRatingFilter] = React.useState<RatingFilter>("")
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest" | "rating_desc" | "rating_asc">(
    "newest",
  )

  const [loading, setLoading] = React.useState(true)
  const [fetching, setFetching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [removeTarget, setRemoveTarget] = React.useState<AdminReviewItem | null>(null)
  const [removalReason, setRemovalReason] = React.useState("")
  const [removing, setRemoving] = React.useState(false)
  const [reasonError, setReasonError] = React.useState<string | null>(null)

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
        const res = await fetchAdminReviews({
          search: debouncedSearch,
          rating: ratingFilter === "" ? "" : ratingFilter,
          sort: sortOrder,
          page,
          limit: PAGE_LIMIT,
        })
        if (!active) return
        setReviews(res.items)
        setCounts(res.meta.counts)
        setFilteredTotal(res.meta.total)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setError(null)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : "Failed to load reviews.")
      } finally {
        if (active) {
          setLoading(false)
          setFetching(false)
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [debouncedSearch, ratingFilter, sortOrder, page])

  async function reload() {
    setFetching(true)
    try {
      const res = await fetchAdminReviews({
        search: debouncedSearch,
        rating: ratingFilter === "" ? "" : ratingFilter,
        sort: sortOrder,
        page,
        limit: PAGE_LIMIT,
      })
      setReviews(res.items)
      setCounts(res.meta.counts)
      setFilteredTotal(res.meta.total)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.")
    } finally {
      setFetching(false)
    }
  }

  function openRemove(review: AdminReviewItem) {
    setReasonError(null)
    setRemovalReason("")
    setRemoveTarget(review)
  }

  async function handleRemove() {
    if (!removeTarget || removing) return

    const reason = removalReason.trim()
    if (reason.length < 3 || reason.length > 500) {
      setReasonError("A moderation reason between 3 and 500 characters is required.")
      return
    }

    setRemoving(true)
    setReasonError(null)
    try {
      const result = await deleteAdminReview(removeTarget.id, reason)
      toast.add({
        title: "Review removed",
        description: `Moderation reason sent to the seller${
          result.notified.reviewer ? " and the reviewer" : ""
        }.`,
        type: "success",
      })
      setRemoveTarget(null)
      setRemovalReason("")
      await reload()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove the review."
      setReasonError(message)
      toast.add({ title: "Removal failed", description: message, type: "error" })
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header>
        <h1
          className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
         
        >
          Reviews
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#8B8585]">
          Moderate community feedback. Every review is tied to a delivered order, and removing one
          requires a reason that is sent to the seller and the reviewer.
        </p>
      </header>

      {/* Toolbar */}
      <section
        aria-label="Filter reviews"
        className="rounded-2xl border border-[#EFE2DC] bg-white p-3 sm:p-4"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter reviews by rating"
              className="flex flex-wrap gap-1.5"
            >
              {RATING_TABS.map((tab) => {
                const active = ratingFilter === tab.value
                const badge =
                  tab.value === ""
                    ? counts.total
                    : counts[`rating${tab.value}` as keyof AdminReviewsCounts]
                return (
                  <button
                    key={String(tab.value)}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setRatingFilter(tab.value)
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

            <div className="flex items-center gap-2">
              <div className="relative w-full lg:w-64">
                <label htmlFor="review-search" className="sr-only">
                  Search reviews
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
                  aria-hidden="true"
                />
                <input
                  id="review-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Reviewer, seller, listing, order…"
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
              <select
                aria-label="Sort reviews"
                value={sortOrder}
                onChange={(event) => {
                  setSortOrder(
                    event.target.value as "newest" | "oldest" | "rating_desc" | "rating_asc",
                  )
                  setPage(1)
                }}
                className="h-10 w-40 rounded-xl border border-[#E8DCD7] bg-white px-3 text-sm text-charcoal outline-none focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="rating_desc">Highest rating</option>
                <option value="rating_asc">Lowest rating</option>
              </select>
              <button
                type="button"
                onClick={() => void reload()}
                aria-label="Refresh reviews"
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

      {/* List */}
      <section
        aria-label="Reviews"
        className={cn(
          "flex flex-col rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]",
          DASHBOARD_DATA_MIN_HEIGHT,
        )}
      >
        {loading ? (
          <DashboardTableSkeleton rows={6} rowClassName="h-[110px] sm:h-[92px]" />
        ) : reviews.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy">
              {debouncedSearch || ratingFilter !== "" ? (
                <SearchX className="size-5" />
              ) : (
                <MessageSquareOff className="size-5" />
              )}
            </span>
            <p className="mt-4 text-sm font-bold text-charcoal">
              {debouncedSearch || ratingFilter !== ""
                ? "No reviews match these filters"
                : "No reviews yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#8B8585]">
              {debouncedSearch || ratingFilter !== ""
                ? "Try a different search term or rating filter."
                : "Reviews appear here after buyers rate delivered orders."}
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-[#F5EAE5] px-5 sm:px-6">
              {reviews.map((review) => (
                <li key={review.id} className="flex flex-col gap-3 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars rating={review.rating} />
                    <span className="text-xs text-[#8B8585]">{formatDate(review.createdAt)}</span>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      {review.listing?.image && (
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-[#EFE2DC] bg-warm-ivory">
                          <Image
                            src={review.listing.image}
                            alt=""
                            fill
                            sizes="56px"
                            unoptimized={review.listing.image.startsWith("http")}
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-5 text-charcoal">
                          {review.listing ? (
                            <span className="line-clamp-1">{review.listing.title}</span>
                          ) : (
                            <span className="text-charcoal/50">Listing unavailable</span>
                          )}
                        </p>
                        {review.comment && (
                          <p className="mt-1 line-clamp-2 text-xs leading-5 text-charcoal/70">
                            “{review.comment}”
                          </p>
                        )}
                        <p className="mt-1.5 text-xs text-[#8B8585]">
                          {review.reviewer ? (
                            <>
                              <span className="font-semibold text-charcoal/75">
                                {review.reviewer.name}
                              </span>{" "}
                              ({review.reviewer.email})
                            </>
                          ) : (
                            "Unknown reviewer"
                          )}{" "}
                          → seller{" "}
                          <span className="font-semibold text-charcoal/75">
                            {review.seller?.name ?? "Unknown"}
                          </span>
                          {review.order && (
                            <>
                              {" "}
                              · order{" "}
                              <span className="font-mono text-[11px]">
                                {review.order.orderNumber}
                              </span>{" "}
                              ({review.order.status})
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openRemove(review)}
                      className={cn(dangerButtonClass, "shrink-0 self-start")}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className={cn(dashboardPaginationClass, "mt-auto")}>
              <span role="status" aria-live="polite">
                Page {page} of {totalPages} · {filteredTotal}{" "}
                {filteredTotal === 1 ? "review" : "reviews"}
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

      {/* Removal confirmation */}
      {removeTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-review-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="remove-review-title"
              className="text-base font-bold text-charcoal"
             
            >
              Remove Review
            </h3>
            <p className="mt-2 text-sm leading-6 text-charcoal/80">
              Remove the {removeTarget.rating}-star review on{" "}
              <strong>{removeTarget.listing?.title ?? "this listing"}</strong>?
            </p>
            <ul className="mt-2 space-y-1 text-xs leading-5 text-[#8B8585]">
              <li>
                A moderation reason is required and is sent to{" "}
                <strong className="text-charcoal/75">
                  {removeTarget.seller?.name ?? "the seller"}
                </strong>{" "}
                and <strong className="text-charcoal/75">the reviewer</strong> as a notification.
              </li>
              <li>
                Because Bechedaw allows one review per delivered order, deleting this review makes
                the delivered order eligible for another review.
              </li>
            </ul>

            <label htmlFor="removal-reason" className="mt-3 block text-xs font-semibold text-charcoal">
              Moderation reason <span className="text-burgundy">*</span>
            </label>
            <textarea
              id="removal-reason"
              rows={3}
              maxLength={500}
              value={removalReason}
              onChange={(event) => setRemovalReason(event.target.value)}
              placeholder="e.g. Abusive language towards the seller"
              aria-label="Review moderation reason"
              className={cn(
                "mt-1 w-full rounded-xl border border-[#E8DCD7] bg-white p-3 text-xs text-charcoal outline-none placeholder:text-[#B9AFAA] focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10",
                focusRing,
              )}
            />
            <div className="mt-1 text-right text-[11px] text-[#8B8585]">
              {removalReason.trim().length}/500
            </div>

            {reasonError && (
              <div role="alert" className="mt-2 rounded-lg bg-[#fff2ee] px-3 py-2">
                <p className="text-xs text-burgundy">{reasonError}</p>
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setRemoveTarget(null)
                  setRemovalReason("")
                  setReasonError(null)
                }}
                disabled={removing}
                className={cn(secondaryButtonClass, "h-9")}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={removing || removalReason.trim().length < 3}
                className={dangerButtonClass}
              >
                {removing ? "Removing…" : "Confirm Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
