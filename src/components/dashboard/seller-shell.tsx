"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowLeft,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShoppingBag,
  X,
  type LucideIcon,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Logo } from "@/components/logo"
import { NotificationBell } from "@/components/notification-bell"
import { UserAvatar } from "@/components/user-avatar"
import type { SellerProfile } from "@/lib/api/seller"
import { DASHBOARD_HOME } from "@/lib/navigation"
import { cn } from "@/lib/utils"

export interface SellerNavItem {
  label: string
  href: string
  icon: LucideIcon
  /** False for sections whose pages are not built yet — rendered as a non-navigating item. */
  ready: boolean
}

export const SELLER_NAV_ITEMS: SellerNavItem[] = [
  { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard, ready: true },
  { label: "My Listings", href: "/dashboard/seller/listings", icon: Package, ready: true },
  { label: "Create Listing", href: "/listing/create", icon: PlusCircle, ready: true },
  { label: "Orders", href: "/dashboard/seller/orders", icon: ShoppingBag, ready: true },
  { label: "My Purchases", href: "/dashboard/seller/purchases", icon: Receipt, ready: true },
  { label: "Settings", href: "/dashboard/seller/settings", icon: Settings, ready: true },
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const navItemClass =
  "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-150 " +
  focusRing

function SidebarContent({
  profile,
  pathname,
  onNavigate,
  onClose,
}: {
  profile: SellerProfile
  pathname: string
  onNavigate?: () => void
  onClose?: () => void
}) {
  const router = useRouter()
  const { logout } = useAuth()
  const [loggingOut, setLoggingOut] = React.useState(false)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    const result = await logout()
    if (result?.ok === false) {
      setLoggingOut(false)
      return
    }
    router.replace("/")
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Logo />
            <p className="mt-4 inline-flex items-center rounded-full bg-warm-ivory px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-burgundy">
              Seller Hub
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <NotificationBell />
            {onClose && (
              <button
                type="button"
                autoFocus
                onClick={onClose}
                aria-label="Close dashboard navigation"
                className={cn(
                  "-mr-1 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-charcoal/55 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <Link
          href="/"
          onClick={onNavigate}
          className={cn(
            "mt-4 flex h-10 w-full items-center gap-2 rounded-xl border border-burgundy/10 bg-warm-ivory/60 px-3 text-sm font-medium text-charcoal/70 transition-colors duration-150 hover:border-burgundy/25 hover:bg-warm-ivory hover:text-burgundy",
            focusRing,
          )}
        >
          <ArrowLeft className="size-4 shrink-0 text-burgundy/70" aria-hidden="true" />
          Back to home
        </Link>
      </div>

      <nav aria-label="Seller dashboard" className="flex-1 overflow-y-auto px-3 pb-4">
        <ul className="space-y-1">
          {SELLER_NAV_ITEMS.map((item) => {
            const Icon = item.icon

            if (!item.ready) {
              return (
                <li key={item.label}>
                  <span
                    aria-disabled="true"
                    title={`${item.label} is not available yet`}
                    className={cn(navItemClass, "cursor-not-allowed text-charcoal/45")}
                  >
                    <Icon className="size-[18px] shrink-0 text-charcoal/30" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                    <span className="ml-auto rounded-full bg-warm-ivory px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-charcoal/40">
                      Soon
                    </span>
                  </span>
                </li>
              )
            }

            const active = pathname === item.href
            return (
              <li key={item.label}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    navItemClass,
                    active
                      ? "bg-burgundy text-white shadow-[0_10px_20px_-12px_rgba(112,45,60,0.9)]"
                      : "text-charcoal/70 hover:bg-warm-ivory hover:text-burgundy",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0",
                      active ? "text-peach" : "text-charcoal/40",
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-burgundy/10 p-4">
        <div className="flex items-center gap-3">
          <UserAvatar
            image={profile.avatar}
            name={profile.name}
            sizes="40px"
            className="size-10 bg-warm-ivory"
            fallbackClassName="bg-warm-ivory text-sm"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-charcoal">{profile.name}</p>
            <p className="truncate text-xs text-charcoal/55">{profile.location}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Log out"
            title="Log out"
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg text-charcoal/45 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy disabled:pointer-events-none disabled:opacity-50",
              focusRing,
            )}
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function SellerShell({
  profile,
  children,
}: {
  profile: SellerProfile
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const menuButtonRef = React.useRef<HTMLButtonElement>(null)

  const closeMobile = React.useCallback(() => {
    setMobileOpen(false)
    menuButtonRef.current?.focus()
  }, [])

  // Escape closes the drawer; lock background scroll while it is open.
  React.useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      closeMobile()
    }
    const desktop = window.matchMedia("(min-width: 1024px)")
    const onBreakpointChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileOpen(false)
    }

    document.addEventListener("keydown", onKeyDown)
    desktop.addEventListener("change", onBreakpointChange)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", onKeyDown)
      desktop.removeEventListener("change", onBreakpointChange)
    }
  }, [mobileOpen, closeMobile])

  return (
    <div className="flex min-h-svh flex-col bg-warm-ivory text-charcoal">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-burgundy/10 bg-white lg:block">
        <SidebarContent profile={profile} pathname={pathname} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-1.5 border-b border-burgundy/10 bg-white/95 px-4 backdrop-blur lg:hidden">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open dashboard navigation"
          aria-expanded={mobileOpen}
          aria-controls="seller-mobile-nav"
          className={cn(
            "-ml-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-charcoal/70 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
            focusRing,
          )}
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <Logo />
        <div className="ml-auto flex items-center gap-1">
          <Link
            href={DASHBOARD_HOME.seller}
            aria-label="My seller dashboard"
            className={cn("shrink-0 rounded-full", focusRing)}
          >
            <UserAvatar
              image={profile.avatar}
              name={profile.name}
              sizes="32px"
              className="size-8 border border-charcoal/10"
              fallbackClassName="bg-warm-ivory text-xs font-bold"
            />
          </Link>
          <NotificationBell />
          <Link
            href="/"
            aria-label="Back to home page"
            title="Back to home"
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg text-charcoal/60 transition-colors duration-150 hover:bg-warm-ivory hover:text-burgundy",
              focusRing,
            )}
          >
            <House className="size-[18px]" aria-hidden="true" />
          </Link>
        </div>
        <span className="inline-flex items-center rounded-full bg-warm-ivory px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-burgundy">
          Seller Hub
        </span>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close dashboard navigation"
            onClick={closeMobile}
            className="animate-fade-in absolute inset-0 cursor-default bg-charcoal/45"
          />
          <div
            id="seller-mobile-nav"
            role="dialog"
            aria-modal="true"
            aria-label="Seller dashboard navigation"
            className="animate-slide-in-left absolute inset-y-0 left-0 w-64 max-w-[84vw] border-r border-burgundy/10 bg-white shadow-[0_24px_60px_-12px_rgba(41,35,38,0.45)]"
          >
            <SidebarContent
              profile={profile}
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
              onClose={closeMobile}
            />
          </div>
        </div>
      )}

      <div className="flex-1 lg:pl-60">
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  )
}
