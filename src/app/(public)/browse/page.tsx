import { Suspense } from "react"
import { BrowseHeroSection } from "@/components/browse-hero-section"
import { ListingsPage } from "@/components/listings-page"
import { getPaginatedListings } from "@/lib/data/public-listing"
import type { GetPaginatedListingsParams } from "@/lib/data/public-listing"

export const dynamic = "force-dynamic"

function BrowseHeroSuspense() {
  return (
    <Suspense fallback={
      <div className="w-full bg-white">
        <div className="container-custom py-10 sm:py-14 lg:py-16">
          <div className="animate-pulse space-y-6 max-w-4xl">
            <div className="h-5 w-48 bg-charcoal/10 rounded-full" />
            <div className="h-8 w-3/4 bg-charcoal/10 rounded" />
            <div className="h-4 w-full bg-charcoal/10 rounded" />
            <div className="h-12 w-full bg-charcoal/10 rounded-md" />
            <div className="h-8 w-full bg-charcoal/10 rounded-md" />
          </div>
        </div>
      </div>
    }>
      <BrowseHeroSection />
    </Suspense>
  )
}

interface BrowseSearchParams {
  category?: string
  minPrice?: string
  maxPrice?: string
  condition?: string
  location?: string
  q?: string
  sort?: string
  page?: string
}

async function ListingsSuspense({ searchParams }: { searchParams: Promise<BrowseSearchParams> }) {
  const sp = await searchParams

  // Build params from current URL query, preserving filters and sort
  const params: GetPaginatedListingsParams = {}
  if (sp.category) params.category = sp.category
  if (sp.minPrice) params.minPrice = Number(sp.minPrice)
  if (sp.maxPrice) params.maxPrice = Number(sp.maxPrice)
  if (sp.condition) params.condition = sp.condition
  if (sp.location) params.location = sp.location
  if (sp.q) params.q = sp.q

  const sortParam = sp.sort
  if (sortParam) params.sort = sortParam

  // Always start at page 1 on initial load; changing filters also resets to page 1
  const pageParam = Number(sp.page ?? 1)
  params.page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1

  const { listings, meta } = await getPaginatedListings(params)

  return (
    <ListingsPage
      initialListings={listings}
      meta={meta}
    />
  )
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<BrowseSearchParams>
}) {
  return (
    <>
      <BrowseHeroSuspense />
      <Suspense
        fallback={
          <div className="w-full bg-warm-ivory">
            <div className="container-custom py-10 sm:py-14 lg:py-20">
              <div className="animate-pulse space-y-6 max-w-5xl">
                <div className="h-8 w-1/3 bg-charcoal/10 rounded" />
                <div className="h-4 w-full bg-charcoal/10 rounded-md" />
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="aspect-4/3 bg-charcoal/10 rounded-xl" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        }
      >
        <ListingsSuspense searchParams={searchParams} />
      </Suspense>
    </>
  )
}