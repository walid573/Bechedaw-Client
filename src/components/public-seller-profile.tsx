"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Package,
  RefreshCw,
  Store,
} from "lucide-react"
import { ListingCard } from "@/components/listing-card"
import { UserAvatar } from "@/components/user-avatar"
import {
  fetchPublicSellerProfile,
  PUBLIC_SELLER_PAGE_LIMIT,
  toListingCardModel,
  type PublicSeller,
  type PublicSellerListing,
  type PublicSellerPagination,
  type PublicSellerSort,
} from "@/lib/api/public-seller"
import { cn } from "@/lib/utils"

const SORT_OPTIONS: ReadonlyArray<{ label: string; value: PublicSellerSort }> = [
  { label: "Recently Added", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
]

const memberSinceFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

function formatMemberSince(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : memberSinceFormatter.format(date)
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const GRID_CLASS = "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"

function ListingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-xl border border-charcoal/5 bg-white shadow-sm"
    >
      <div className="aspect-4/3 w-full animate-pulse bg-warm-ivory" />
      <div className="space-y-2.5 px-3.5 pb-4 pt-3">
        <div className="h-2.5 w-1/3 animate-pulse rounded bg-warm-ivory" />
        <div className="h-3 w-3/4 animate-pulse rounded bg-warm-ivory" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-warm-ivory" />
        <div className="h-2.5 w-2/3 animate-pulse rounded bg-warm-ivory" />
      </div>
    </div>
  )
}

function InfoRow({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-burgundy/10 pb-3 last:border-b-0 last:pb-0">
      <dt className="text-charcoal/55">{term}</dt>
      <dd className="text-right font-medium text-charcoal">{children}</dd>
    </div>
  )
}

interface PublicSellerProfileProps {
  seller: PublicSeller
  initialListings: PublicSellerListing[]
  initialMeta: PublicSellerPagination
  initialSort: PublicSellerSort
  initialPage: number
}

