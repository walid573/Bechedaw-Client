import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { CategoryCard } from "@/components/category-card"
import type { Category } from "@/lib/types"

interface CategorySectionProps {
  categories: Category[]
}

export function CategorySection({ categories }: CategorySectionProps) {
  return (
    <section
      id="categories"
      className="w-full bg-warm-ivory"
      aria-labelledby="categories-heading"
    >
      <div className="container-custom py-12 sm:py-20 lg:py-16">
        {/* Header */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-burgundy">
              Explore
            </span>
            <h2
              id="categories-heading"
              className="mt-3 text-2xl font-bold tracking-tight text-charcoal sm:text-3xl"
            >
              Find something worth discovering.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal/55">
              From everyday essentials to hidden gems, explore products across
              our most-loved categories.
            </p>
          </div>
          <Link
            href="/categories"
            className="group inline-flex shrink-0 items-center gap-1.5 self-start text-xs font-medium text-burgundy hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 sm:self-auto"
          >
            View all categories
            <ArrowRight
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Category Grid */}
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>
      </div>
    </section>
  )
}