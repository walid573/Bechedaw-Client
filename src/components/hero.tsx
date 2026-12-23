"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, ChevronDown, MapPin, Navigation, Recycle, Search, Tag } from "lucide-react"
import { buildHeroBrowseUrl } from "@/lib/browse-search"
import { CITIES } from "@/lib/locations"

const highlights = [
  { icon: Tag, text: "Affordable pre-loved finds" },
  { icon: Navigation, text: "Buy and sell locally" },
  { icon: Recycle, text: "Give products a second life" },
]

export function HeroSection() {
  const router = useRouter()

  // Current URL params (e.g. sort/filters) are preserved; q/location come from
  // the form. All Locations (empty location) removes any location filter.
  // Read at submit time to avoid useSearchParams on this page.
  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const query = String(data.get("q") ?? "")
    const location = String(data.get("location") ?? "")
    const href = buildHeroBrowseUrl(window.location.search, query, location)
    router.push(href, { scroll: false })
  }

  return (
    <section className="w-full bg-[#FEF4F0]" aria-labelledby="hero-heading">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 lg:grid-cols-2 lg:gap-12 lg:py-16">
        <div className="min-w-0">
          <span className="inline-flex rounded-full border border-burgundy/15 bg-burgundy/5 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-burgundy">
            Buy · Sell · Reuse
          </span>

          <h1
            id="hero-heading"
            className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-charcoal sm:text-5xl lg:text-[52px]"
          >
            Good finds. Better prices. <span className="text-burgundy">New stories.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-charcoal/60 sm:text-lg">
            Discover amazing pre-loved finds at prices you&apos;ll love. Give everyday items a second life.
          </p>

          {/* Sends ?q= and ?location= to /browse, preserving any active filters */}
          <form
            onSubmit={submitSearch}
            role="search"
            className="mt-6 flex max-w-xl flex-col gap-2 rounded-xl border border-charcoal/10 bg-white p-1.5 shadow-sm sm:flex-row sm:items-center"
          >
            <label className="flex h-11 flex-1 items-center gap-3 px-4">
              <Search className="size-4 shrink-0 text-charcoal/50" aria-hidden="true" />
              <input
                type="search"
                name="q"
                aria-label="Search products"
                placeholder="Search products, brands..."
                className="w-full min-w-0 bg-transparent text-sm text-charcoal outline-none"
              />
            </label>
            <label className="relative flex h-11 items-center border-charcoal/10 px-4 sm:w-40 sm:border-l">
              <MapPin className="size-4 shrink-0 text-burgundy" aria-hidden="true" />
              <select
                name="location"
                aria-label="Location"
                defaultValue=""
                className="w-full appearance-none bg-transparent pl-2 pr-5 text-sm text-charcoal outline-none"
              >
                <option value="">All Locations</option>
                {CITIES.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 size-4 text-charcoal/50" aria-hidden="true" />
            </label>
            <button
              type="submit"
              className="h-11 rounded-lg bg-burgundy px-7 text-sm font-semibold text-white hover:opacity-90"
            >
              Search
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/apply-seller"
              className="inline-flex h-12 items-center justify-center rounded-full border border-burgundy bg-burgundy px-6 text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Start Selling
            </Link>
            <Link
              href="/browse"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-burgundy bg-white px-6 text-sm font-semibold text-burgundy transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
            >
              Explore Listings <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-6 flex max-w-md flex-wrap gap-x-6 gap-y-3">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2 text-[13px] font-medium text-charcoal/60">
                <span className="flex size-6 items-center justify-center rounded-full bg-burgundy/5">
                  <Icon className="size-3.5 text-burgundy" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative aspect-[9/8] w-full overflow-hidden rounded-2xl border border-charcoal/10">
          <Image
            src="/hero-lifestyle.jpg"
            alt="Pre-loved chair and side table in a sunlit room"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 620px"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  )
}