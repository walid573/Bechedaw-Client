import { Suspense } from "react"
import { redirect } from "next/navigation"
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
  /** Repeated params arrive as arrays; single params as strings. */
  category?: string | string[]
  minPrice?: string | string[]
  maxPrice?: string | string[]
  condition?: string | string[]
  location?: string | string[]
  q?: string | string[]
  sort?: string | string[]
  page?: string | string[]
}

function firstValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

function toValueArray(value: string | string[] | undefined): string[] {
  if (value === undefined) return []
  const values = Array.isArray(value) ? value : [value]
  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
}

async function ListingsSuspense({ searchParams }: { searchParams: Promise<BrowseSearchParams> }) {
  const sp = await searchParams

  // Build params from current URL query, preserving filters and sort.
  // Multi-value filters (category, condition) keep every selected value.
  const params: GetPaginatedListingsParams = {}
  const categories = toValueArray(sp.category)
  if (categories.length > 0) params.category = categories
  const minPrice = firstValue(sp.minPrice)
  if (minPrice !== undefined && minPrice !== "") params.minPrice = Number(minPrice)
  const maxPrice = firstValue(sp.maxPrice)
  if (maxPrice !== undefined && maxPrice !== "") params.maxPrice = Number(maxPrice)
  const conditions = toValueArray(sp.condition)
  if (conditions.length > 0) params.condition = conditions
  const location = firstValue(sp.location)
  if (location) params.location = location
  const q = firstValue(sp.q)
  if (q) params.q = q

  const sortParam = firstValue(sp.sort)
  if (sortParam) params.sort = sortParam

  const pageParam = Number(firstValue(sp.page) ?? 1)
  params.page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1

  const { listings, meta, error } = await getPaginatedListings(params)

  // Out-of-range page (e.g. stale bookmark after filters narrowed results):
  // send the user to the last valid page instead of a misleading
  // "no listings match" message. All active filters are preserved.
  if (!error && meta.total > 0 && meta.totalPages >= 1 && meta.page > meta.totalPages) {
    const redirectParams = new URLSearchParams()
    for (const category of categories) redirectParams.append("category", category)
    if (params.minPrice !== undefined) {
      redirectParams.set("minPrice", String(params.minPrice))
    }
    if (params.maxPrice !== undefined) {
      redirectParams.set("maxPrice", String(params.maxPrice))
    }
    for (const condition of conditions) redirectParams.append("condition", condition)
    if (location) redirectParams.set("location", location)
    if (q) redirectParams.set("q", q)
    if (sortParam) redirectParams.set("sort", sortParam)
    redirectParams.set("page", String(meta.totalPages))
    redirect(`/browse?${redirectParams.toString()}`)
  }

  return (
    <ListingsPage
      initialListings={listings}
      meta={meta}
      error={error}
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
