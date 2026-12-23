import Link from "next/link"
import { ArrowRight, Star } from "lucide-react"
import { ListingCard } from "@/components/listing-card"
import type { Listing } from "@/lib/types"

interface FeaturedListingsSectionProps {
  /**
   * Started by the homepage so the listings request runs in parallel with
   * the categories request; this component awaits it inside the page's
   * Suspense boundary so the skeleton streams first and the hero does not
   * have to wait for listings.
   */
  listingsPromise: Promise<Listing[]>
}

export async function FeaturedListingsSection({
  listingsPromise,
}: FeaturedListingsSectionProps) {
  const listings = await listingsPromise

  return (
    <section
      id="featured-listings"
      className="w-full bg-white"
      aria-labelledby="featured-listings-heading"
    >
      <div className="container-custom py-16 sm:py-20 lg:py-24">
        {/* Header */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center rounded-full border border-peach/50 bg-peach/10 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-peach">
              <Star className="size-3" aria-hidden="true" />
              Featured
            </span>
            <h2
              id="featured-listings-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl"
            >
              Curated picks for you.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/55">
              Hand-selected active listings that the Bechedaw team is highlighting this week.
            </p>
          </div>
          <Link
            href="/browse"
            className="group inline-flex shrink-0 items-center gap-1.5 self-start text-xs font-medium text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 sm:self-auto"
          >
            View all listings
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Content: empty fallback or listing cards */}
        {listings.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-charcoal/15 bg-warm-ivory px-6 py-14 text-center">
            <Star className="mx-auto size-9 text-charcoal/25" aria-hidden="true" />
            <p className="mt-3 text-base font-semibold text-charcoal">
              No featured listings right now
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-charcoal/60">
              Featured listings are hand-picked active products. When available, they will appear here.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Link
                href="/browse"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
              >
                Browse all listings
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

/**
 * Lightweight skeleton shown by the homepage's Suspense boundary while the
 * featured listings request is in flight. Mirrors the section shell and card grid
 * so the layout does not shift when the real content streams in.
 */
export function FeaturedListingsSectionSkeleton() {
  return (
    <section
      id="featured-listings"
      className="w-full bg-white"
      aria-labelledby="featured-listings-heading"
      aria-busy="true"
    >
      <span className="sr-only">Loading featured listings…</span>
      <div className="container-custom py-16 sm:py-20 lg:py-24" aria-hidden="true">
        {/* Header skeleton */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <div className="h-6 w-28 animate-pulse rounded-full bg-peach/10" />
            <div className="mt-3 h-9 w-72 max-w-full animate-pulse rounded-lg bg-charcoal/10" />
            <div className="mt-3 h-5 w-96 max-w-full animate-pulse rounded-lg bg-charcoal/10" />
          </div>
          <div className="h-5 w-32 shrink-0 animate-pulse rounded-lg bg-burgundy/10" />
        </div>

        {/* Card skeleton grid */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-charcoal/5 bg-white shadow-sm"
            >
              <div className="aspect-4/3 animate-pulse bg-charcoal/10" />
              <div className="px-3.5 pb-4 pt-3">
                <div className="h-3 w-20 animate-pulse rounded bg-charcoal/10" />
                <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-charcoal/10" />
                <div className="mt-2 h-4 w-full animate-pulse rounded bg-charcoal/10" />
                <div className="mt-3 h-5 w-16 animate-pulse rounded bg-burgundy/10" />
                <div className="mt-3 flex items-center gap-1.5">
                  <div className="h-5 w-16 animate-pulse rounded-full bg-burgundy/10" />
                  <div className="h-3 w-20 animate-pulse rounded bg-charcoal/10" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}