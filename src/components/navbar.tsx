"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, Search, Plus } from "lucide-react"
import { Logo } from "@/components/logo"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/browse", label: "Browse" },
  { href: "/categories", label: "Categories" },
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
        <div className="flex h-14 items-center gap-3">
          {/* Left side — equal width so the center stays truly centered */}
          <div className="flex flex-1 items-center">
            <Logo />
          </div>

          {/* Desktop Navigation — centered on the page */}
          <div className="hidden items-center gap-5 md:flex lg:gap-7">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "nav-link whitespace-nowrap",
                  pathname === item.href && "nav-link-active"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>

          {/* Right side — equal width, search + auth aligned right */}
          <div className="hidden flex-1 items-center justify-end gap-3 md:flex lg:gap-4">
            <form
              role="search"
              action="/browse"
              method="get"
              className="relative w-28 lg:w-36 xl:w-44"
            >
              <label htmlFor="nav-search" className="sr-only">
                Search products
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-burgundy/50"
                aria-hidden="true"
              />
              <input
                id="nav-search"
                name="q"
                type="search"
                placeholder="Search products..."
                autoComplete="off"
                className="h-9 w-full rounded-full border border-burgundy/10 bg-warm-ivory pl-9 pr-3 text-xs text-charcoal outline-none transition-colors placeholder:text-charcoal/40 focus:border-burgundy/30 focus:bg-white focus:ring-2 focus:ring-burgundy/10"
              />
            </form>

            <Link href="/signin" className="nav-link whitespace-nowrap">
              Sign In
            </Link>
            <Link
              href="/sell"
              className="btn-primary h-9 gap-1.5 px-4 text-xs shadow-sm"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Sell
            </Link>
          </div>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            className="ml-auto inline-flex items-center justify-center rounded-md p-2 text-charcoal transition-colors hover:bg-charcoal/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy md:hidden"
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

        {/* Mobile Navigation Panel */}
        <div
          id="mobile-menu"
          className={cn(
            "md:hidden overflow-hidden transition-all duration-200 ease-out",
            isMobileMenuOpen
              ? "max-h-96 opacity-100 pb-5"
              : "max-h-0 opacity-0"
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

            {/* Easy-access search on mobile */}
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