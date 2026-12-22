import Link from "next/link"
import { getListings, formatPrice } from "@/lib/data/listings"
import { getPublicListingById } from "@/lib/data/public-listing"
import { getPublicSellerProfileServer } from "@/lib/data/public-seller"
import { ListingDetailsClient } from "@/components/listing-details-client"
import { ListingCard } from "@/components/listing-card"
import { ListingReviews } from "@/components/listing-reviews"
import type { Listing } from "@/lib/types"
import { notFound } from "next/navigation"

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateStaticParams() {
  const listings = await getListings()
  return listings.map((listing) => ({
    id: listing.id,
  }))
}

/**
 * Resolves live DB listings from the Express API so seller-created listings
 * open via `/listing/{id}`. Unknown ids fall through to notFound().
 */
async function findListing(id: string): Promise<Listing | null> {
  return getPublicListingById(id)
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params
  const listing = await findListing(id)
  if (!listing) return { title: "Listing Not Found — Bechedaw" }
  return {
    title: `${listing.title} — Bechedaw`,
    description: `Buy ${listing.title} pre-loved on Bechedaw for ${formatPrice(listing.price, listing.currency)}.`,
  }
}

export default async function ListingPage({ params }: PageProps) {
  const { id } = await params
  const listing = await findListing(id)

  if (!listing) {
    notFound()
  }

  // Load the real public seller profile for the Listed By card. If the seller
  // profile is unavailable, the card falls back to the listing's own seller
  // name/avatar and omits optional fields (never mock seller data).
  const sellerResult = listing.sellerId
    ? await getPublicSellerProfileServer(listing.sellerId, {
        page: 1,
        limit: 1,
        sort: "newest",
      })
    : null
  const seller = sellerResult?.data?.seller ?? null

  const listings = await getListings()
  const relatedListings = listings
    .filter((item) => item.id !== listing.id && item.title !== listing.title)
    .slice(0, 4)

  return (
    <div className="w-full bg-warm-ivory min-h-screen pb-20">
      <div className="container-custom py-6 sm:py-8 lg:py-10">
        <nav className="flex items-center gap-2 text-xs sm:text-sm text-charcoal/50 mb-8" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-burgundy transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/browse" className="hover:text-burgundy transition-colors">
            Browse Listings
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/browse?category=${encodeURIComponent(listing.categorySlug ?? listing.category)}`} className="hover:text-burgundy transition-colors">
            {listing.category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-charcoal font-medium truncate max-w-[200px]" aria-current="page">
            {listing.title}
          </span>
        </nav>

        <ListingDetailsClient key={listing.id} listing={listing} seller={seller} />

        {/* Reviews (delivered-order buyers only; hidden when none) */}
        <ListingReviews listingId={listing.id} />

        {/* You may also like */}
        <section className="mt-16">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-burgundy shrink-0 w-fit">
                You may also like
              </span>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-charcoal sm:text-4xl">
                More finds worth exploring.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-charcoal/55 max-w-[42ch]">
                Discover more pre-loved products you might love.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedListings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
