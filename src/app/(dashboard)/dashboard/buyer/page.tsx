"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  CreditCard,
  Heart,
  RefreshCw,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { BuyerShell } from "@/components/dashboard/buyer-shell"
import { StatusPill } from "@/components/dashboard/status-pill"
import {
  getBuyerOrderSummary,
  getBuyerProfile,
  getBuyerReviews,
  getBuyerWishlist,
  listBuyerOrders,
  type BuyerMarketplaceProfile,
  type BuyerOrderRow,
  type BuyerOrderSummary,
  type BuyerReviewItem,
  type WishlistItem,
} from "@/lib/api/buyer"
import { formatPrice } from "@/lib/data/listings"
import {
  DashboardCardSkeleton,
  DashboardKpiSkeleton,
} from "@/components/dashboard/dashboard-layout"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date)
}

function orderSubline(order: BuyerOrderRow): string {
  const date = formatDate(order.placedAt)
  switch (order.status) {
    case "pending":
      return order.paymentStatus === "paid"
        ? `${date} · Paid — awaiting seller confirmation`
        : `${date} · Awaiting Payment`
    case "confirmed":
      return `${date} · Confirmed by seller`
    case "shipped":
      return `${date} · Shipped`
    case "delivered":
      return `${date} · Delivered`
    case "cancelled":
      return `${date} · Cancelled`
    case "refunded":
      return `${date} · Refunded`
  }
}

