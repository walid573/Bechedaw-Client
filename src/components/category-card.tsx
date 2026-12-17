import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import type { Category } from "@/lib/types"

interface CategoryCardProps {
  category: Category
}

export function CategoryCard({ category }: CategoryCardProps) {
  return (
    <Link
      href={`/browse?category=${encodeURIComponent(category.slug)}`}
      className="group block overflow-hidden rounded-xl border border-charcoal/5 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
      aria-label={`Browse ${category.name} — ${category.listingCount} listings`}
    >
      <div className="relative aspect-4/3 overflow-hidden bg-warm-ivory">
        <Image
          src={category.image}
          alt={category.imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-charcoal transition-colors group-hover:text-burgundy">
            {category.name}
          </h3>
          <p className="mt-0.5 text-[11px] text-charcoal/45">
            {category.listingCount.toLocaleString()} listings
          </p>
        </div>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-charcoal/10 text-charcoal/50 transition-all duration-200 group-hover:border-burgundy group-hover:bg-burgundy group-hover:text-white">
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  )
}