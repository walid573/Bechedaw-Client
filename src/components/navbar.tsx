"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LogOut, Menu, Search, X } from "lucide-react"
import { AccountMenu, accountIcons } from "@/components/nav-account-menu"
import { NotificationBell } from "@/components/notification-bell"
import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { getAccountLinks, navLinks, roleLabel } from "@/lib/navigation"
import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

function isActiveLink(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  if (href.includes("#")) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, hydrated, logout } = useAuth()

  // Searching from an already-filtered Browse page preserves the active
  // category/price/condition/location/sort params; only q changes and the
  // page resets. (The navbar is also rendered off-Browse, where there is
  // nothing extra to preserve.) Params are read from the live URL at submit
  // time so the navbar itself needs no useSearchParams/Suspense boundary.
  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim()
    const params = new URLSearchParams(window.location.search)
    if (value) params.set("q", value)
    else params.delete("q")
    params.delete("page")
    const qs = params.toString()
    router.push(qs ? `/browse?${qs}` : "/browse", { scroll: false })
  }
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const mobileTriggerRef = React.useRef<HTMLButtonElement>(null)

  // Escape closes the mobile panel and returns focus to its trigger.
  React.useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setMobileOpen(false)
      mobileTriggerRef.current?.focus()
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [mobileOpen])

  // Lock background scrolling while the mobile panel is open, and close it on desktop widths.
  React.useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const desktop = window.matchMedia("(min-width: 1024px)")
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileOpen(false)
    }
    desktop.addEventListener("change", onChange)
    return () => {
      document.body.style.overflow = previousOverflow
      desktop.removeEventListener("change", onChange)
    }
  }, [mobileOpen])

  function closeMobile() {
    setMobileOpen(false)
  }

  async function handleMobileLogout() {
    setMobileOpen(false)
    const result = await logout()
    if (result?.ok !== false) router.replace("/")
  }

  return (
    <>
      <header className="sticky top-0 z-50 bg-white">
        <nav className="container-custom relative" aria-label="Main navigation">
          <div className="flex h-[60px] items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-5 xl:gap-7">
              <Link
                href="/"
                aria-label="Bechedaw.com home"
                className={cn("flex shrink-0 items-center gap-[7px] rounded-lg", focusRing)}
              >
                <svg width="28" height="28" viewBox="0 0 27 27" aria-hidden="true">
                  <rect className="fill-burgundy" width="27" height="27" rx="7" />
                  <path
                    fill="#fff4ef"
                    d="M9 8.5h6c2 0 3.2 1.3 3.2 3 0 1.1-.4 1.9-1.2 2.5 1.1.6 1.6 1.6 1.6 2.8 0 1.9-1.5 3.2-3.4 3.2H9z"
                  />
                  <circle cx="19" cy="7.8" r="2.5" fill="#e8a18c" />
                </svg>
                <span className="text-[15px] font-bold leading-none tracking-tight text-burgundy">
                  Bechedaw.com
                </span>
              </Link>

              <ul className="hidden items-center gap-4 lg:flex xl:gap-6">
                {navLinks.map((item) => {
                  const active = isActiveLink(pathname, item.href)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={item.href.includes("#") ? false : undefined}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "inline-flex h-11 items-center rounded-lg px-1 text-sm transition-[color,scale,transform] duration-100 ease-out active:scale-[0.97]",
                          focusRing,
                          active
                            ? "font-semibold text-burgundy"
                            : "font-medium text-charcoal/75 hover:text-burgundy"
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="hidden items-center gap-2 lg:flex xl:gap-3">
              <form role="search" onSubmit={submitSearch} className="relative w-40 xl:w-56">
                <label htmlFor="nav-search" className="sr-only">
                  Search products
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-charcoal/50"
                  aria-hidden="true"
                />
                <input
                  id="nav-search"
                  name="q"
                  type="search"
                  placeholder="Search products..."
                  autoComplete="off"
                  className="h-10 w-full rounded-full border border-charcoal/15 bg-warm-ivory/60 pl-9 pr-3 text-sm text-charcoal outline-none transition-[border-color,background-color,box-shadow] duration-150 placeholder:text-charcoal/50 hover:border-charcoal/30 focus:border-burgundy focus:bg-white focus:ring-2 focus:ring-burgundy/15"
                />
              </form>

              {!hydrated ? (
                <div className="h-11 w-[142px]" aria-hidden="true" />
              ) : user ? (
                <div className="flex items-center gap-2">
                  <AccountMenu user={user} />
                  <NotificationBell />
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/signin"
                    className={cn(
                      "inline-flex h-11 items-center justify-center rounded-full px-4 text-sm font-semibold text-charcoal transition-[background-color,color,scale,transform] duration-100 ease-out hover:bg-warm-ivory hover:text-burgundy active:scale-[0.97]",
                      focusRing
                    )}
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className={cn(
                      "inline-flex h-11 items-center justify-center rounded-full bg-burgundy px-5 text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.97]",
                      focusRing
                    )}
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>

            <button
              ref={mobileTriggerRef}
              type="button"
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              onClick={() => setMobileOpen((open) => !open)}
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-full text-charcoal transition-[background-color,scale,transform] duration-100 ease-out hover:bg-warm-ivory active:scale-95 lg:hidden",
                focusRing
              )}
            >
              {mobileOpen ? (
                <X className="size-5" aria-hidden="true" />
              ) : (
                <Menu className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Mobile navigation panel */}
          <div
            id="mobile-menu"
            aria-hidden={!mobileOpen}
            className={cn(
              "absolute inset-x-0 top-full origin-top max-h-[calc(100dvh-60px)] overflow-y-auto bg-white px-5 pb-6 pt-1 shadow-[0_24px_48px_-20px_rgba(41,35,38,0.3)] transition-[opacity,translate,scale,visibility] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:scale-100 lg:hidden",
              mobileOpen
                ? "visible translate-y-0 opacity-100"
                : "pointer-events-none invisible -translate-y-2 opacity-0"
            )}
          >
            <div className="space-y-4 pt-2">
              <ul className="space-y-0.5">
                {navLinks.map((item) => {
                  const active = isActiveLink(pathname, item.href)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={item.href.includes("#") ? false : undefined}
                        onClick={closeMobile}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex h-12 items-center rounded-xl px-3 text-base transition-[background-color,color,scale,transform] duration-100 ease-out active:scale-[0.99]",
                          focusRing,
                          active
                            ? "bg-warm-ivory font-semibold text-burgundy"
                            : "font-medium text-charcoal hover:bg-warm-ivory/70 hover:text-burgundy"
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>

              <form
                role="search"
                onSubmit={(event) => {
                  submitSearch(event)
                  closeMobile()
                }}
                className="flex items-center gap-2"
              >
                <label htmlFor="mobile-search" className="sr-only">
                  Search products
                </label>
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-charcoal/50"
                    aria-hidden="true"
                  />
                  <input
                    id="mobile-search"
                    name="q"
                    type="search"
                    placeholder="Search products..."
                    autoComplete="off"
                    className="h-12 w-full rounded-xl border border-charcoal/15 bg-warm-ivory/60 pl-10 pr-3 text-base text-charcoal outline-none transition-colors duration-150 placeholder:text-charcoal/50 focus:border-burgundy focus:bg-white focus:ring-2 focus:ring-burgundy/15"
                  />
                </div>
                <button
                  type="submit"
                  className={cn(
                    "h-12 shrink-0 rounded-xl bg-burgundy px-4 text-sm font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.97]",
                    focusRing
                  )}
                >
                  Search
                </button>
              </form>

              {!hydrated ? (
                <div className="h-12 rounded-xl bg-warm-ivory/60" aria-hidden="true" />
              ) : user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-2xl bg-warm-ivory/70 p-3">
                    <UserAvatar
                      image={user.image}
                      name={user.name}
                      sizes="44px"
                      className="size-11"
                      fallbackClassName="bg-peach/25 text-sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-charcoal">{user.name}</p>
                      <p className="truncate text-[13px] text-charcoal/60">{user.email}</p>
                      <p className="mt-0.5 text-[13px] font-medium text-burgundy">
                        {roleLabel(user.role)}
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-0.5 rounded-2xl bg-warm-ivory/50 p-1.5">
                    {getAccountLinks(user.role).map((item) => {
                      const Icon = accountIcons[item.icon]
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            prefetch={false}
                            onClick={closeMobile}
                            className={cn(
                              "flex h-12 items-center gap-3 rounded-xl px-3 text-base font-medium text-charcoal transition-[background-color,color,scale,transform] duration-100 ease-out hover:bg-white hover:text-burgundy active:scale-[0.99]",
                              focusRing
                            )}
                          >
                            <Icon className="size-[18px] text-charcoal/55" aria-hidden="true" />
                            {item.label}
                          </Link>
                        </li>
                      )
                    })}
                    <li>
                      <button
                        type="button"
                        onClick={handleMobileLogout}
                        className={cn(
                          "flex h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-base font-semibold text-burgundy transition-[background-color,scale,transform] duration-100 ease-out hover:bg-white active:scale-[0.99]",
                          focusRing
                        )}
                      >
                        <LogOut className="size-[18px]" aria-hidden="true" />
                        Logout
                      </button>
                    </li>
                  </ul>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/signin"
                    onClick={closeMobile}
                    className={cn(
                      "inline-flex h-12 items-center justify-center rounded-xl border border-burgundy/25 bg-white text-base font-semibold text-burgundy transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/5 active:scale-[0.98]",
                      focusRing
                    )}
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    onClick={closeMobile}
                    className={cn(
                      "inline-flex h-12 items-center justify-center rounded-xl bg-burgundy text-base font-semibold text-white transition-[background-color,scale,transform] duration-100 ease-out hover:bg-burgundy/90 active:scale-[0.98]",
                      focusRing
                    )}
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile scrim */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={closeMobile}
        className={cn(
          "fixed inset-x-0 bottom-0 top-[60px] z-40 cursor-default bg-charcoal/25 p-0 transition-opacity duration-200 ease-out lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
    </>
  )
}