export default function BuyerOverviewPage() {
  const { user } = useAuth()
  const [profile, setProfile] = React.useState<BuyerMarketplaceProfile | null>(null)
  const [summary, setSummary] = React.useState<BuyerOrderSummary | null>(null)
  const [recentOrders, setRecentOrders] = React.useState<BuyerOrderRow[]>([])
  const [wishlist, setWishlist] = React.useState<WishlistItem[]>([])
  const [reviews, setReviews] = React.useState<BuyerReviewItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    const load = async () => {
      const [profileRes, summaryRes, ordersRes, wishlistRes, reviewsRes] = await Promise.all([
        getBuyerProfile(),
        getBuyerOrderSummary(),
        listBuyerOrders({ page: 1, limit: 3 }),
        getBuyerWishlist(),
        getBuyerReviews(),
      ])

      if (cancelled) return

      if (!summaryRes.body.success || !ordersRes.body.success) {
        setError(
          !summaryRes.body.success
            ? summaryRes.body.message
            : !ordersRes.body.success
              ? ordersRes.body.message
              : "Failed to load your dashboard.",
        )
        setLoading(false)
        return
      }

      if (profileRes.body.success && profileRes.body.data?.user) {
        setProfile(profileRes.body.data.user)
      }
      setSummary(summaryRes.body.data)
      setRecentOrders(ordersRes.body.data)
      if (wishlistRes.body.success && Array.isArray(wishlistRes.body.data)) {
        setWishlist(wishlistRes.body.data)
      }
      if (reviewsRes.body.success && reviewsRes.body.data?.reviews) {
        setReviews(reviewsRes.body.data.reviews)
      }
      setError(null)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadNonce])

  const firstName = (profile?.name ?? user?.name ?? "there").split(/\s+/)[0]
  const activeOrdersCount =
    (summary?.pendingOrders ?? 0) +
    (summary?.confirmedOrders ?? 0) +
    (summary?.shippedOrders ?? 0)
  const paidAndDeliveredCount =
    (summary?.confirmedOrders ?? 0) +
    (summary?.shippedOrders ?? 0) +
    (summary?.deliveredOrders ?? 0)

  return (
    <BuyerShell cityLabel={profile?.city || undefined}>
      {/* Header matching Stitch Buyer Hub */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-charcoal sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-charcoal/60">
            Keep track of your active orders, saved items, and recent marketplace activity.
          </p>
        </div>
        <Link
          href="/browse"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-burgundy px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
        >
          Explore Listings
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <>
          {/* 4 KPI Card skeletons in the same grid position */}
          <DashboardKpiSkeleton count={4} />

          {/* 2-Column Main Grid skeleton panel placeholders */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <section
              aria-labelledby="recent-orders-heading"
              className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs lg:col-span-8"
            >
              <DashboardCardSkeleton count={3} cardClassName="h-56 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" gridClassName="divide-y divide-charcoal/10 space-y-3" />
            </section>
            <div className="space-y-6 lg:col-span-4">
              <section
                aria-labelledby="saved-items-heading"
                className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-xs"
              >
                <DashboardCardSkeleton count={1} cardClassName="h-64 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
              </section>
              <section
                aria-labelledby="delivery-details-heading"
                className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-xs"
              >
                <DashboardCardSkeleton count={1} cardClassName="h-64 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80" />
              </section>
            </div>
          </div>
        </>
      ) : error ? (
        <div
          role="alert"
          className="mt-8 rounded-2xl border border-burgundy/15 bg-white p-8 text-center shadow-xs"
        >
          <AlertCircle className="mx-auto size-8 text-burgundy" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-charcoal">
            Couldn&apos;t load buyer overview
          </h2>
          <p className="mt-1 text-sm text-charcoal/60">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setReloadNonce((n) => n + 1)
            }}
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-burgundy px-4 text-sm font-semibold text-white hover:bg-burgundy/90"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* 4 KPI Cards */}
          <section
            aria-label="Order and wishlist summary"
            className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <KpiCard
              title="Total Orders"
              value={String(summary?.totalOrders ?? 0)}
              subtitle={`${summary?.deliveredOrders ?? 0} delivered · ${summary?.cancelledOrders ?? 0} cancelled`}
              icon={ShoppingBag}
            />
            <KpiCard
              title="Active Orders"
              value={String(activeOrdersCount)}
              subtitle={`${summary?.pendingOrders ?? 0} pending · ${summary?.confirmedOrders ?? 0} confirmed · ${summary?.shippedOrders ?? 0} shipped`}
              icon={Truck}
            />
            <KpiCard
              title="Saved in Wishlist"
              value={String(wishlist.length)}
              subtitle="Available listings"
              icon={Heart}
            />
            <KpiCard
              title="Total Spent"
              value={formatPrice(summary?.totalSpent ?? 0, "BDT")}
              subtitle={`Across ${paidAndDeliveredCount} confirmed ${paidAndDeliveredCount === 1 ? "order" : "orders"}`}
              icon={CreditCard}
              highlightValue
            />
          </section>

          {/* 2-Column Main Grid */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left: Recent Orders */}
            <section
              aria-labelledby="recent-orders-heading"
              className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs lg:col-span-8"
            >
              <div className="flex items-center justify-between gap-4 border-b border-charcoal/10 pb-4">
                <div>
                  <h2
                    id="recent-orders-heading"
                    className="text-base font-bold text-charcoal"
                  >
                    Recent Orders
                  </h2>
                  <p className="text-xs text-charcoal/55">
                    Your latest marketplace purchases
                  </p>
                </div>
                <Link
                  href="/dashboard/buyer/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy hover:underline"
                >
                  View All Orders
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              {recentOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <ShoppingBag
                    className="mx-auto size-9 text-charcoal/25"
                    aria-hidden="true"
                  />
                  <p className="mt-3 text-sm font-semibold text-charcoal">
                    No orders yet
                  </p>
                  <p className="mt-1 text-xs text-charcoal/55">
                    When you buy an item on Bechedaw, it will appear here.
                  </p>
                  <Link
                    href="/browse"
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
                  >
                    Browse Listings
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-charcoal/10">
                  {recentOrders.map((order) => (
                    <li
                      key={order.id}
                      className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-charcoal/10 bg-warm-ivory">
                          <Image
                            src={order.listing.image || "/listing-placeholder.svg"}
                            alt={order.listing.imageAlt}
                            fill
                            sizes="56px"
                            unoptimized={order.listing.image.startsWith("http")}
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
                          <p className="mt-0.5 truncate text-sm font-bold text-charcoal">
                            {order.listing.title}
                          </p>
                          <p className="text-xs text-charcoal/55">
                            {orderSubline(order)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                        <span className="text-sm font-extrabold text-charcoal">
                          {formatPrice(order.amount, order.currency)}
                        </span>
                        <Link
                          href={`/dashboard/buyer/orders/${order.id}`}
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-charcoal/15 bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy"
                        >
                          View Details
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Right: Saved Items + Delivery Details */}
            <div className="space-y-6 lg:col-span-4">
              {/* Saved Items */}
              <section
                aria-labelledby="saved-items-heading"
                className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-3">
                  <h2
                    id="saved-items-heading"
                    className="text-sm font-bold text-charcoal"
                  >
                    Saved Items
                  </h2>
                  <Link
                    href="/dashboard/buyer/wishlist"
                    className="text-xs font-semibold text-burgundy hover:underline"
                  >
                    View All
                  </Link>
                </div>

                {wishlist.length === 0 ? (
                  <p className="py-6 text-center text-xs text-charcoal/55">
                    No saved listings yet. Save items while browsing!
                  </p>
                ) : (
                  <ul className="divide-y divide-charcoal/10">
                    {wishlist.slice(0, 3).map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/listing/${item.id}`}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-warm-ivory/40"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-charcoal/10 bg-warm-ivory">
                              <Image
                                src={item.image}
                                alt={item.imageAlt}
                                fill
                                sizes="44px"
                                unoptimized={item.image.startsWith("http")}
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-charcoal">
                                {item.title}
                              </p>
                              <p className="text-xs font-semibold text-burgundy">
                                {formatPrice(item.price, item.currency)}
                              </p>
                            </div>
                          </div>
                          <ChevronRight
                            className="size-4 shrink-0 text-charcoal/35"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Delivery Details & Become a Seller */}
              <section
                aria-labelledby="delivery-details-heading"
                className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-3">
                  <h2
                    id="delivery-details-heading"
                    className="text-sm font-bold text-charcoal"
                  >
                    Account Details
                  </h2>
                  <Link
                    href="/dashboard/buyer/settings"
                    className="text-xs font-semibold text-burgundy hover:underline"
                  >
                    Edit
                  </Link>
                </div>

                <div className="space-y-1 text-xs leading-5 text-charcoal/65">
                  <p className="text-sm font-semibold text-charcoal">
                    {profile?.name ?? user?.name}
                  </p>
                  <p>{profile?.city ? `${profile.city}, Bangladesh` : "City not set"}</p>
                  <p>{profile?.phone || "Phone not set"}</p>
                </div>

                <Link
                  href="/apply-seller"
                  className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-peach/50 bg-warm-ivory px-3 text-xs font-semibold text-burgundy transition-colors hover:bg-peach/20"
                >
                  <Store className="size-4" aria-hidden="true" />
                  Become a Seller on Bechedaw
                </Link>
              </section>
            </div>
          </div>

          {/* Recent Reviews */}
          <section
            aria-labelledby="recent-reviews-heading"
            className="rounded-2xl border border-charcoal/10 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center justify-between gap-4 border-b border-charcoal/10 pb-4">
              <div>
                <h2
                  id="recent-reviews-heading"
                  className="text-base font-bold text-charcoal"
                >
                  Your Reviews
                </h2>
                <p className="text-xs text-charcoal/55">
                  Recent reviews you&apos;ve submitted
                </p>
              </div>
              <Link
                href="/dashboard/buyer/reviews"
                className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy hover:underline"
              >
                View All
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {reviews.length === 0 ? (
              <div className="py-12 text-center">
                <Star
                  className="mx-auto size-9 text-charcoal/25"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-charcoal">
                  No reviews yet
                </p>
                <p className="mt-1 text-xs text-charcoal/55">
                  Your submitted reviews will appear here after you rate a
                  delivered order.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-charcoal/10">
                {reviews.slice(0, 3).map((review) => (
                  <li key={review.id} className="py-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-charcoal/10 bg-warm-ivory">
                          <Image
                            src={review.listingImage}
                            alt={review.listingTitle}
                            fill
                            sizes="48px"
                            unoptimized={review.listingImage.startsWith("http")}
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal/50">
                              {review.listingTitle}
                            </span>
                            <div className="flex items-center gap-0.5 text-sm font-semibold text-charcoal">
                              {Array.from({ length: 5 }, (_, i) => (
                                <Star
                                  key={i}
                                  className={`size-4 ${
                                    i < review.rating
                                      ? "fill-yellow-400 text-yellow-400"
                                      : "text-charcoal/20"
                                  }`}
                                  aria-hidden="true"
                                />
                              ))}
                            </div>
                          </div>
                          <p className="mt-1 truncate text-xs text-charcoal/55">
                            {review.comment}
                          </p>
                          <p className="mt-1 text-[11px] text-charcoal/45">
                            {formatDate(review.createdAt)}
                          </p>
                        </div>
                      </div>
                      {review.listingPublicId && (
                        <Link
                          href={`/listing/${review.listingPublicId}`}
                          className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-charcoal/15 bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy"
                        >
                          View Listing
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </BuyerShell>
  )
}

function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  highlightValue = false,
}: {
  title: string
  value: string
  subtitle: string
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
  highlightValue?: boolean
}) {
  return (
    <div className="rounded-2xl border border-charcoal/10 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-charcoal/60">{title}</span>
        <span className="flex size-8 items-center justify-center rounded-full bg-peach/20 text-burgundy">
          <Icon className="size-4" aria-hidden={true} />
        </span>
      </div>
      <p
        className={
          highlightValue
            ? "mt-3 text-2xl font-extrabold tracking-tight text-burgundy"
            : "mt-3 text-2xl font-extrabold tracking-tight text-charcoal"
        }
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-charcoal/55">{subtitle}</p>
    </div>
  )
}
