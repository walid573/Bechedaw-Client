"use client"

import { useMemo } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { ListingCard } from "@/components/listing-card"

import type { Listing } from "@/lib/types"
import { BrowseFilters } from "./browse-filters"

const mockListings: Listing[] = [
  {
    id: "lst-iphone-13",
    title: "iPhone 13 (128GB, Midnight)",
    category: "Electronics",
    price: 54500,
    currency: "BDT",
    condition: "Like New",
    location: "Dhaka",
    image: "/listing-phone.jpg",
    imageAlt: "Midnight iPhone on a light surface",
  },
  {
    id: "lst-sony-xm4",
    title: "Sony WH-1000XM4 Wireless",
    category: "Electronics",
    price: 18900,
    currency: "BDT",
    condition: "Like New",
    location: "Dhaka",
    image: "/listing-headphones.jpg",
    imageAlt: "Wireless over-ear headphones on a warm surface",
  },
  {
    id: "lst-nb-550",
    title: "New Balance 550 Cream",
    category: "Fashion",
    price: 6800,
    currency: "BDT",
    condition: "Good",
    location: "Chattogram",
    image: "/listing-sneakers.jpg",
    imageAlt: "Cream and orange sneaker on a light background",
  },
  {
    id: "lst-oak-desk",
    title: "Minimalist Oak Study Desk",
    category: "Home & Living",
    price: 11500,
    currency: "BDT",
    condition: "Good",
    location: "Dhaka",
    image: "/listing-desk.jpg",
    imageAlt: "Minimalist desk with a laptop in a bright room",
  },
  {
    id: "lst-fujifilm-xt200",
    title: "Fujifilm X-T200 Mirrorless",
    category: "Electronics",
    price: 42000,
    currency: "BDT",
    condition: "Like New",
    location: "Sylhet",
    image: "/listing-camera.jpg",
    imageAlt: "Fujifilm mirrorless camera on a white background",
  },
  {
    id: "lst-seiko-5",
    title: "Seiko 5 Classic Automatic",
    category: "Fashion",
    price: 12400,
    currency: "BDT",
    condition: "Good",
    location: "Dhaka",
    image: "/listing-watch.jpg",
    imageAlt: "Classic automatic watch on a wooden surface",
  },
  {
    id: "lst-textbooks",
    title: "Design & Systems Textbooks",
    category: "Books",
    price: 1450,
    currency: "BDT",
    condition: "Used",
    location: "Dhaka",
    image: "/listing-books.jpg",
    imageAlt: "Book resting on a wooden table",
  },
  {
    id: "lst-ceramic-lamp",
    title: "Matte Ceramic Desk Lamp",
    category: "Home & Living",
    price: 2600,
    currency: "BDT",
    condition: "Like New",
    location: "Chattogram",
    image: "/listing-lamp.jpg",
    imageAlt: "Matte grey desk lamp against a light wall",
  },
  {
    id: "lst-watch",
    title: "Classic Stainless Steel Watch",
    category: "Fashion",
    price: 3000,
    currency: "BDT",
    condition: "Like New",
    location: "Sylhet",
    image: "/listing-watch.jpg",
    imageAlt: "Stainless steel watch on a wooden tray",
  },
]

// Maps the filter's URL slugs to the category names used in listing data.
const categoryNames: Record<string, string[]> = {
  electronics: ["Electronics"],
  fashion: ["Fashion", "Fashion & Clothing"],
  home: ["Home & Living"],
  books: ["Books", "Books & Education"],
  vehicles: ["Vehicles & Accessories"],
  sports: ["Sports & Outdoors"],
}

const sortOptions = [
  { label: "Recently Added", value: "recently-added" },
  { label: "Price: Low to High", value: "price-asc" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Name: A to Z", value: "name-asc" },
  { label: "Name: Z to A", value: "name-desc" },
]

const toSlug = (value: string) => value.toLowerCase().trim().replace(/\s+/g, "-")

export function ListingsPage({ initialListings }: { initialListings?: Listing[] }) {
  const sourceListings = initialListings && initialListings.length > 0 ? initialListings : mockListings
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const sort = searchParams.get("sort") ?? "recently-added"

  const listings = useMemo(() => {
    const q = (searchParams.get("q") ?? "").trim().toLowerCase()
    const categories = searchParams.getAll("category")
    const conditions = searchParams.getAll("condition")
    const location = searchParams.get("location") ?? ""
    const seller = searchParams.get("seller") ?? ""
    const minRaw = searchParams.get("min")
    const maxRaw = searchParams.get("max")
    const min = minRaw ? Number(minRaw) : null
    const max = maxRaw ? Number(maxRaw) : null

    const result = sourceListings.filter((l) => {
      if (q && !`${l.title} ${l.category}`.toLowerCase().includes(q)) return false

      if (categories.length) {
        const allowed = categories.flatMap((c) => categoryNames[c] ?? [])
        if (!allowed.includes(l.category)) return false
      }

      if (conditions.length && !conditions.includes(toSlug(l.condition))) return false
      if (location && l.location !== location) return false
      if (min !== null && !Number.isNaN(min) && l.price < min) return false
      if (max !== null && !Number.isNaN(max) && l.price > max) return false

      // Requires an optional `sellerType` on Listing (see note below).
      if (seller && (l as { sellerType?: string }).sellerType !== seller) return false

      return true
    })

    switch (sort) {
      case "price-asc":
        return [...result].sort((a, b) => a.price - b.price)
      case "price-desc":
        return [...result].sort((a, b) => b.price - a.price)
      case "name-asc":
        return [...result].sort((a, b) => a.title.localeCompare(b.title))
      case "name-desc":
        return [...result].sort((a, b) => b.title.localeCompare(a.title))
      default:
        return result // original order = recently added
    }
  }, [searchParams, sort, sourceListings])

  function changeSort(value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value === "recently-added") params.delete("sort")
    else params.set("sort", value)
    params.delete("page")
    const qs = params.toString()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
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
                  {listings.length === 0
                    ? "No listings found"
                    : `Showing ${listings.length} of ${listings.length} listings`}
                </p>
              </div>
            </div>

            {listings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-charcoal/15 bg-white px-6 py-16 text-center">
                <p className="text-base font-semibold text-charcoal">
                  No listings match these filters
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
          </main>
        </div>
      </div>
    </section>
  )
}