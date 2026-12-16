"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Search, ChevronDown, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

const categories = [
  "All Categories",
  "Fashion",
  "Electronics",
  "Home & Garden",
  "Books & Media",
  "Sports & Outdoors",
  "Beauty & Wellness",
  "Toys & Games",
  "Automotive",
  "Collectibles",
] as const

type Category = (typeof categories)[number]

export function Hero() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedCategory, setSelectedCategory] = React.useState<Category>(categories[0])
  const [isCategoryOpen, setIsCategoryOpen] = React.useState(false)
  const categoryRef = React.useRef<HTMLDivElement>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  // Close category dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
        setIsCategoryOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      const params = new URLSearchParams()
      params.set("q", searchQuery.trim())
      if (selectedCategory !== "All Categories") {
        params.set("category", selectedCategory)
      }
      router.push(`/browse?${params.toString()}`)
    }
  }

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category)
    setIsCategoryOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearchSubmit(e as unknown as React.FormEvent)
    }
    if (e.key === "Escape") {
      setIsCategoryOpen(false)
    }
  }

  return (
    <section
      className="relative min-h-[calc(100vh-4rem)] flex items-center pt-16 pb-20 lg:pb-32 overflow-hidden"
      aria-labelledby="hero-heading"
    >
      {/* Background accent */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-warm-ivory/50 to-transparent pointer-events-none"
        aria-hidden="true"
      />
      
      <div className="container-custom relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Column - Content */}
          <div className="max-w-2xl animate-fade-in">
            <h1
              id="hero-heading"
              className="hero-headline animate-slide-up"
            >
              Good finds. Better prices. New stories.
            </h1>
            
            <p className="hero-subtext mt-6 animate-slide-up" style={{ animationDelay: "100ms" }}>
              Discover pre-loved products, find something you love, and give great things a second life.
            </p>

            {/* Search Form */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-10 animate-slide-up"
              style={{ animationDelay: "200ms" }}
              role="search"
              aria-label="Search listings"
            >
              <div className="relative flex flex-col sm:flex-row gap-3">
                {/* Category Selector */}
                <div className="relative" ref={categoryRef}>
                  <button
                    type="button"
                    onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                    className="input-search flex items-center justify-between gap-3 min-w-[180px] sm:w-48 shrink-0 bg-white"
                    aria-haspopup="listbox"
                    aria-expanded={isCategoryOpen}
                    aria-label={`Category: ${selectedCategory}`}
                  >
                    <span className="text-sm text-charcoal/70 truncate">{selectedCategory}</span>
                    <ChevronDown
                      className={cn(
                        "size-4 text-charcoal/40 shrink-0 transition-transform duration-200",
                        isCategoryOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  
                  {isCategoryOpen && (
                    <ul
                      className="absolute z-20 top-full left-0 right-0 mt-1 bg-white border border-burgundy/20 rounded-md shadow-lg overflow-hidden"
                      role="listbox"
                      aria-label="Select category"
                    >
                      {categories.map((category) => (
                        <li key={category}>
                          <button
                            type="button"
                            onClick={() => handleCategorySelect(category)}
                            className={cn(
                              "w-full px-4 py-3 text-left text-sm transition-colors duration-150",
                              selectedCategory === category
                                ? "bg-burgundy/5 text-burgundy font-medium"
                                : "text-charcoal/70 hover:bg-warm-ivory hover:text-burgundy"
                            )}
                            role="option"
                            aria-selected={selectedCategory === category}
                          >
                            {category}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Search Input */}
                <div className="relative flex-1 min-w-0">
                  <label htmlFor="hero-search" className="sr-only">
                    Search for items
                  </label>
                  <Search
                    className="absolute left-4 top-1/2 -translate-y-1/2 size-5 text-charcoal/40 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    id="hero-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="What are you looking for?"
                    className="input-search pl-12 pr-4 text-base"
                    autoComplete="off"
                    autoFocus
                  />
                </div>

                {/* Search Button */}
                <button
                  type="submit"
                  className="btn-primary shrink-0 min-w-[140px] sm:w-auto"
                  aria-label="Search"
                >
                  <Search className="size-4" aria-hidden="true" />
                  Search
                </button>
              </div>
            </form>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row gap-4 animate-slide-up" style={{ animationDelay: "300ms" }}>
              <Link
                href="/browse"
                className="btn-primary w-full sm:w-auto justify-center group"
              >
                Explore Listings
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link
                href="/sell"
                className="btn-secondary w-full sm:w-auto justify-center"
              >
                Start Selling
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="mt-12 flex flex-wrap items-center gap-6 text-sm text-charcoal/50 animate-slide-up" style={{ animationDelay: "400ms" }}>
              <span className="flex items-center gap-1.5">
                <svg className="size-4 text-peach" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Verified sellers
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="size-4 text-peach" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Secure payments
              </span>
              <span className="flex items-center gap-1.5">
                <svg className="size-4 text-peach" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Easy returns
              </span>
            </div>
          </div>

          {/* Right Column - Hero Image */}
          <div className="relative animate-fade-in" style={{ animationDelay: "200ms" }}>
            <div className="relative aspect-[4/5] lg:aspect-[3/4] rounded-2xl overflow-hidden bg-charcoal/5">
              {/* Hero Image - Using a placeholder with gradient for now */}
              <div
                className="absolute inset-0 bg-gradient-to-br from-burgundy/20 via-peach/20 to-warm-ivory"
                aria-hidden="true"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center p-8">
                  <svg
                    className="mx-auto mb-4 size-16 text-burgundy/30"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <p className="text-charcoal/40 text-sm font-medium">Lifestyle imagery placeholder</p>
                  <p className="text-charcoal/30 text-xs mt-1">Replace with editorial product photography</p>
                </div>
              </div>
              
              {/* Subtle decorative accent */}
              <div
                className="absolute -bottom-6 -right-6 w-32 h-32 bg-peach/20 rounded-full blur-3xl"
                aria-hidden="true"
              />
              <div
                className="absolute -top-4 -left-4 w-24 h-24 bg-burgundy/10 rounded-full blur-3xl"
                aria-hidden="true"
              />
            </div>
            
            {/* Floating stat card */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 lg:bottom-12 lg:left-auto lg:translate-x-0 lg:right-8 animate-slide-up" style={{ animationDelay: "400ms" }}>
              <div className="bg-white/95 backdrop-blur-sm border border-burgundy/10 rounded-xl p-5 shadow-xl min-w-[200px]">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-warm-ivory rounded-lg">
                    <svg className="size-6 text-burgundy" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-charcoal">10,000+</p>
                    <p className="text-xs text-charcoal/50">Active listings</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}