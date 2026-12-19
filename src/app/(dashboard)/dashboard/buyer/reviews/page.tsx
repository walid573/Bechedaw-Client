"use client"

import * as React from "react"
import Image from "next/image"
import { AlertCircle, Loader2, RefreshCw, Star, Trash2 } from "lucide-react"
import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { toast } from "@/components/ui/toast"
import {
  deleteBuyerReview,
  getBuyerReviews,
  submitBuyerReview,
  type BuyerReviewItem,
  type EligibleReviewOrder,
} from "@/lib/api/buyer"
import { cn } from "@/lib/utils"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export default function BuyerReviewsPage() {
  const [reviews, setReviews] = React.useState<BuyerReviewItem[]>([])
  const [eligibleOrders, setEligibleOrders] = React.useState<EligibleReviewOrder[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const [ratings, setRatings] = React.useState<Record<string, number>>({})
  const [comments, setComments] = React.useState<Record<string, string>>({})
  const [submittingId, setSubmittingId] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      const res = await getBuyerReviews()
      if (cancelled) return

      if (!res.body.success) {
        setError(res.body.message)
        setLoading(false)
        return
      }

      setReviews(res.body.data.reviews)
      setEligibleOrders(res.body.data.eligibleOrders)
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadNonce])

  async function handleSubmitReview(orderId: string) {
    const rating = ratings[orderId] ?? 5
    const comment = (comments[orderId] ?? "").trim()
    setSubmittingId(orderId)

    try {
      const res = await submitBuyerReview({ orderId, rating, comment })
      if (!res.body.success) {
        toast.add({
          title: "Couldn't submit review",
          description: res.body.message,
          type: "error",
        })
        return
      }

      toast.add({
        title: "Review submitted",
        description: "Thank you for reviewing your delivered order.",
        type: "success",
      })
      setLoading(true)
      setReloadNonce((n) => n + 1)
    } finally {
      setSubmittingId(null)
    }
  }

  async function handleDelete(reviewId: string) {
    setDeletingId(reviewId)
    try {
      const res = await deleteBuyerReview(reviewId)
      if (!res.body.success) {
        toast.add({
          title: "Couldn't delete review",
          description: res.body.message,
          type: "error",
        })
        return
      }
      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
      toast.add({
        title: "Review removed",
        description: "Your review has been deleted.",
        type: "success",
      })
      setReloadNonce((n) => n + 1)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <BuyerShell>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
          My Reviews
        </h1>
        <p className="mt-1 text-sm text-charcoal/60">
          Reviews can be submitted once an order has been marked delivered.
        </p>
      </div>

      {loading ? (
        <div className="mt-6 space-y-4">
          <div className="h-44 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
          <div className="h-44 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-xs"
        >
          <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
          <p className="mt-3 text-sm font-bold text-charcoal">
            Couldn&apos;t load your reviews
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
      ) : (
        <div className="mt-6 space-y-8">
          {/* Eligible Delivered Orders */}
          <section className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-charcoal">
              Delivered Orders Ready to Review
            </h2>
            {eligibleOrders.length === 0 ? (
              <p className="mt-2 text-xs text-charcoal/55">
                You have no delivered orders awaiting a review right now.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-charcoal/10">
                {eligibleOrders.map((order) => {
                  const selectedRating = ratings[order.orderId] ?? 5
                  return (
                    <li key={order.orderId} className="py-5 first:pt-2 last:pb-0">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-center gap-3.5">
                          <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-charcoal/10 bg-warm-ivory">
                            <Image
                              src={order.listingImage}
                              alt={order.listingTitle}
                              fill
                              sizes="56px"
                              unoptimized={order.listingImage.startsWith("http")}
                              className="object-cover"
                            />
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/50">
                              {order.orderNumber}
                            </p>
                            <p className="text-sm font-bold text-charcoal">
                              {order.listingTitle}
                            </p>
                            <p className="text-xs text-charcoal/55">
                              Seller: {order.sellerName}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1" role="group" aria-label="Rating">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() =>
                                setRatings((prev) => ({ ...prev, [order.orderId]: star }))
                              }
                              aria-label={`${star} star${star > 1 ? "s" : ""}`}
                              className="p-1"
                            >
                              <Star
                                className={cn(
                                  "size-5 transition-colors",
                                  star <= selectedRating
                                    ? "fill-burgundy text-burgundy"
                                    : "text-charcoal/25",
                                )}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                        <textarea
                          rows={2}
                          maxLength={1000}
                          placeholder="Share your experience with this item and seller..."
                          value={comments[order.orderId] ?? ""}
                          onChange={(e) =>
                            setComments((prev) => ({
                              ...prev,
                              [order.orderId]: e.target.value,
                            }))
                          }
                          className="flex-1 rounded-xl border border-charcoal/15 bg-warm-ivory/40 px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white"
                        />
                        <button
                          type="button"
                          disabled={submittingId === order.orderId}
                          onClick={() => void handleSubmitReview(order.orderId)}
                          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-end rounded-xl bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:opacity-60"
                        >
                          {submittingId === order.orderId && (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          )}
                          Submit Review
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Submitted Reviews */}
          <section className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-charcoal">
              Submitted Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="mt-2 text-xs text-charcoal/55">
                You haven&apos;t submitted any reviews yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-charcoal/10">
                {reviews.map((review) => (
                  <li key={review.id} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-charcoal/10 bg-warm-ivory">
                          <Image
                            src={review.listingImage}
                            alt={review.listingTitle}
                            fill
                            sizes="48px"
                            unoptimized={review.listingImage.startsWith("http")}
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-charcoal">
                            {review.listingTitle}
                          </p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="inline-flex items-center gap-0.5 text-burgundy">
                              {[...Array(review.rating)].map((_, idx) => (
                                <Star
                                  key={idx}
                                  className="size-3.5 fill-burgundy text-burgundy"
                                  aria-hidden="true"
                                />
                              ))}
                            </span>
                            <span className="text-xs text-charcoal/50">
                              {dateFormatter.format(new Date(review.createdAt))}
                            </span>
                          </div>
                          {review.comment && (
                            <p className="mt-2 text-sm text-charcoal/75">
                              {review.comment}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={deletingId === review.id}
                        onClick={() => void handleDelete(review.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-charcoal/15 px-2.5 text-xs font-semibold text-charcoal/65 hover:bg-warm-ivory hover:text-burgundy disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </BuyerShell>
  )
}
