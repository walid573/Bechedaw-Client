"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Banknote,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tags,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { Logo } from "@/components/logo"
import { NotificationBell } from "@/components/notification-bell"
import { UserAvatar } from "@/components/user-avatar"
import { DASHBOARD_HOME } from "@/lib/navigation"
import { cn } from "@/lib/utils"

interface AdminNavItem {
  label: string
  href: string
  icon: LucideIcon
  ready: boolean
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Overview", href: "/dashboard/admin", icon: LayoutGrid, ready: true },
  { label: "Users", href: "/dashboard/admin/users", icon: Users, ready: true },
  {
    label: "Seller Applications",
    href: "/dashboard/admin/seller-applications",
    icon: ShieldCheck,
    ready: true,
  },
  { label: "Listings", href: "/dashboard/admin/listings", icon: Package, ready: true },
  { label: "Orders", href: "/dashboard/admin/orders", icon: ShoppingBag, ready: true },
  { label: "Payments", href: "/dashboard/admin/payments", icon: Banknote, ready: true },
  { label: "Categories", href: "/dashboard/admin/categories", icon: Tags, ready: true },
  { label: "Reviews", href: "/dashboard/admin/reviews", icon: Star, ready: true },
  { label: "Sellers", href: "/dashboard/admin/sellers", icon: Store, ready: true },
  { label: "Settings", href: "/dashboard/admin/settings", icon: Settings, ready: true },
]

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function AdminSidebarContent({
  pathname,
  onNavigate,
  onClose,
}: {
  pathname: string
  onNavigate?: () => void
  onClose?: () => void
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

  const displayName = user?.name ?? "Bechedaw Admin"
  const displayEmail = user?.email ?? "admin@bechedaw.com"

  return (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="px-5 pb-5 pt-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Logo showWordmark={false} />
              <div>
                <p className="text-[15px] font-bold leading-tight text-charcoal">
                  Bechedaw
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B8585]">
                  ADMIN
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
                  aria-label="Close admin navigation"
                  className={cn(
                    "-mr-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-charcoal/55 transition-colors hover:bg-warm-ivory hover:text-burgundy",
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
            aria-label="Back to homepage"
            className={cn(
              "mt-4 flex h-10 w-full items-center gap-2 rounded-xl border border-burgundy/10 bg-warm-ivory/60 px-3 text-sm font-semibold text-charcoal transition-colors duration-150 hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy",
              focusRing,
            )}
          >
            <ArrowLeft className="size-4 shrink-0 text-burgundy/70" aria-hidden="true" />
            Back to Homepage
          </Link>
        </div>

        <nav aria-label="Admin dashboard" className="px-3 pb-4">
          <ul className="space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              if (!item.ready) {
                return (
                  <li key={item.label}>
                    <span
                      aria-disabled="true"
                      title={`${item.label} view is coming in a later milestone`}
                      className="flex h-10 w-full cursor-not-allowed items-center gap-3 rounded-md px-3 text-[13px] font-medium text-charcoal/70"
                    >
                      <Icon className="size-4 shrink-0 text-[#8B8585]" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                  </li>
                )
              }

              const active = pathname === item.href
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 w-full items-center gap-3 rounded-md px-3 text-[13px] font-medium transition-colors",
                      focusRing,
                      active
                        ? "bg-burgundy text-white shadow-sm"
                        : "text-charcoal/75 hover:bg-warm-ivory hover:text-burgundy",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-white" : "text-[#8B8585]",
                      )}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>

      {/* Admin Footer */}
      <div className="border-t border-charcoal/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <UserAvatar
            image={user?.image}
            name={displayName}
            alt={displayName}
            sizes="36px"
            className="size-9 border border-charcoal/10"
            fallbackClassName="bg-warm-ivory text-xs font-bold"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-charcoal">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-[#8B8585]">{displayEmail}</p>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            title="Sign Out"
            aria-label="Sign Out"
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg text-[#8B8585] transition-colors hover:bg-warm-ivory hover:text-burgundy disabled:opacity-50",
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

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user } = useAuth()
  const displayName = user?.name ?? "Bechedaw Admin"
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  return (
    <div className="flex min-h-svh bg-warm-ivory text-charcoal">
      {/* Desktop Fixed 250px Sidebar */}
      <aside className="hidden w-[250px] shrink-0 border-r border-charcoal/10 bg-white lg:block">
        <div className="sticky top-0 h-svh overflow-y-auto">
          <AdminSidebarContent pathname={pathname} />
        </div>
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[250px] max-w-[85vw] border-r border-charcoal/10 bg-white shadow-xl">
            <AdminSidebarContent
              pathname={pathname}
              onNavigate={() => setDrawerOpen(false)}
              onClose={() => setDrawerOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-charcoal/10 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className={cn(
                "flex size-9 items-center justify-center rounded-lg border border-charcoal/10 text-charcoal hover:bg-warm-ivory",
                focusRing,
              )}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <span className="text-sm font-bold text-charcoal">
              Admin Panel
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={DASHBOARD_HOME.admin}
              aria-label="My admin dashboard"
              className={cn("shrink-0 rounded-full", focusRing)}
            >
              <UserAvatar
                image={user?.image}
                name={displayName}
                alt={displayName}
                sizes="32px"
                className="size-8 border border-charcoal/10"
                fallbackClassName="bg-warm-ivory text-xs font-bold"
              />
            </Link>
            <NotificationBell />
            <Link
              href="/"
              className="text-xs font-semibold text-burgundy hover:underline"
            >
              Marketplace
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
