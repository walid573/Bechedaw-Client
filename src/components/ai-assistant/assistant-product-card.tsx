"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowUpRight, ImageIcon } from "lucide-react"
import type { RecommendedListing } from "@/lib/api/ai"

interface AssistantProductCardProps {
  listing: RecommendedListing
}

/**
 * Compact recommendation card rendered inside an assistant message.
 *
 * The backend only returns `{ id, title, price, condition }`. Image and
 * location are not part of the verified contract, so they are never fabricated:
 * a neutral image placeholder is shown and location is omitted when absent.
 */
export function AssistantProductCard({ listing }: AssistantProductCardProps) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-burgundy/10 bg-white p-2 transition-colors hover:border-burgundy/30 hover:bg-burgundy/5">
      <div className="flex size-12 shrink-0 items-center justify-center rounded-md border border-charcoal/10 bg-warm-ivory">
        <ImageIcon className="size-4 text-charcoal/20" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-charcoal" title={listing.title}>
          {listing.title}
        </p>
        <p className="text-[11px] font-bold text-burgundy">
          ৳{listing.price.toLocaleString()}
        </p>
        {listing.condition && (
          <span className="mt-0.5 inline-block rounded bg-charcoal/5 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-charcoal/55">
            {formatCondition(listing.condition)}
          </span>
        )}
      </div>
      <Link
        href={`/listing/${listing.id}`}
        aria-label={`View ${listing.title}`}
        className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-burgundy px-2 py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
      >
        View
        <ArrowUpRight className="size-3" aria-hidden="true" />
      </Link>
    </div>
  )
}

/** Human-readable label for the backend condition enum. */
function formatCondition(condition: string): string {
  switch (condition) {
    case "like_new":
      return "Like New"
    case "new":
      return "New"
    case "good":
      return "Good"
    case "fair":
      return "Fair"
    default:
      return condition
  }
}
