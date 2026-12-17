"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, Search, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/browse", label: "Browse" },
  { href: "/#categories", label: "Categories" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
] as const

export function Navbar() {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false)

  return (
    <header
      className="sticky top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-burgundy/10"
      role="banner"
    >
      <nav className="container-custom" aria-label="Main navigation">
        <div className="flex h-[60px] items-center justify-between gap-4">
          <Link href="/" className="flex shrink-0 items-center gap-[7px]" aria-label="Bechedaw home">
            <svg width="27" height="27" viewBox="0 0 27 27" aria-hidden="true">
              <rect className="fill-burgundy" width="27" height="27" rx="7" />
              <path
                fill="#fff4ef"
                d="M9 8.5h6c2 0 3.2 1.3 3.2 3 0 1.1-.4 1.9-1.2 2.5 1.1.6 1.6 1.6 1.6 2.8 0 1.9-1.5 3.2-3.4 3.2H9z"
              />
              <circle cx="19" cy="7.8" r="2.5" fill="#e8a18c" />
            </svg>
            <span className="text-[15px] font-bold leading-none tracking-tight text-burgundy">Bechedaw</span>
          </Link>

          {/* Desktop navigation */}
          <div className="hidden items-center gap-4 md:flex lg:gap-5">
            {navItems.map((item) => {
              const isHashLink = item.href.startsWith("/#") || item.href.startsWith("#")
              if (isHashLink) {
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "whitespace-nowrap text-[13px] font-medium text-charcoal transition-colors hover:text-burgundy"
                    )}
                  >
                    {item.label}
                  </a>
                )
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap text-[13px] font-medium text-charcoal transition-colors hover:text-burgundy",
                    pathname === item.href && "text-burgundy"
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>

          {/* Search and actions */}
          <div className="hidden items-center gap-3.5 md:flex">
            <form
              role="search"
              action="/browse"
              method="get"
              className="relative hidden w-36 lg:block xl:w-[213px]"
            >
              <label htmlFor="nav-search" className="sr-only">
                Search products
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-3 -translate-y-1/2 text-charcoal/60"
                aria-hidden="true"
              />
              <input
                id="nav-search"
                name="q"
                type="search"
                placeholder="Search products..."
                autoComplete="off"
                className="h-6 w-full rounded-full border border-burgundy/10 bg-warm-ivory pl-8 pr-3 text-[11px] text-charcoal outline-none transition-colors placeholder:text-charcoal/60 focus:border-burgundy/30 focus:bg-white focus:ring-2 focus:ring-burgundy/10"
              />
            </form>

            <Link
              href="/signin"
              className="whitespace-nowrap text-[13px] font-medium text-charcoal/70 transition-colors hover:text-burgundy"
            >
              Sign In
            </Link>
            <Link
              href="/sell"
              className="inline-flex h-[30px] w-[70px] items-center justify-center gap-1.5 bg-burgundy text-[13px] font-bold text-white transition-colors hover:bg-burgundy/90"
            >
              <Plus className="size-3.5" strokeWidth={3} aria-hidden="true" />
              Sell
            </Link>
          </div>

          {/* Mobile menu trigger */}
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md p-2 text-charcoal transition-colors hover:bg-charcoal/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy md:hidden"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {isMobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile navigation panel */}
        <div
          id="mobile-menu"
          className={cn(
            "md:hidden overflow-hidden transition-all duration-200 ease-out",
            isMobileMenuOpen ? "max-h-96 opacity-100 pb-5" : "invisible max-h-0 opacity-0"
          )}
          role="navigation"
          aria-label="Mobile navigation"
        >
          <div className="pt-3 space-y-1 border-t border-burgundy/10">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block px-2 py-2.5 rounded-md nav-link",
                  pathname === item.href && "nav-link-active bg-burgundy/5"
                )}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}

            <div className="pt-2">
              <form role="search" className="relative" action="/browse" method="get">
                <label htmlFor="mobile-search" className="sr-only">
                  Search listings
                </label>
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-charcoal/40 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="mobile-search"
                  name="q"
                  type="search"
                  placeholder="Search products, brands..."
                  className="input-search pl-10 pr-4 w-full"
                  autoComplete="off"
                />
              </form>
            </div>

            <div className="pt-3 space-y-2 border-t border-burgundy/10">
              <Link
                href="/signin"
                className="btn-secondary w-full justify-center"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Sign In
              </Link>
              <Link
                href="/sell"
                className="btn-primary w-full justify-center"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                <Plus className="size-4" aria-hidden="true" />
                Sell
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}