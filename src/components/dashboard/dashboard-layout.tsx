import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Shared layout primitives for the buyer, seller and admin dashboards.
 *
 * The data region keeps a stable height across loading, error, empty and
 * populated states so pagination and the sections below it never jump. The
 * values are minimums only: longer lists still grow naturally, and mobile
 * keeps a smaller floor so cards are not stretched across a whole viewport.
 */
/**
 * Min-height for data regions to keep pagination and sections below stable.
 * This is a minimum floor only; content grows naturally when there are longer lists.
 * Mobile keeps a smaller floor to avoid stretching cards across the whole viewport.
 */
export const DASHBOARD_DATA_MIN_HEIGHT = "min-h-[440px] sm:min-h-[540px]"

/** Consistent bottom-anchored pagination bar used by data regions. */
export const dashboardPaginationClass =
  "flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-[#F3E7E2] px-5 py-3.5 text-xs text-[#8B8585]"

type DashboardTableSkeletonProps = {
  /** Number of placeholder rows. Pass the active page size to match real content. */
  rows?: number
  /** Row height; defaults to a desktop table row with a thumbnail. */
  rowClassName?: string
  className?: string
}

/**
 * Skeleton that mirrors a data panel (header + rows + pagination) instead of
 * replacing the whole section with a short spinner. Opacity-only animation,
 * so it never changes layout once the real rows arrive.
 *
 * Uses `animate-pulse` on background colors only; the global
 * `prefers-reduced-motion` CSS suppresses animation duration entirely.
 */
export function DashboardTableSkeleton({
  rows = 6,
  rowClassName = "h-[92px] sm:h-[72px]",
  className,
}: DashboardTableSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "overflow-hidden rounded-2xl border border-[#EFE2DC] bg-white",
        DASHBOARD_DATA_MIN_HEIGHT,
        className,
      )}
    >
      <div className="h-11 border-b border-[#F3E7E2] bg-warm-ivory/60" />
      <div className="divide-y divide-[#F5EAE5]">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className={cn("flex items-center gap-4 px-5", rowClassName)}>
            <span className="size-9 shrink-0 animate-pulse rounded-lg bg-warm-ivory/80" />
            <span className="h-3 w-1/3 animate-pulse rounded bg-warm-ivory/80" />
            <span className="ml-auto h-3 w-16 animate-pulse rounded bg-warm-ivory/80" />
          </div>
        ))}
      </div>
      <div className="flex min-h-14 items-center justify-between gap-3 border-t border-[#F3E7E2] px-5 py-3.5">
        <span className="h-3 w-32 animate-pulse rounded bg-warm-ivory/80" />
        <span className="h-8 w-40 animate-pulse rounded-lg bg-warm-ivory/80" />
      </div>
    </div>
  )
}

type DashboardStatePanelProps = {
  icon?: React.ReactNode
  title: string
  description?: string
  action?: React.ReactNode
  tone?: "neutral" | "error"
  className?: string
}

/** Error/empty panel that occupies the same region as a populated table. */
export function DashboardStatePanel({
  icon,
  title,
  description,
  action,
  tone = "neutral",
  className,
}: DashboardStatePanelProps) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border bg-white p-8 text-center",
        DASHBOARD_DATA_MIN_HEIGHT,
        tone === "error" ? "border-red-200" : "border-[#EFE2DC]",
        className,
      )}
    >
      {icon}
      <p className="mt-2 text-sm font-semibold text-charcoal">{title}</p>
      {description && <p className="mt-1 text-xs text-[#8B8585]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Stable min-height wrapper shared by card grid skeletons. */
export const DASHBOARD_CARD_GRID_MIN_HEIGHT = "min-h-[440px] sm:min-h-[560px]"

type DashboardCardSkeletonProps = {
  /** Number of placeholder cards. */
  count?: number
  /** Card height; matches the real listing/wishlist card aspect ratio. */
  cardClassName?: string
  className?: string
  /** Column layout for the placeholder grid. Defaults to 1-col mobile, 2-col sm, 3-col lg. */
  gridClassName?: string
}

/**
 * Skeleton for card grids (wishlist, listings, overview side panels). Preserves
 * grid dimensions and spacing so the loaded grid never shifts.
 */
export function DashboardCardSkeleton({
  count = 3,
  cardClassName = "h-72 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80",
  className,
  gridClassName = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3",
}: DashboardCardSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(DASHBOARD_CARD_GRID_MIN_HEIGHT, className)}
    >
      <div className={cn(gridClassName, "mt-6")}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className={cardClassName} />
        ))}
      </div>
    </div>
  )
}

type DashboardKpiSkeletonProps = {
  /** Number of placeholder KPI cards (default 4). */
  count?: number
  className?: string
}

/**
 * Skeleton for KPI metric cards. Matches the 2-col sm / 4-col xl grid used by
 * buyer overview and admin statistics sections.
 */
export function DashboardKpiSkeleton({
  count = 4,
  className,
}: DashboardKpiSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("mt-6 space-y-6", className)}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80"
          />
        ))}
      </div>
    </div>
  )
}

type DashboardFormSkeletonProps = {
  /** Overall min-height of the form region. */
  minHeight?: string
  className?: string
}

/**
 * Skeleton for profile/settings/application forms. Preserves label, input and
 * section dimensions so the loaded form never collapses or jumps.
 */
export function DashboardFormSkeleton({
  minHeight = "min-h-[520px] sm:min-h-[600px]",
  className,
}: DashboardFormSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("mt-6", minHeight, className)}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Two label/input pairs per row */}
        <div className="col-span-2">
          <div className="h-4 animate-pulse rounded bg-[#EFE2DC] w-1/4" />
        </div>
        <div className="col-span-2">
          <div className="h-11 animate-pulse rounded-xl border border-charcoal/15 bg-white" />
        </div>
        <div>
          <div className="h-4 animate-pulse rounded bg-[#EFE2DC] w-1/3" />
        </div>
        <div>
          <div className="h-11 animate-pulse rounded-xl border border-charcoal/15 bg-white" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3">
        <div className="h-4 animate-pulse rounded bg-[#EFE2DC] w-1/2" />
        <div className="h-9 animate-pulse rounded-xl border border-charcoal/15 bg-white w-full sm:w-2/3" />
      </div>
      <div className="mt-6">
        <div className="h-4 animate-pulse rounded bg-[#EFE2DC] w-1/3" />
        <div className="mt-1.5 h-20 animate-pulse rounded-xl border border-charcoal/15 bg-white" />
      </div>
      <div className="mt-6 flex items-center justify-end gap-3 border-t border-charcoal/10 pt-5">
        <div className="h-11 animate-pulse rounded-xl border border-charcoal/15 bg-white w-48" />
      </div>
    </div>
  )
}

type DashboardDetailSkeletonProps = {
  /** Header block height (matches order detail title area). */
  headerClassName?: string
  /** Content block min-height (matches detail body area). */
  contentClassName?: string
  className?: string
}

/**
 * Skeleton for detail pages (order details, listing details). Matches the
 * two-part layout: a compact header block plus a taller content region.
 */
export function DashboardDetailSkeleton({
  headerClassName = "h-44 animate-pulse rounded-2xl border border-charcoal/10 bg-white/80",
  contentClassName =
    "min-h-[420px] animate-pulse rounded-2xl border border-charcoal/10 bg-white/80 sm:min-h-[520px]",
  className,
}: DashboardDetailSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("mt-6 space-y-4", className)}
    >
      <div className={headerClassName} />
      <div className={contentClassName} />
    </div>
  )
}
