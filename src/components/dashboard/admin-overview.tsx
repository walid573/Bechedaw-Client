"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CircleAlert,
  Package,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react"
import {
  AdminActivityChart,
  type AdminActivityPoint,
} from "@/components/dashboard/admin-activity-chart"
import { fetchAdminOverview, type AdminOverviewData } from "@/lib/api/admin"
import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const cardClass =
  "rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]"

const headingStyle = { fontFamily: "var(--font-admin-heading)" } as const

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
})

function formatBdt(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`
}

function formatCount(value: number): string {
  return value.toLocaleString("en-US")
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? "—" : `${dateFormatter.format(date)} UTC`
}

const ACTIVITY_ICONS: Record<AdminOverviewData["recentActivity"][number]["type"], LucideIcon> = {
  listing: Package,
  order: ShoppingBag,
  application: ShieldCheck,
  user: UserPlus,
}

const LISTING_STATUS_STYLES: Record<string, string> = {
  active: "bg-burgundy",
  sold: "bg-peach",
  pending: "bg-[#DFB7AE]",
  rejected: "bg-[#C9BFC1]",
}

const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: "bg-[#DFB7AE]",
  paid: "bg-burgundy",
  delivered: "bg-[#8E6B54]",
  failed: "bg-[#C9BFC1]",
  cancelled: "bg-charcoal/25",
}

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  pending: "Pending review",
  sold: "Sold",
  rejected: "Rejected",
  paid: "Paid",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
  refunded: "Refunded",
}

interface QuickAction {
  id: string
  label: string
  href: string
  primary?: boolean
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: "seller-apps",
    label: "Review Seller Applications",
    href: "/dashboard/admin/seller-applications",
    primary: true,
  },
  {
    id: "pending-listings",
    label: "Review Pending Listings",
    href: "/dashboard/admin/listings",
  },
  {
    id: "manage-users",
    label: "Manage Users",
    href: "/dashboard/admin/users",
  },
]

/* -------------------------------------------------------------------------- */
/* Presentational helpers                                                      */
/* -------------------------------------------------------------------------- */

function KpiCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string
  value: string
  detail?: string
  accent?: boolean
}) {
  return (
    <div className={cardClass}>
      <p className="text-xs font-medium text-[#8B8585]">{label}</p>
      <p
        className={cn(
          "mt-2 text-3xl font-bold tracking-tight tabular-nums",
          accent ? "text-burgundy" : "text-charcoal",
        )}
        style={headingStyle}
      >
        {value}
      </p>
      {detail && <p className="mt-1.5 text-[11px] leading-4 text-[#8B8585]">{detail}</p>}
    </div>
  )
}

function DistributionBars({
  items,
  styles,
  emptyMessage,
}: {
  items: Array<{ status: string; count: number; percent: number }>
  styles: Record<string, string>
  emptyMessage: string
}) {
  if (items.length === 0) {
    return <p className="text-xs leading-5 text-[#8B8585]">{emptyMessage}</p>
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <div key={item.status}>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-charcoal">
              {STATUS_LABELS[item.status] ?? item.status}
            </span>
            <span className="font-medium tabular-nums text-[#8B8585]">
              {formatCount(item.count)} ({item.percent}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F7ECE8]">
            <div
              className={cn("h-full rounded-full", styles[item.status] ?? "bg-charcoal/30")}
              style={{ width: `${Math.max(item.percent, item.count > 0 ? 2 : 0)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading platform statistics…</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className={cn(cardClass, "animate-pulse")}>
            <div className="h-3 w-24 rounded bg-[#F1E4DF]" />
            <div className="mt-3 h-8 w-20 rounded bg-[#F1E4DF]" />
            <div className="mt-2 h-3 w-32 rounded bg-[#F7ECE8]" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={cn(cardClass, "lg:col-span-7")}>
          <div className="h-4 w-48 rounded bg-[#F1E4DF]" />
          <div className="mt-4 h-[220px] w-full animate-pulse rounded-xl bg-[#F7ECE8] sm:h-[240px]" />
        </div>
        <div className={cn(cardClass, "lg:col-span-5")}>
          <div className="h-4 w-40 rounded bg-[#F1E4DF]" />
          <div className="mt-6 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="h-3 w-28 rounded bg-[#F7ECE8]" />
                <div className="mt-2 h-2 w-full rounded bg-[#F7ECE8]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Overview                                                                    */
/* -------------------------------------------------------------------------- */

export function AdminOverview() {
  const [data, setData] = React.useState<AdminOverviewData | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const overview = await fetchAdminOverview()
        if (cancelled) return
        setData(overview)
        setError(null)
      } catch (err) {
        if (cancelled) return
        setData(null)
        setError(
          err instanceof Error && err.message
            ? err.message
            : "We couldn't load platform statistics.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadNonce])

  const retry = React.useCallback(() => {
    setLoading(true)
    setError(null)
    setReloadNonce((nonce) => nonce + 1)
  }, [])

  const activityPoints: AdminActivityPoint[] = React.useMemo(() => {
    if (!data) return []
    return data.monthly.map((point, index) => ({
      label: point.label,
      newListings: point.listings,
      completedOrders: point.orders,
      highlight: index === data.monthly.length - 1,
    }))
  }, [data])

  const hasMarketplaceData = React.useMemo(() => {
    if (!data) return false
    return data.users.total > 0 || data.listings.total > 0 || data.orders.total > 0
  }, [data])

  const chartHasData = activityPoints.some(
    (point) => point.newListings > 0 || point.completedOrders > 0,
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
            style={headingStyle}
          >
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Monitor marketplace activity and manage Bechedaw.
          </p>
        </div>

        {data && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#F5E4DE] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-burgundy">
            <BadgeCheck className="size-3" aria-hidden="true" />
            Live data · {formatTimestamp(data.generatedAt)}
          </span>
        )}
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-burgundy/20 bg-[#fff2ee] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-charcoal">
                Couldn&apos;t load platform statistics
              </p>
              <p className="mt-0.5 text-xs leading-5 text-charcoal/65">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={retry}
            className={cn(
              "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white transition-colors hover:bg-burgundy/90",
              focusRing,
            )}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <OverviewSkeleton />
      ) : !data ? (
        <div className={cn(cardClass, "py-14 text-center")}>
          <ShieldCheck className="mx-auto size-9 text-charcoal/25" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-charcoal">
            Statistics are unavailable
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-[#8B8585]">
            The admin statistics service did not return any data. Retry, or keep
            managing the marketplace from the sections below.
          </p>
          <button
            type="button"
            onClick={retry}
            className={cn(
              "mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
              focusRing,
            )}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : (
        <>
          {!hasMarketplaceData && (
            <div className="rounded-2xl border border-dashed border-burgundy/25 bg-white px-5 py-4">
              <p className="text-sm font-semibold text-charcoal">
                No marketplace activity yet
              </p>
              <p className="mt-1 text-xs leading-5 text-[#8B8585]">
                Every figure below is computed from live collections. Counts stay at
                zero until the first accounts, listings and orders exist.
              </p>
            </div>
          )}

          {/* Primary KPIs */}
          <section aria-label="Marketplace statistics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Total Users"
                value={formatCount(data.users.total)}
                detail={`${formatCount(data.users.buyers)} buyers · ${formatCount(
                  data.users.admins,
                )} admins · ${formatCount(data.users.banned)} banned`}
              />
              <KpiCard
                label="Total Sellers"
                value={formatCount(data.users.sellers)}
                detail={`${formatCount(data.sellerApplications.approved)} approved via application · ${
                  data.sellerApplications.pending
                } pending applications`}
              />
              <KpiCard
                label="Total Listings"
                value={formatCount(data.listings.total)}
                detail={`${formatCount(data.listings.active)} active · ${formatCount(
                  data.listings.pending,
                )} pending · ${formatCount(data.listings.sold)} sold`}
                accent
              />
              <KpiCard
                label="Total Orders"
                value={formatCount(data.orders.total)}
                detail={`${formatCount(data.orders.confirmed)} confirmed · ${formatCount(
                  data.orders.shipped,
                )} shipped · ${formatCount(data.orders.delivered)} delivered · ${formatCount(
                  data.orders.cancelled,
                )} cancelled · ${formatCount(data.orders.refunded)} refunded`}
              />
            </div>
          </section>

          {/* Money + trust KPIs */}
          <section aria-label="Revenue and payment statistics">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Gross Paid"
                value={formatBdt(data.revenue.grossPaidAmount)}
                detail={`${formatCount(
                  data.payments.paid + data.payments.refunded,
                )} settled payments (includes refunded)`}
                accent
              />
              <KpiCard
                label="Refunded"
                value={formatBdt(data.revenue.refundedAmount)}
                detail={`${formatCount(data.payments.refunded)} refunded · ${formatCount(
                  data.payments.refundProcessing,
                )} processing · ${data.payments.requiresManualReview} awaiting manual review`}
              />
              <KpiCard
                label="Net Retained"
                value={formatBdt(data.revenue.netRetainedAmount)}
                detail={`Gross paid minus confirmed refunds · ${formatBdt(
                  data.revenue.grossOrderAmount,
                )} order revenue (excludes refunded orders)`}
              />
              <KpiCard
                label="Community Reviews"
                value={formatCount(data.reviews.total)}
                detail={
                  data.reviews.total > 0
                    ? `${data.reviews.averageRating.toFixed(1)} average rating`
                    : "No reviews submitted yet"
                }
              />
            </div>
          </section>

          {/* Charts */}
          <section
            aria-label="Marketplace analytics"
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            <div className={cn(cardClass, "lg:col-span-7")}>
              <div className="mb-4">
                <h2 className="text-base font-bold text-charcoal" style={headingStyle}>
                  Marketplace Activity Over Time
                </h2>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Monthly new listings and order revenue from confirmed, shipped or delivered
                  orders — excludes refunded and cancelled orders (last 6 months)
                </p>
              </div>
              {chartHasData ? (
                <AdminActivityChart points={activityPoints} />
              ) : (
                <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-burgundy/20 bg-warm-ivory/40 px-6 text-center sm:h-[240px]">
                  <p className="text-xs leading-5 text-[#8B8585]">
                    No listings or orders in the last six months yet.
                  </p>
                </div>
              )}
            </div>

            <div className={cn(cardClass, "lg:col-span-5")}>
              <div className="mb-6">
                <h2 className="text-base font-bold text-charcoal" style={headingStyle}>
                  Listing Status Distribution
                </h2>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Current breakdown across {formatCount(data.listings.total)} listings
                </p>
              </div>
              <DistributionBars
                items={data.listingStatus}
                styles={LISTING_STATUS_STYLES}
                emptyMessage="No listings have been created yet."
              />
            </div>
          </section>

          {/* Orders by status + categories */}
          <section
            aria-label="Order status and category performance"
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            <div className={cn(cardClass, "lg:col-span-5")}>
              <div className="mb-6">
                <h2 className="text-base font-bold text-charcoal" style={headingStyle}>
                  Orders by Status
                </h2>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  {formatCount(data.orders.total)} orders ·{" "}
                  {formatCount(data.payments.expired)} expired payments
                </p>
              </div>
              <DistributionBars
                items={data.orderStatus}
                styles={ORDER_STATUS_STYLES}
                emptyMessage="No orders have been placed yet."
              />
            </div>

            <div className={cn(cardClass, "lg:col-span-7")}>
              <div className="mb-4">
                <h2 className="text-base font-bold text-charcoal" style={headingStyle}>
                  Most Popular Categories
                </h2>
                <p className="mt-0.5 text-xs text-[#8B8585]">
                  Categories with the most listings
                </p>
              </div>
              {data.topCategories.length === 0 ? (
                <p className="text-xs leading-5 text-[#8B8585]">
                  No categorised listings yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#F5EAE5]">
                  {data.topCategories.map((category) => (
                    <li
                      key={category.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <span className="truncate text-sm font-medium text-charcoal">
                        {category.name}
                      </span>
                      <span className="shrink-0 text-xs font-medium tabular-nums text-[#8B8585]">
                        {formatCount(category.count)}{" "}
                        {category.count === 1 ? "listing" : "listings"} ({category.percent}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Recent activity + quick actions */}
          <section
            aria-label="Recent activity and quick actions"
            className="grid grid-cols-1 gap-5 lg:grid-cols-12"
          >
            <div className={cn(cardClass, "lg:col-span-8")}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-charcoal" style={headingStyle}>
                  Recent Activity
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                  Latest records
                </span>
              </div>

              {data.recentActivity.length === 0 ? (
                <p className="py-6 text-center text-xs leading-5 text-[#8B8585]">
                  No marketplace events have been recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#F5EAE5]">
                  {data.recentActivity.map((event) => {
                    const Icon = ACTIVITY_ICONS[event.type] ?? Package
                    return (
                      <li
                        key={event.id}
                        className="flex items-start justify-between gap-3 py-3.5 first:pt-2 last:pb-1"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-warm-ivory text-burgundy">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-charcoal">
                              {event.title}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#8B8585]">
                              {event.subtitle}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 pt-0.5 text-[11px] tabular-nums text-[#8B8585]">
                          {formatTimestamp(event.createdAt)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div className={cn(cardClass, "h-fit lg:col-span-4")}>
              <h2 className="mb-4 text-base font-bold text-charcoal" style={headingStyle}>
                Quick Actions
              </h2>

              <div className="space-y-2.5">
                {QUICK_ACTIONS.map((action) => (
                  <Link
                    key={action.id}
                    href={action.href}
                    className={cn(
                      "flex h-11 w-full items-center justify-between rounded-lg px-4 text-xs font-semibold transition-colors",
                      focusRing,
                      action.primary
                        ? "bg-burgundy text-white shadow-sm hover:bg-burgundy/90"
                        : "border border-[#E8DCD7] bg-white text-charcoal hover:border-burgundy/30 hover:bg-warm-ivory/60",
                    )}
                  >
                    <span>{action.label}</span>
                    <ArrowRight
                      className={cn(
                        "size-4 shrink-0",
                        action.primary ? "text-white" : "text-burgundy",
                      )}
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-[#F5EAE5] pt-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#8B8585]">
                    <Users className="size-3.5" aria-hidden="true" />
                    Pending applications
                  </dt>
                  <dd className="font-semibold tabular-nums text-charcoal">
                    {formatCount(data.sellerApplications.pending)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#8B8585]">
                    <Package className="size-3.5" aria-hidden="true" />
                    Listings awaiting review
                  </dt>
                  <dd className="font-semibold tabular-nums text-charcoal">
                    {formatCount(data.listings.pending)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#8B8585]">
                    <Banknote className="size-3.5" aria-hidden="true" />
                    Failed payments
                  </dt>
                  <dd className="font-semibold tabular-nums text-charcoal">
                    {formatCount(data.payments.failed)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#8B8585]">
                    <Star className="size-3.5" aria-hidden="true" />
                    Average rating
                  </dt>
                  <dd className="font-semibold tabular-nums text-charcoal">
                    {data.reviews.total > 0 ? data.reviews.averageRating.toFixed(1) : "—"}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
