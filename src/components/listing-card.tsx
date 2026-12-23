"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Heart, Lock } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useWishlist } from "@/components/wishlist-provider"
import type { Listing } from "@/lib/types"
import { formatConditionLabel } from "@/lib/conditions"
import { formatPrice } from "@/lib/data/listings"
import { cn } from "@/lib/utils"

interface ListingCardProps {
  listing: Listing & { tags?: string[] }
}

export function ListingCard({ listing }: ListingCardProps) {
  const router = useRouter()
  const { user, hydrated } = useAuth()
  const { isSaved, isPending, toggle } = useWishlist()
  const saved = isSaved(listing.id)
  const pending = isPending(listing.id)

  async function handleToggleWishlist(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
    event.stopPropagation()
    if (!hydrated || pending) return
    if (!user) {
      router.push(`/signin?next=${encodeURIComponent(`/listing/${listing.id}`)}`)
      return
    }
    await toggle(listing.id)
  }

  return (
    <article className="group relative overflow-hidden rounded-xl border border-charcoal/5 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/listing/${listing.id}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-burgundy"
        aria-label={`View ${listing.title}`}
      >
        <div className="relative aspect-4/3 overflow-hidden bg-warm-ivory">
          <Image
            src={listing.image}
            alt={listing.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
          {listing.isReserved && (
            <span
              className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-charcoal/85 px-2.5 py-1 text-[10px] font-semibold text-warm-ivory shadow-sm backdrop-blur-sm"
              aria-label="Reserved by another buyer"
            >
              <Lock className="size-3" aria-hidden="true" />
              Reserved
            </span>
          )}
        </div>

        <div className="px-3.5 pb-4 pt-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-charcoal/45">
            {listing.category}
            {listing.tags && listing.tags.length > 0 && (
              <span className="inline-block ml-1 text-xs font-semibold text-burgundy bg-burgundy/10 px-1.5 py-0.5 rounded-full">
                {listing.tags.join(' · ')}
              </span>
            )}
          </p>
          <h3 className="mt-1 truncate text-xs font-semibold text-charcoal transition-colors group-hover:text-burgundy">
            {listing.title}
          </h3>
          {listing.description?.trim() && (
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-charcoal/55">
              {listing.description.trim()}
            </p>
          )}
          <p className="mt-2 text-sm font-bold text-burgundy">
            {formatPrice(listing.price, listing.currency)}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {listing.condition && (
              <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-2 py-0.5 text-[10px] font-semibold text-burgundy">
                {formatConditionLabel(listing.condition)}
              </span>
            )}
            <span className="text-[10px] text-charcoal/45">{listing.location}</span>
          </div>
        </div>
      </Link>
      
      {/* Save / wishlist button */}
      <button
        type="button"
        onClick={(event) => void handleToggleWishlist(event)}
        disabled={!hydrated || pending}
        aria-busy={pending}
        className={cn(
          "absolute right-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors hover:text-burgundy disabled:cursor-wait disabled:opacity-70",
          saved
            ? "text-burgundy"
            : "text-charcoal/45 hover:text-burgundy"
        )}
        aria-label={saved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`}
        aria-pressed={saved}
      >
        <Heart
          className={cn("size-3.5", saved && "fill-current")}
          aria-hidden="true"
        />
      </button>
    </article>
  )
}