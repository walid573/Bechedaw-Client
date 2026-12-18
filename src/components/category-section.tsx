import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { CategoryCard } from "@/components/category-card"

import type { Category } from "@/lib/types"
import { getCategoryCounts } from "@/lib/get-category-counts"

interface CategorySectionProps {
  categories: Category[]
}

export async function CategorySection({ categories }: CategorySectionProps) {
  const counts = await getCategoryCounts()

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
            href="/browse"
            className="group inline-flex shrink-0 items-center gap-1.5 self-start text-sm font-medium text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy sm:self-auto"
          >
            View all categories
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Grid */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              count={counts ? (counts[category.slug] ?? 0) : undefined}
            />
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