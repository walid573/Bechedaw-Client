import Image from "next/image"
import Link from "next/link"
import {
  BadgeCheck,
  CircleCheckBig,
  Clock3,
  Package,
  Plus,
  ShoppingBag,
  Truck,
  type LucideIcon,
} from "lucide-react"
import type { SellerDashboardData, SellerKpiIcon } from "@/lib/api/seller"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"
import { SalesOverviewChart } from "@/components/dashboard/sales-overview-chart"
import { StatusPill } from "@/components/dashboard/status-pill"

const KPI_META: Record<SellerKpiIcon, { icon: LucideIcon; tone: string }> = {
  listings: { icon: Package, tone: "bg-burgundy/10 text-burgundy" },
  active: { icon: CircleCheckBig, tone: "bg-peach/40 text-burgundy" },
  pending: {
    icon: Clock3,
    tone: "border border-burgundy/10 bg-warm-ivory text-charcoal/65",
  },
  sold: { icon: BadgeCheck, tone: "bg-charcoal text-warm-ivory" },
  orders: { icon: ShoppingBag, tone: "bg-burgundy/10 text-burgundy" },
  revenue: { icon: BadgeCheck, tone: "bg-peach/40 text-burgundy" },
  shipments: { icon: Truck, tone: "bg-burgundy/10 text-burgundy" },
}

const cardClass = "rounded-2xl border border-burgundy/10 bg-white p-5 sm:p-6"

export function SellerOverview({ data }: { data: SellerDashboardData }) {
  const { kpis, salesOverview, recentOrders, recentListings } = data

  return (
    <div className="space-y-6">
      {/* Greeting + primary action */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px] sm:leading-tight">
            Welcome back!
          </h1>
          <p className="mt-1.5 text-sm text-charcoal/60">
            Here&apos;s how your listings are performing today.
          </p>
        </div>
        <Link
          href="/listing/create"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-[background-color,scale] duration-150 ease-out hover:bg-burgundy/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 focus-visible:ring-offset-warm-ivory sm:self-auto"
        >
          <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
          Create Listing
        </Link>
      </header>

      {/* KPI cards */}
      <section aria-label="Listing summary">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const meta = KPI_META[kpi.icon]
            const Icon = meta.icon
            return (
              <li
                key={kpi.id}
                className="rounded-2xl border border-burgundy/10 bg-white p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-charcoal/50">
                    {kpi.label}
                  </p>
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      meta.tone,
                    )}
                    aria-hidden="true"
                  >
                    <Icon className="size-[18px]" />
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold tracking-tight text-charcoal tabular-nums">
                  {kpi.value}
                </p>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Sales overview chart */}
      <section aria-labelledby="sales-overview-heading" className={cardClass}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="sales-overview-heading"
              className="text-base font-semibold tracking-tight text-charcoal sm:text-lg"
            >
              Sales Overview
            </h2>
            <p className="mt-0.5 text-xs text-charcoal/55">Monthly revenue in BDT</p>
          </div>
          {salesOverview.isSampleData && (
            <span className="inline-flex h-6 shrink-0 items-center rounded-full border border-burgundy/10 bg-warm-ivory px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-charcoal/55">
              Sample data
            </span>
          )}
        </div>
        <div className="mt-5">
          <SalesOverviewChart
            points={salesOverview.points}
            currency={salesOverview.currency}
          />
        </div>
      </section>

      {/* Recent activity */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Recent orders */}
        <section
          id="recent-orders"
          aria-labelledby="recent-orders-heading"
          className={cn(cardClass, "min-w-0 scroll-mt-24")}
        >
          <h2
            id="recent-orders-heading"
            className="text-base font-semibold tracking-tight text-charcoal sm:text-lg"
          >
            Recent Orders
          </h2>

          {/* Small screens: stacked rows instead of a horizontally scrolling table */}
          <ul className="mt-3 divide-y divide-burgundy/10 sm:hidden">
            {recentOrders.map((order) => (
              <li key={order.id} className="py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium text-charcoal/75">
                    {order.orderNumber}
                  </span>
                  <StatusPill status={order.status} />
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-3">
                  <p className="min-w-0 text-sm font-medium text-charcoal">
                    {order.itemTitle}
                  </p>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-charcoal">
                    {formatPrice(order.amount, order.currency)}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[460px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-burgundy/10 text-[11px] font-semibold uppercase tracking-[0.12em] text-charcoal/45">
                  <th scope="col" className="pb-3 pr-4 font-semibold">
                    Order
                  </th>
                  <th scope="col" className="pb-3 pr-4 font-semibold">
                    Item
                  </th>
                  <th scope="col" className="pb-3 pr-4 text-right font-semibold">
                    Amount
                  </th>
                  <th scope="col" className="pb-3 text-right font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-burgundy/10">
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors duration-150 hover:bg-warm-ivory/60"
                  >
                    <td className="whitespace-nowrap py-3.5 pr-4 font-mono text-xs font-medium text-charcoal/75">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-charcoal">
                      {order.itemTitle}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4 text-right font-semibold tabular-nums text-charcoal">
                      {formatPrice(order.amount, order.currency)}
                    </td>
                    <td className="whitespace-nowrap py-3.5 text-right">
                      <StatusPill status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent listings */}
        <section
          id="recent-listings"
          aria-labelledby="recent-listings-heading"
          className={cn(cardClass, "min-w-0 scroll-mt-24")}
        >
          <h2
            id="recent-listings-heading"
            className="text-base font-semibold tracking-tight text-charcoal sm:text-lg"
          >
            Recent Listings
          </h2>
          <ul className="mt-4 space-y-3">
            {recentListings.map((listing) => (
              <li
                key={listing.id}
                className="flex items-center gap-3.5 rounded-xl border border-burgundy/10 bg-warm-ivory/40 p-2.5 sm:p-3"
              >
                <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-warm-ivory sm:size-16">
                  <Image
                    src={listing.image}
                    alt={listing.imageAlt}
                    fill
                    sizes="64px"
                    unoptimized={listing.image.toLowerCase().endsWith(".svg")}
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-charcoal">
                    {listing.title}
                  </p>
                  <p className="mt-1 text-sm font-bold tabular-nums text-burgundy">
                    {formatPrice(listing.price, listing.currency)}
                  </p>
                </div>
                <StatusPill status={listing.status} className="shrink-0" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
