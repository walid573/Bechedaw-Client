"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Search,
  ChevronDown,
  ArrowRight,
  Tag,
  MapPin,
  Recycle,
  Check,
} from "lucide-react"
import { cn } from "@/lib/utils"

const locations = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"] as const
type Location = (typeof locations)[number]

const trustPoints = [
  { icon: Tag, label: "Affordable pre-loved finds" },
  { icon: MapPin, label: "Buy and sell locally" },
  { icon: Recycle, label: "Give products a second life" },
] as const

export function Hero() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = React.useState("")
  const [location, setLocation] = React.useState<Location>("Dubai")
  const [isLocationOpen, setIsLocationOpen] = React.useState(false)
  const locationRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationRef.current && !locationRef.current.contains(event.target as Node)) {
        setIsLocationOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set("q", searchQuery.trim())
    params.set("location", location)
    router.push(`/browse?${params.toString()}`)
  }

  return (
    <section
      className="relative w-full bg-warm-ivory"
      aria-labelledby="hero-heading"
    >
      <div className="container-custom py-10 md:py-12 lg:py-14">
        <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-12 lg:gap-16 items-start">
          {/* Left Column */}
          <div className="max-w-xl animate-fade-in">
            {/* Eyebrow */}
            <span className="inline-flex items-center rounded-full border border-burgundy/15 bg-burgundy/5 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-burgundy">
              Buy <span className="mx-1.5 text-peach">&middot;</span> Sell
              <span className="mx-1.5 text-peach">&middot;</span> Reuse
            </span>

            {/* Headline */}
            <h1
              id="hero-heading"
              className="mt-6 text-4xl sm:text-5xl lg:text-[3.35rem] font-bold tracking-tight text-charcoal leading-[1.1] animate-slide-up"
              style={{ animationDelay: "50ms" }}
            >
              Good finds. Better prices.{" "}
              <span className="text-burgundy">New stories.</span>
            </h1>

            {/* Description */}
            <p
              className="mt-5 text-sm sm:text-base leading-relaxed text-charcoal/60 max-w-md animate-slide-up"
              style={{ animationDelay: "100ms" }}
            >
              Discover amazing pre-loved finds at prices you&apos;ll love.
              Give everyday items a second life.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Search listings"
              className="mt-8 animate-slide-up"
              style={{ animationDelay: "150ms" }}
            >
              <div className="flex flex-col sm:flex-row items-stretch gap-2 rounded-xl border border-charcoal/10 bg-white p-2 shadow-sm focus-within:border-burgundy/30 focus-within:ring-2 focus-within:ring-burgundy/10 transition-all duration-200">
                {/* Search input */}
                <div className="relative flex flex-1 items-center min-w-0 px-2">
                  <label htmlFor="hero-search" className="sr-only">
                    Search products and brands
                  </label>
                  <Search
                    className="size-4 shrink-0 text-charcoal/40 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products, brands..."
                    className="w-full bg-transparent px-3 py-2 text-sm text-charcoal placeholder:text-charcoal/40 outline-none"
                    autoComplete="off"
                  />
                </div>

                {/* Location selector */}
                <div className="relative shrink-0" ref={locationRef}>
                  <button
                    type="button"
                    onClick={() => setIsLocationOpen((open) => !open)}
                    className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-charcoal/70 hover:bg-charcoal/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
                    aria-haspopup="listbox"
                    aria-expanded={isLocationOpen}
                    aria-label={`Location: ${location}`}
                  >
                    <MapPin className="size-3.5 text-burgundy" aria-hidden="true" />
                    <span className="text-sm">{location}</span>
                    <ChevronDown
                      className={cn(
                        "size-3.5 text-charcoal/40 transition-transform duration-200",
                        isLocationOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>

                  {isLocationOpen && (
                    <ul
                      className="absolute z-20 right-0 top-full mt-2 w-40 overflow-hidden rounded-lg border border-burgundy/15 bg-white p-1 shadow-lg"
                      role="listbox"
                      aria-label="Select location"
                    >
                      {locations.map((item) => (
                        <li key={item}>
                          <button
                            type="button"
                            onClick={() => {
                              setLocation(item)
                              setIsLocationOpen(false)
                            }}
                            className={cn(
                              "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors",
                              location === item
                                ? "bg-burgundy/5 font-medium text-burgundy"
                                : "text-charcoal/70 hover:bg-warm-ivory hover:text-burgundy"
                            )}
                            role="option"
                            aria-selected={location === item}
                          >
                            {item}
                            {location === item && (
                              <Check className="size-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Search button */}
                <button
                  type="submit"
                  className="btn-primary shrink-0 rounded-lg px-5 py-2.5 text-sm"
                >
                  Search
                </button>
              </div>
            </form>

            {/* CTAs */}
            <div
              className="mt-6 flex flex-wrap items-center gap-3 animate-slide-up"
              style={{ animationDelay: "200ms" }}
            >
              <Link
                href="/browse"
                className="btn-primary group px-5 py-2.5 text-sm"
              >
                Explore Listings
                <ArrowRight
                  className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/sell"
                className="btn-secondary px-5 py-2.5 text-sm"
              >
                Start Selling
              </Link>
            </div>

            {/* Trust points */}
            <ul
              className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2.5 animate-slide-up"
              style={{ animationDelay: "250ms" }}
            >
              {trustPoints.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-1.5 text-xs text-charcoal/55"
                >
                  <span className="flex size-5 items-center justify-center rounded-full border border-burgundy/25">
                    <Icon className="size-3 text-burgundy" aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column - Lifestyle Image */}
          <div
            className="relative mx-auto w-full max-w-lg lg:max-w-none animate-fade-in"
            style={{ animationDelay: "150ms" }}
          >
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-burgundy/5 shadow-sm">
              <Image
                src="/hero-lifestyle.jpg"
                alt="Sunlit cozy living corner with an armchair, plants and warm natural textures"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}