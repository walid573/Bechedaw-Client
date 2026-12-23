import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { CategoryCard } from "@/components/category-card"

import { type CategoriesResult } from "@/lib/data/categories"
import { getCategoryCounts } from "@/lib/get-category-counts"

interface CategorySectionProps {
  /**
   * Started by the homepage so the categories request runs in parallel with
   * the listings request; this component awaits it inside the page's
   * Suspense boundary so the skeleton streams first.
   */
  categoriesPromise: Promise<CategoriesResult>
}

/** The homepage "Explore" section shows at most this many categories. */
const MAX_HOMEPAGE_CATEGORIES = 8

export async function CategorySection({ categoriesPromise }: CategorySectionProps) {
  const result = await categoriesPromise
  const { categories, error } = result
  // Cap the homepage grid at MAX_HOMEPAGE_CATEGORIES; the full set remains on
  // /categories. Fewer than the cap renders as-is — no placeholder cards.
  const visibleCategories = categories.slice(0, MAX_HOMEPAGE_CATEGORIES)
  const counts =
    error || visibleCategories.length === 0
      ? null
      : await getCategoryCounts(visibleCategories.map((category) => category.slug))

  return (
    <section
      id="categories"
      className="w-full scroll-mt-[60px] bg-[#FEF4F0]"
      aria-labelledby="categories-heading"
    >
      <div className="mx-auto max-w-7xl px-5 pt-10 sm:pt-14">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-burgundy">
              Explore
            </span>
            <h2
              id="categories-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-charcoal sm:text-[32px] sm:leading-10"
            >
              Find something worth discovering.
            </h2>
            <p className="mt-2 text-base leading-relaxed text-charcoal/60">
              From everyday essentials to hidden gems, explore products across
              our most-loved categories.
            </p>
          </div>
          <Link
            href="/categories"
            className="group inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-medium text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy sm:self-auto"
          >
            View all categories
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Content: error, genuine empty, or category cards */}
        {error ? (
          <div className="mt-8 rounded-2xl border border-dashed border-charcoal/15 bg-white px-6 py-14 text-center">
            <p className="text-base font-semibold text-charcoal">
              Categories couldn&apos;t be loaded
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-charcoal/60">{error}</p>
            <Link
              href="/browse"
              className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Browse all listings
            </Link>
          </div>
        ) : categories.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-charcoal/15 bg-white px-6 py-14 text-center">
            <p className="text-base font-semibold text-charcoal">
              No categories available right now
            </p>
            <p className="mt-1 text-sm text-charcoal/60">
              Check back later or browse all listings.
            </p>
            <Link
              href="/browse"
              className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Browse all listings
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
            {visibleCategories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                count={counts ? (counts[category.slug] ?? 0) : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom divider, slightly wider than the grid */}
      <div className="mx-auto max-w-[1312px] px-4 pb-6 pt-14">
        <hr className="border-charcoal/10" />
      </div>
    </section>
  )
}

/**
 * Lightweight skeleton shown by the homepage's Suspense boundary while the
 * categories request is in flight. Mirrors the section shell and card grid
 * so the layout does not shift when the real content streams in.
 */
export function CategorySectionSkeleton() {
  return (
    <section
      id="categories"
      className="w-full scroll-mt-[60px] bg-[#FEF4F0]"
      aria-labelledby="categories-heading"
      aria-busy="true"
    >
      <span className="sr-only">Loading categories…</span>
      <div className="mx-auto max-w-7xl px-5 pt-10 sm:pt-14" aria-hidden="true">
        {/* Header skeleton */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <div className="h-6 w-24 animate-pulse rounded-full bg-burgundy/10" />
            <div className="mt-3 h-9 w-72 max-w-full animate-pulse rounded-lg bg-charcoal/10 sm:h-10" />
            <div className="mt-2 h-5 w-96 max-w-full animate-pulse rounded-lg bg-charcoal/10" />
          </div>
          <div className="h-5 w-36 shrink-0 animate-pulse rounded-lg bg-burgundy/10" />
        </div>

        {/* Card skeleton grid */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col items-center rounded-2xl border border-charcoal/5 bg-white px-2 py-6 text-center shadow-sm"
            >
              <span className="rounded-full border border-burgundy/10 bg-warm-ivory p-1">
                <span className="block size-20 animate-pulse rounded-full bg-burgundy/10" />
              </span>
              <span className="mt-4 h-4 w-16 animate-pulse rounded bg-charcoal/10" />
              <span className="mt-1.5 h-6 w-14 animate-pulse rounded-full bg-burgundy/5" />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom divider, slightly wider than the grid */}
      <div className="mx-auto max-w-[1312px] px-4 pb-6 pt-14">
        <hr className="border-charcoal/10" />
      </div>
    </section>
  )
}
