"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  PackagePlus,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
  type LucideIcon,
} from "lucide-react"
import {
  AdminActivityChart,
  type AdminActivityPoint,
} from "@/components/dashboard/admin-activity-chart"
import { cn } from "@/lib/utils"

interface KpiItem {
  label: string
  value: string
  accent?: "burgundy"
}

interface DistributionItem {
  label: string
  count: number
  percent: number
  barClass: string
}

interface ActivityEvent {
  id: string
  title: string
  subtitle: string
  timeAgo: string
  icon: LucideIcon
}

interface QuickAction {
  id: string
  label: string
  href: string
  primary?: boolean
}

const SAMPLE_KPIS: KpiItem[] = [
  { label: "Total Users", value: "1,240" },
  { label: "Total Sellers", value: "186" },
  { label: "Total Listings", value: "412", accent: "burgundy" },
  { label: "Total Orders", value: "328" },
]

const SAMPLE_ACTIVITY_POINTS: AdminActivityPoint[] = [
  { label: "Jul", newListings: 52, completedOrders: 38 },
  { label: "Aug", newListings: 64, completedOrders: 44 },
  { label: "Sep", newListings: 76, completedOrders: 61 },
  { label: "Oct", newListings: 92, completedOrders: 78 },
  { label: "Nov", newListings: 108, completedOrders: 76 },
  { label: "Dec", newListings: 124, completedOrders: 94, highlight: true },
]

const SAMPLE_LISTING_DISTRIBUTION: DistributionItem[] = [
  { label: "Active", count: 248, percent: 60, barClass: "bg-burgundy" },
  { label: "Sold", count: 103, percent: 25, barClass: "bg-peach" },
  { label: "Pending Review", count: 41, percent: 10, barClass: "bg-[#DFB7AE]" },
  { label: "Rejected", count: 20, percent: 5, barClass: "bg-[#C9BFC1]" },
]

const SAMPLE_RECENT_ACTIVITY: ActivityEvent[] = [
  {
    id: "act-1",
    title: "New user registration — Farhana Akter",
    subtitle: "Dhaka · Buyer account",
    timeAgo: "12m ago",
    icon: UserPlus,
  },
  {
    id: "act-2",
    title: "Seller application submitted — Rafiul Karim",
    subtitle: "Chattogram · Pending review",
    timeAgo: "28m ago",
    icon: ShieldCheck,
  },
  {
    id: "act-3",
    title: "New listing submitted — Minimalist Wooden Desk Lamp",
    subtitle: "Listed by Rahim Ahmed · ৳1,800",
    timeAgo: "1h ago",
    icon: PackagePlus,
  },
  {
    id: "act-4",
    title: "Order placed — #ORD-8421 (Apple iPhone 13)",
    subtitle: "Buyer: Tasnim Rahman · Stripe",
    timeAgo: "2h ago",
    icon: ShoppingBag,
  },
]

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

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

export function AdminOverview() {

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
            style={{ fontFamily: "var(--font-admin-heading)" }}
          >
            Admin Overview
          </h1>
          <p className="mt-1 text-sm text-[#8B8585]">
            Monitor marketplace activity and manage Bechedaw.
          </p>
        </div>

        <span className="inline-flex w-fit items-center rounded-full bg-[#F5E4DE] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-burgundy">
          Illustrative Sample Data
        </span>
      </header>

      {/* KPI Row */}
      <section aria-label="Marketplace statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_KPIS.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]"
            >
              <p className="text-xs font-medium text-[#8B8585]">{kpi.label}</p>
              <p
                className={cn(
                  "mt-2 text-3xl font-bold tracking-tight",
                  kpi.accent === "burgundy" ? "text-burgundy" : "text-charcoal",
                )}
                style={{ fontFamily: "var(--font-admin-heading)" }}
              >
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Charts Row */}
      <section
        aria-label="Marketplace analytics"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)] lg:col-span-7">
          <div className="mb-4">
            <h2
              className="text-base font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              Marketplace Activity Over Time
            </h2>
            <p className="mt-0.5 text-xs text-[#8B8585]">
              Monthly new listings and completed orders (Sample)
            </p>
          </div>
          <AdminActivityChart points={SAMPLE_ACTIVITY_POINTS} />
        </div>

        <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)] lg:col-span-5">
          <div className="mb-6">
            <h2
              className="text-base font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              Listing Status Distribution
            </h2>
            <p className="mt-0.5 text-xs text-[#8B8585]">
              Current breakdown across 412 sample listings
            </p>
          </div>

          <div className="space-y-5">
            {SAMPLE_LISTING_DISTRIBUTION.map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-charcoal">{item.label}</span>
                  <span className="font-medium text-[#8B8585]">
                    {item.count} ({item.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F7ECE8]">
                  <div
                    className={cn("h-full rounded-full transition-all", item.barClass)}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Row: Recent Activity + Quick Actions */}
      <section
        aria-label="Recent activity and quick actions"
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)] lg:col-span-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              className="text-base font-bold text-charcoal"
              style={{ fontFamily: "var(--font-admin-heading)" }}
            >
              Recent Activity
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
              Latest Events
            </span>
          </div>

          <ul className="divide-y divide-[#F5EAE5]">
            {SAMPLE_RECENT_ACTIVITY.map((event) => {
              const Icon = event.icon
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
                      <p className="text-sm font-semibold text-charcoal">
                        {event.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#8B8585]">
                        {event.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 pt-0.5 text-xs text-[#8B8585]">
                    {event.timeAgo}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="h-fit rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)] lg:col-span-4">
          <h2
            className="mb-4 text-base font-bold text-charcoal"
            style={{ fontFamily: "var(--font-admin-heading)" }}
          >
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
        </div>
      </section>
    </div>
  )
}
