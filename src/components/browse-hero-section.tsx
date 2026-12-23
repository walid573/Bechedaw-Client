"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Search } from "lucide-react"

const popularTags = ["iPhone", "Headphones", "Books", "Furniture", "Sneakers"]

export function BrowseHeroSection() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const q = searchParams.get("q") ?? ""

  // Preserve every active browse filter/sort in the current URL; only the
  // keyword (and page, via removal) changes on a new search.
  function hrefForQuery(nextQuery: string): string {
    const params = new URLSearchParams(searchParams.toString())
    if (nextQuery.trim()) params.set("q", nextQuery.trim())
    else params.delete("q")
    params.delete("page")
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get("q") ?? "")
    router.push(hrefForQuery(value), { scroll: false })
  }

  return (
    <section className="w-full border-b border-charcoal/10 bg-[#FEF4F0]" aria-labelledby="browse-heading">
      <div className="mx-auto max-w-7xl px-5 py-8">
        <nav className="flex items-center gap-2 text-sm text-charcoal/60" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-burgundy">Home</Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-charcoal" aria-current="page">Browse Listings</span>
        </nav>

        <span className="mt-3 inline-flex rounded-full border border-burgundy/15 bg-burgundy/5 px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-burgundy">
          Explore the marketplace
        </span>

        <h1 id="browse-heading" className="mt-4 text-3xl font-bold tracking-tight text-charcoal sm:text-[40px] sm:leading-tight">
          Find something you&apos;ll love.
        </h1>

        <p className="mt-3 max-w-2xl text-base leading-7 text-charcoal/60 sm:text-lg">
          Discover pre-loved products, hidden gems, and everyday essentials from your community.
        </p>

        {/* key resets the input when the URL query changes */}
        <form
          key={q}
          onSubmit={submitSearch}
          role="search"
          className="mt-7 flex max-w-3xl items-center gap-2 rounded-xl border border-charcoal/10 bg-white p-1 shadow-sm focus-within:border-burgundy/40"
        >
          <label className="flex min-w-0 flex-1 items-center gap-3 px-4">
            <Search className="size-4 shrink-0 text-charcoal/60" aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              autoComplete="off"
              aria-label="Search listings"
              placeholder="Search for phones, furniture, books, fashion..."
              className="h-11 w-full min-w-0 bg-transparent text-sm text-charcoal outline-none placeholder:text-charcoal/50"
            />
          </label>
          <button type="submit" className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-burgundy px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 sm:px-7">
            Search
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <span className="text-charcoal/60">Popular:</span>
          {popularTags.map((tag, index) => (
            <span key={tag} className="flex items-center gap-3">
              {index > 0 && <span className="text-charcoal/30" aria-hidden="true">·</span>}
              <Link href={hrefForQuery(tag)} className="font-medium text-burgundy hover:underline">
                {tag}
              </Link>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}