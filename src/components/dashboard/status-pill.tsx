import type { SellerListingStatus, SellerOrderStatus } from "@/lib/api/seller"
import { cn } from "@/lib/utils"

type PillStatus = SellerOrderStatus | SellerListingStatus

const PILL_LABELS: Record<PillStatus, string> = {
  active: "Active",
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  sold: "Sold",
  rejected: "Rejected",
  removed: "Removed",
  cancelled: "Cancelled",
  refunded: "Refunded",
}

const PILL_STYLES: Record<PillStatus, string> = {
  // Live / settled: brand tint
  active: "bg-burgundy/10 text-burgundy",
  confirmed: "bg-burgundy/10 text-burgundy",
  // Needs attention: warm peach
  pending: "bg-peach/40 text-charcoal",
  shipped: "bg-peach/40 text-charcoal",
  // Completed: neutral charcoal
  delivered: "bg-charcoal/10 text-charcoal",
  sold: "bg-charcoal/10 text-charcoal/75",
  // Closed / unsuccessful: muted
  rejected: "bg-burgundy/5 text-burgundy/80",
  removed: "bg-charcoal/10 text-charcoal/60",
  cancelled: "bg-charcoal/5 text-charcoal/50",
  refunded: "bg-charcoal/5 text-charcoal/50",
}

/** Neutral fallback so an unexpected API status never renders an unstyled pill. */
const FALLBACK_LABEL = "Unknown"
const FALLBACK_STYLE = "bg-charcoal/10 text-charcoal/60"

export function StatusPill({
  status,
  className,
}: {
  status: PillStatus
  className?: string
}) {
  const label = PILL_LABELS[status] ?? FALLBACK_LABEL
  const style = PILL_STYLES[status] ?? FALLBACK_STYLE
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
        style,
        className,
      )}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  )
}
