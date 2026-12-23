"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  Star,
  Store,
  X,
  type LucideIcon,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Logo } from "@/components/logo"
import { NotificationBell } from "@/components/notification-bell"
import { UserAvatar } from "@/components/user-avatar"
import { DASHBOARD_HOME } from "@/lib/navigation"
import { cn } from "@/lib/utils"

interface BuyerNavItem {
  label: string
  href: string
  icon: LucideIcon
  matchPrefix?: string
}

const BUYER_NAV_ITEMS: BuyerNavItem[] = [
  { label: "Overview", href: "/dashboard/buyer", icon: LayoutGrid },
  {
    label: "My Orders",
    href: "/dashboard/buyer/orders",
    icon: ShoppingBag,
    matchPrefix: "/dashboard/buyer/orders",
  },
  { label: "Wishlist", href: "/dashboard/buyer/wishlist", icon: Heart },
  { label: "My Reviews", href: "/dashboard/buyer/reviews", icon: Star },
  {
    label: "Become a Seller",
    href: "/dashboard/buyer/become-seller",
    icon: Store,
  },
  { label: "Profile Settings", href: "/dashboard/buyer/settings", icon: Settings },
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function BuyerSidebarContent({
  pathname,
  onNavigate,
  onClose,
  cityLabel,
}: {
  pathname: string
  onNavigate?: () => void
  onClose?: () => void
  cityLabel?: string
}) {
  const router = useRouter()
  const { user, logout } = useAuth()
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

  const displayName = user?.name ?? "Buyer"

  return (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        {/* Brand + Hub badge */}
        <div className="px-5 pb-4 pt-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Logo showWordmark={false} />
              <div className="mt-2">
                <p className="text-base font-bold leading-tight text-charcoal">
                  Bechedaw
                </p>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-charcoal/55">
                  Buyer Hub
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <NotificationBell />
              {onClose && (
                <button
                  type="button"
                  autoFocus
                  onClick={onClose}
                  aria-label="Close buyer navigation"
                  className={cn(
                    "-mr-1 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-charcoal/55 transition-colors hover:bg-warm-ivory hover:text-burgundy",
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
              "mt-4 flex h-9 w-full items-center gap-2 rounded-lg border border-charcoal/10 bg-warm-ivory/60 px-3 text-xs font-semibold text-charcoal/70 transition-colors hover:border-burgundy/25 hover:bg-warm-ivory hover:text-burgundy",
              focusRing,
            )}
          >
            <ArrowLeft className="size-3.5 shrink-0 text-burgundy/75" aria-hidden="true" />
            Back to Marketplace
          </Link>
        </div>

        {/* Navigation links */}
        <nav aria-label="Buyer dashboard" className="px-3 pb-4">
          <ul className="space-y-1">
            {BUYER_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = item.matchPrefix
                ? pathname === item.href || pathname.startsWith(`${item.matchPrefix}/`)
                : pathname === item.href

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                      focusRing,
                      active
                        ? "bg-burgundy text-white shadow-sm"
                        : "text-charcoal/75 hover:bg-warm-ivory hover:text-burgundy",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-peach" : "text-charcoal/45",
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
      </div>

      {/* User footer matching Stitch Buyer Hub */}
      <div className="border-t border-charcoal/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <UserAvatar
            image={user?.image}
            name={displayName}
            alt={displayName}
            sizes="36px"
            className="size-9 border border-charcoal/10"
            fallbackClassName="bg-peach/25 text-xs font-bold"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-charcoal">
              {displayName}
            </p>
            <p className="truncate text-xs text-charcoal/55">
              {cityLabel ? `${cityLabel}, BD` : user?.email ?? "Buyer Account"}
            </p>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            title="Sign out"
            aria-label="Sign out"
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg text-charcoal/50 transition-colors hover:bg-warm-ivory hover:text-burgundy disabled:opacity-50",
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

export function BuyerShell({
  children,
  cityLabel,
}: {
  children: React.ReactNode
  cityLabel?: string
}) {
  const pathname = usePathname()
  const { user } = useAuth()
  const displayName = user?.name ?? "Buyer"
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  return (
    <div className="flex min-h-svh bg-warm-ivory text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[250px] shrink-0 border-r border-charcoal/10 bg-white lg:block">
        <div className="sticky top-0 h-svh overflow-y-auto">
          <BuyerSidebarContent pathname={pathname} cityLabel={cityLabel} />
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] border-r border-charcoal/10 bg-white shadow-xl">
            <BuyerSidebarContent
              pathname={pathname}
              cityLabel={cityLabel}
              onNavigate={() => setDrawerOpen(false)}
              onClose={() => setDrawerOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="flex h-14 items-center justify-between border-b border-charcoal/10 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open buyer navigation"
              className={cn(
                "flex size-9 items-center justify-center rounded-lg border border-charcoal/10 text-charcoal hover:bg-warm-ivory",
                focusRing,
              )}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-bold text-charcoal">Buyer Hub</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={DASHBOARD_HOME.user}
              aria-label="My buyer dashboard"
              className={cn("shrink-0 rounded-full", focusRing)}
            >
              <UserAvatar
                image={user?.image}
                name={displayName}
                alt={displayName}
                sizes="32px"
                className="size-8 border border-charcoal/10"
                fallbackClassName="bg-peach/25 text-xs font-bold"
              />
            </Link>
            <NotificationBell />
            <Link
              href="/browse"
              className="text-xs font-semibold text-burgundy hover:underline"
            >
              Explore Listings
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
