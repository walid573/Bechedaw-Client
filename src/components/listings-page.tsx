"use client"

import { useMemo } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertCircle, ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react"
import { ListingCard } from "@/components/listing-card"

import type { Listing } from "@/lib/types"
import { BrowseFilters } from "./browse-filters"
import type { ListingsPaginationMeta } from "@/lib/data/public-listing"

// Values are the backend `sort` enum values (validated by the API Zod schema):
// newest | price_asc | price_desc | name_asc | name_desc | popularity | relevance.
const sortOptions = [
  { label: "Newest first", value: "newest" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Name: A to Z", value: "name_asc" },
  { label: "Name: Z to A", value: "name_desc" },
  { label: "Most Popular", value: "popularity" },
] as const

const SORT_VALUES = new Set<string>(sortOptions.map((option) => option.value))

interface ListingsPageProps {
  /** Server-fetched listings for the current page (falls back to mock below). */
  initialListings?: Listing[]
  /** Backend pagination metadata (page/total/totalPages/hasNext). */
  meta?: ListingsPaginationMeta
  /** Non-null when the listings request failed; rendered as an error state. */
  error?: string | null
}

export function ListingsPage({ initialListings = [], meta, error = null }: ListingsPageProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const rawSort = searchParams.get("sort") ?? "newest"
  const sort = SORT_VALUES.has(rawSort) ? rawSort : "newest"

  // URL params not owned by this component (filters live in BrowseFilters).
  const hasServerData = initialListings.length > 0 || meta !== undefined
  const total = meta?.total ?? initialListings.length
  const totalPages = meta?.totalPages ?? (initialListings.length > 0 ? 1 : 0)
  const currentPage = meta?.page ?? 1

  const listings = useMemo(() => initialListings, [initialListings])

  function changeSort(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === "newest") params.delete("sort")
    else params.set("sort", value)
    params.delete("page")
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams(searchParams.toString())
    if (nextPage > 1) params.set("page", String(nextPage))
    else params.delete("page")
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  // Server-side pagination: render prev/next and a compact page window.
  function pageWindow(current: number, last: number): number[] {
    if (last <= 5) return Array.from({ length: last }, (_, i) => i + 1)
    const start = Math.max(1, Math.min(current - 2, last - 4))
    const end = Math.min(last, start + 4)
    const pages: number[] = []
    for (let p = start; p <= end; p++) pages.push(p)
    return pages
  }

  return (
    <section className="w-full bg-warm-ivory">
      <div className="container-custom py-10 sm:py-14 lg:py-16">
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          <BrowseFilters />

          <main className="min-w-0 flex-1">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-charcoal">All Listings</h2>
                <p className="mt-1 text-sm text-charcoal/60">
                  Explore products listed by your community.
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <label className="flex items-center gap-2 text-xs text-charcoal/60">
                  Sort by:
                  <span className="relative">
                    <select
                      value={sort}
                      onChange={(e) => changeSort(e.target.value)}
                      className="h-8 appearance-none rounded-md border border-charcoal/10 bg-white pl-3 pr-8 text-xs font-medium text-charcoal outline-none focus-visible:ring-2 focus-visible:ring-burgundy/20"
                    >
                      {sortOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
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
                  {total === 0
                    ? "No listings found"
                    : totalPages > 1
                      ? `Page ${currentPage} of ${totalPages} · ${total} listings`
                      : `${total} ${total === 1 ? "listing" : "listings"}`}
                </p>
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-white px-6 py-16 text-center"
              >
                <AlertCircle className="mx-auto size-9 text-red-600" aria-hidden="true" />
                <p className="mt-3 text-base font-semibold text-charcoal">
                  We couldn&apos;t load these listings
                </p>
                <p className="mx-auto mt-1 max-w-md text-sm text-charcoal/60">{error}</p>
                <button
                  type="button"
                  onClick={() => router.refresh()}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-burgundy px-5 text-xs font-semibold text-white hover:bg-burgundy/90"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-charcoal/15 bg-white px-6 py-16 text-center">
                <p className="text-base font-semibold text-charcoal">
                  {hasServerData ? "No listings match these filters" : "No listings found"}
                </p>
                <p className="mt-1 text-sm text-charcoal/60">
                  Widen the price range or clear a filter to see more.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {listings.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
            )}

            {/* Server-side pagination */}
            {totalPages > 1 && (
              <nav
                className="mt-10 flex flex-wrap items-center justify-center gap-2"
                aria-label="Pagination"
              >
                <button
                  type="button"
                  onClick={() => changePage(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-charcoal/10 bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/40 hover:text-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </button>

                {pageWindow(currentPage, totalPages).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => changePage(p)}
                    aria-current={p === currentPage ? "page" : undefined}
                    className={
                      p === currentPage
                        ? "inline-flex size-9 items-center justify-center rounded-lg bg-burgundy text-xs font-bold text-white"
                        : "inline-flex size-9 items-center justify-center rounded-lg border border-charcoal/10 bg-white text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/40 hover:text-burgundy"
                    }
                  >
                    {p}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => changePage(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-charcoal/10 bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/40 hover:text-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </nav>
            )}
          </main>
        </div>
      </div>
    </section>
  )
}
