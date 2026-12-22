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
  cancelled: "bg-charcoal/5 text-charcoal/50",
  refunded: "bg-charcoal/5 text-charcoal/50",
}

export function StatusPill({
  status,
  className,
}: {
  status: PillStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
        PILL_STYLES[status],
        className,
      )}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {PILL_LABELS[status]}
    </span>
  )
}