export function PublicSellerProfile({
  seller: initialSeller,
  initialListings,
  initialMeta,
  initialSort,
  initialPage,
}: PublicSellerProfileProps) {
  const [seller, setSeller] = React.useState(initialSeller)
  const [listings, setListings] = React.useState(initialListings)
  const [meta, setMeta] = React.useState(initialMeta)
  const [sort, setSort] = React.useState<PublicSellerSort>(initialSort)
  const [page, setPage] = React.useState(initialPage)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const requestIdRef = React.useRef(0)

  async function loadListings(nextSort: PublicSellerSort, nextPage: number) {
    const requestId = ++requestIdRef.current
    setIsLoading(true)
    setError(null)
    try {
      const { body } = await fetchPublicSellerProfile(seller.id, {
        page: nextPage,
        limit: PUBLIC_SELLER_PAGE_LIMIT,
        sort: nextSort,
      })
      if (requestId !== requestIdRef.current) return
      if (!body.success) {
        setError(body.message || "We couldn't load this seller's listings. Please try again.")
        return
      }
      setSeller(body.data.seller)
      setListings(body.data.listings)
      setMeta(body.meta)
      setSort(nextSort)
      setPage(nextPage)
    } catch {
      if (requestId === requestIdRef.current) {
        setError("We couldn't reach the Bechedaw server. Please try again.")
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false)
    }
  }

  function handleSortChange(nextSort: PublicSellerSort) {
    setSort(nextSort)
    setPage(1)
    void loadListings(nextSort, 1)
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage)
    void loadListings(sort, nextPage)
  }

  function handleRetry() {
    void loadListings(sort, page)
  }

  const memberSince = formatMemberSince(seller.memberSince)
  const skeletonCount = Math.max(
    1,
    Math.min(meta.limit, meta.total > 0 ? meta.total : PUBLIC_SELLER_PAGE_LIMIT),
  )

  return (
    <div className="w-full bg-warm-ivory pb-20">
      <div className="container-custom py-8 sm:py-10 lg:py-12">
        {/* Seller Header */}
        <header className="rounded-2xl border border-burgundy/10 bg-white p-6 shadow-[0_10px_32px_-20px_rgba(112,45,60,0.35)] sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <UserAvatar
              image={seller.avatar}
              name={seller.name}
              alt={`${seller.name}'s profile picture`}
              sizes="112px"
              className="size-24 border border-burgundy/10 bg-warm-ivory sm:size-28"
              fallbackClassName="bg-warm-ivory text-2xl sm:text-3xl"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
                  {seller.name}
                </h1>
                {seller.sellerStatus === "approved" && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-burgundy/15 bg-burgundy/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-burgundy">
                    <BadgeCheck className="size-3" aria-hidden="true" />
                    Approved Seller
                  </span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-charcoal/60 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-burgundy" aria-hidden="true" />
                  {seller.location}
                </span>
                {memberSince && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-burgundy" aria-hidden="true" />
                    Member since {memberSince}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Package className="size-4 text-burgundy" aria-hidden="true" />
                  {seller.activeListings} active{" "}
                  {seller.activeListings === 1 ? "listing" : "listings"}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* About + Seller Information */}
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section
            aria-labelledby="seller-about-heading"
            className="rounded-2xl border border-burgundy/10 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2"
          >
            <h2
              id="seller-about-heading"
              className="text-base font-bold text-charcoal"
            >
              About the Seller
            </h2>
            {seller.businessName && (
              <p className="mt-2 text-sm font-semibold text-burgundy">{seller.businessName}</p>
            )}
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal/70">
              {seller.businessDescription ||
                seller.bio ||
                "This seller hasn't added a bio yet."}
            </p>
            {seller.businessDescription && seller.bio && (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-charcoal/60">
                {seller.bio}
              </p>
            )}
          </section>

          <section
            aria-labelledby="seller-info-heading"
            className="rounded-2xl border border-burgundy/10 bg-white p-6 shadow-sm sm:p-8"
          >
            <h2
              id="seller-info-heading"
              className="text-base font-bold text-charcoal"
            >
              Seller Information
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              {seller.businessName && (
                <InfoRow term="Business">{seller.businessName}</InfoRow>
              )}
              <InfoRow term="Location">{seller.location}</InfoRow>
              {seller.sellerStatus === "approved" && (
                <InfoRow term="Status">Approved Seller</InfoRow>
              )}
              {memberSince && <InfoRow term="Member Since">{memberSince}</InfoRow>}
              <InfoRow term="Active Listings">
                {seller.activeListings}
              </InfoRow>
            </dl>
          </section>
        </div>

        {/* Seller Product Listings */}
        <section aria-labelledby="seller-listings-heading" className="mt-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="seller-listings-heading"
                className="text-xl font-bold tracking-tight text-charcoal sm:text-2xl"
              >
                Products from {seller.name}
              </h2>
              <p className="mt-1 text-sm text-charcoal/60">
                Active listings from this seller.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <label className="flex items-center gap-2 text-xs text-charcoal/60">
                Sort by:
                <span className="relative">
                  <select
                    value={sort}
                    disabled={isLoading}
                    onChange={(event) =>
                      handleSortChange(event.target.value as PublicSellerSort)
                    }
                    className={cn(
                      "h-9 appearance-none rounded-lg border border-burgundy/10 bg-white pl-3 pr-8 text-xs font-medium text-charcoal outline-none transition-colors focus:border-burgundy/40 focus-visible:ring-2 focus-visible:ring-burgundy/20 disabled:cursor-not-allowed disabled:opacity-60",
                      focusRing,
                    )}
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 text-charcoal/60"
                    aria-hidden="true"
                  />
                </span>
              </label>
              <p className="text-xs text-charcoal/60" aria-live="polite">
                {error
                  ? "Could not load listings"
                  : `${meta.total} active ${meta.total === 1 ? "listing" : "listings"}`}
              </p>
            </div>
          </div>

          <div
            className="mt-5 min-h-[420px] sm:min-h-[520px]"
            aria-busy={isLoading}
          >
            {error ? (
              <div
                role="alert"
                className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-burgundy/20 bg-white p-8 text-center"
              >
                <AlertCircle className="size-8 text-burgundy" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold text-charcoal">
                  We couldn&apos;t load this seller&apos;s listings
                </p>
                <p className="mt-1 max-w-md text-xs leading-5 text-charcoal/60">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={isLoading}
                  className={cn(
                    "mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white transition-colors hover:bg-burgundy/90 disabled:opacity-50",
                    focusRing,
                  )}
                >
                  <RefreshCw
                    className={cn("size-3.5", isLoading && "animate-spin")}
                    aria-hidden="true"
                  />
                  Try again
                </button>
              </div>
            ) : isLoading ? (
              <div className={GRID_CLASS}>
                {Array.from({ length: skeletonCount }).map((_, index) => (
                  <ListingCardSkeleton key={index} />
                ))}
              </div>
            ) : listings.length === 0 ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-charcoal/15 bg-white px-6 py-16 text-center">
                <Store className="size-8 text-burgundy/60" aria-hidden="true" />
                <p className="mt-3 text-base font-semibold text-charcoal">
                  No active listings yet
                </p>
                <p className="mt-1 max-w-md text-sm leading-6 text-charcoal/60">
                  This seller doesn&apos;t have any active products right now. Check
                  back later or browse other listings.
                </p>
                <Link
                  href="/browse"
                  className={cn(
                    "mt-4 inline-flex h-9 items-center rounded-lg border border-burgundy/15 bg-white px-4 text-xs font-semibold text-burgundy transition-colors hover:bg-warm-ivory",
                    focusRing,
                  )}
                >
                  Browse Listings
                </Link>
              </div>
            ) : (
              <div className={GRID_CLASS}>
                {listings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={toListingCardModel(listing)}
                  />
                ))}
              </div>
            )}
          </div>

          {!error && meta.totalPages > 1 && (
            <div className="mt-6 flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-xl border border-burgundy/10 bg-white px-4 py-3 text-xs text-charcoal/60">
              <span>
                Showing page <strong className="text-charcoal">{meta.page}</strong> of{" "}
                <strong className="text-charcoal">{meta.totalPages}</strong> (
                {meta.total} active {meta.total === 1 ? "listing" : "listings"})
                {isLoading && (
                  <span className="ml-2 inline-flex items-center gap-1 font-medium text-burgundy">
                    <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
                    Loading...
                  </span>
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading || meta.page <= 1}
                  onClick={() => handlePageChange(meta.page - 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-burgundy/10 bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={isLoading || meta.page >= meta.totalPages}
                  onClick={() => handlePageChange(meta.page + 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-burgundy/10 bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
