import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { fetchPublicCategories } from "@/lib/api/admin"

export const metadata: Metadata = {
  title: "Categories — Bechedaw",
  description:
    "Browse pre-loved listings by category. Explore electronics, fashion, home, books, vehicles, sports and more on Bechedaw.",
}

interface PublicCategory {
  id: string
  name: string
  slug: string
}

const CATEGORY_IMAGES: Record<string, { src: string; alt: string }> = {
  electronics: {
    src: "/category-electronics.jpg",
    alt: "Laptop, headphones and camera on a bright desk",
  },
  "fashion-clothing": {
    src: "/category-fashion.jpg",
    alt: "Neutral sneakers displayed on white plinths",
  },
  "home-living": {
    src: "/category-home.jpg",
    alt: "Sunlit living room with neutral furniture",
  },
  "books-education": {
    src: "/category-books.jpg",
    alt: "Book resting on a wooden table",
  },
  "vehicles-accessories": {
    src: "/category-vehicles.jpg",
    alt: "White bicycle leaning against a wall in sunlight",
  },
  "sports-outdoors": {
    src: "/category-sports.jpg",
    alt: "Rolled yoga mats neatly arranged on shelves",
  },
  "kids-baby": {
    src: "/category-kids-baby.svg",
    alt: "Teddy bear beside colorful alphabet blocks and a baby rattle",
  },
  "gaming-entertainment": {
    src: "/category-gaming-entertainment.svg",
    alt: "Game controller, cartridge and handheld console",
  },
  "mobile-phones-tablets": {
    src: "/category-mobile-phones-tablets.jpg",
    alt: "Smartphones and tablet on a desk",
  },
  "computers-accessories": {
    src: "/category-computers-accessories.jpg",
    alt: "Laptop and computer accessories on a desk",
  },
  "home-appliances": {
    src: "/category-home-appliances.jpg",
    alt: "Everyday kitchen and home appliances",
  },
  furniture: {
    src: "/category-furniture.jpg",
    alt: "Comfortable sofa in a bright living room",
  },
  "beauty-personal-care": {
    src: "/category-beauty-personal-care.jpg",
    alt: "Skincare and personal care essentials",
  },
  "toys-games": {
    src: "/category-toys-games.jpg",
    alt: "Colorful toys and games for children",
  },
  "musical-instruments": {
    src: "/category-musical-instruments.jpg",
    alt: "Acoustic guitar and musical instruments",
  },
  "pets-pet-supplies": {
    src: "/category-pets-pet-supplies.jpg",
    alt: "Pet supplies for cats and dogs",
  },
  "tools-hardware": {
    src: "/category-tools-hardware.jpg",
    alt: "Hand tools and hardware for home repairs",
  },
}

function categoryImage(slug: string) {
  return CATEGORY_IMAGES[slug] ?? {
    src: "/category-placeholder.svg",
    alt: `${slug.replace(/-/g, " ")} category`,
  }
}

export default async function CategoriesPage() {
  const categories = await fetchPublicCategories()

  return (
    <div className="w-full bg-warm-ivory">
      <section className="container-custom py-10 sm:py-14 lg:py-16">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-extrabold leading-[1.08] tracking-[-0.03em] text-charcoal sm:text-5xl">
            Browse by category
          </h1>
          <p className="mt-5 text-base leading-7 text-charcoal/70 sm:text-lg sm:leading-8">
            Explore pre-loved listings across our community categories. Pick a
            category to see what&apos;s available.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {categories.length > 0 ? (
            categories.map((category) => {
              const image = categoryImage(category.slug)
              return (
                <Link
                  key={category.id}
                  href={`/browse?category=${encodeURIComponent(category.slug)}`}
                  className="flex flex-col items-center rounded-2xl border border-charcoal/5 bg-white px-2 py-6 text-center shadow-sm transition-shadow duration-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
                >
                  <span className="rounded-full border border-burgundy/10 bg-warm-ivory p-1">
                    <span className="relative block size-20 overflow-hidden rounded-full">
                      <Image
                        src={image.src}
                        alt={image.alt}
                        fill
                        sizes="80px"
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </span>
                  </span>
                  <h3 className="mt-4 w-full truncate text-sm font-semibold text-charcoal group-hover:text-burgundy">
                    {category.name}
                  </h3>
                </Link>
              )
            })
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-charcoal/15 bg-white px-6 py-16 text-center">
              <p className="text-base font-semibold text-charcoal">
                No categories available right now
              </p>
              <p className="mt-1 text-sm text-charcoal/60">
                Check back later or browse all listings.
              </p>
              <Link
                href="/browse"
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90"
              >
                Browse all listings
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
