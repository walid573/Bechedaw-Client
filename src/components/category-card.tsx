import Image from "next/image"
import Link from "next/link"
import type { Category } from "@/lib/types"

interface CategoryCardProps {
  category: Category
  count?: number
}

export function CategoryCard({ category, count }: CategoryCardProps) {
  return (
    <Link
      href={`/browse?category=${encodeURIComponent(category.slug)}`}
      className="group flex flex-col items-center rounded-2xl border border-charcoal/5 bg-white px-2 py-6 text-center shadow-sm transition-shadow duration-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
    >
      <span className="rounded-full border border-burgundy/10 bg-warm-ivory p-1">
        <span className="relative block size-20 overflow-hidden rounded-full">
          <Image
            src={category.image}
            alt=""
            fill
            sizes="80px"
            className="object-cover transition-transform duration-500 group-hover:scale-110"
          />
        </span>
      </span>
      <h3 className="mt-4 w-full truncate text-sm font-semibold text-charcoal group-hover:text-burgundy">
        {category.name}
      </h3>
      {count !== undefined && (
        <span className="mt-1.5 rounded-full bg-burgundy/5 px-3 py-0.5 text-[13px] text-charcoal/60">
          {count.toLocaleString()} {count === 1 ? "item" : "items"}
        </span>
      )}
    </Link>
  )
}