"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, Search, ShoppingBag } from "lucide-react"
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
  const [isScrolled, setIsScrolled] = React.useState(false)

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        isScrolled
          ? "bg-white/95 backdrop-blur-sm border-b border-burgundy/10 shadow-sm"
          : "bg-transparent"
      )}
      role="banner"
    >
      <nav
        className="container-custom"
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2 rounded-md"
            aria-label="Bechedaw Home"
          >
            <span className="text-xl font-bold text-burgundy tracking-tight">
              Bechedaw
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:gap-8">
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

            {/* Search Field - Desktop */}
            <div className="hidden md:block md:w-64">
              <form role="search" className="relative">
                <label htmlFor="nav-search" className="sr-only">
                  Search listings
                </label>
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-charcoal/40 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="nav-search"
                  type="search"
                  placeholder="Search..."
                  className="input-search pl-10 pr-4 w-full"
                  autoComplete="off"
                />
              </form>
            </div>

            {/* Auth Buttons - Desktop */}
            <div className="hidden md:flex md:items-center md:gap-3">
              <Link
                href="/signin"
                className="nav-link whitespace-nowrap px-3 py-2 hover:bg-charcoal/5 rounded-md transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/sell"
                className="btn-primary whitespace-nowrap"
              >
                <ShoppingBag className="size-4" aria-hidden="true" />
                Sell
              </Link>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-charcoal hover:bg-charcoal/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          >
            {isMobileMenuOpen ? (
              <X className="size-6" aria-hidden="true" />
            ) : (
              <Menu className="size-6" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Navigation Panel */}
        <div
          id="mobile-menu"
          className={cn(
            "md:hidden overflow-hidden transition-all duration-300 ease-in-out",
            isMobileMenuOpen
              ? "max-h-96 opacity-100 pb-6"
              : "max-h-0 opacity-0"
          )}
          role="navigation"
          aria-label="Mobile navigation"
        >
          <div className="pt-4 space-y-2 border-t border-burgundy/10">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block px-3 py-3 rounded-md nav-link",
                  pathname === item.href && "nav-link-active bg-burgundy/5"
                )}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}

            {/* Search Field - Mobile */}
            <div className="pt-2">
              <form role="search" className="relative">
                <label htmlFor="mobile-search" className="sr-only">
                  Search listings
                </label>
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-charcoal/40 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="mobile-search"
                  type="search"
                  placeholder="Search listings..."
                  className="input-search pl-10 pr-4 w-full"
                  autoComplete="off"
                />
              </form>
            </div>

            {/* Auth Buttons - Mobile */}
            <div className="pt-4 space-y-3 border-t border-burgundy/10">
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
                <ShoppingBag className="size-4" aria-hidden="true" />
                Sell
              </Link>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}