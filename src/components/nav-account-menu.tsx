"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import { getAccountLinks, roleLabel, type AccountIcon } from "@/lib/navigation"
import type { AppUser } from "@/lib/types"
import { cn } from "@/lib/utils"

export const accountIcons: Record<AccountIcon, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  listings: Package,
  orders: ShoppingBag,
  settings: Settings,
}

const menuItemClass =
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm font-medium text-charcoal transition-[background-color,color,scale,transform] duration-100 ease-out hover:bg-warm-ivory hover:text-burgundy focus-visible:bg-warm-ivory focus-visible:text-burgundy focus-visible:outline-none active:scale-[0.98]"

export function AccountMenu({ user }: { user: AppUser }) {
  const router = useRouter()
  const { logout } = useAuth()
  const [open, setOpen] = React.useState(false)
  const pendingFocus = React.useRef<"first" | "last" | null>(null)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)

  // Move focus into the menu after it opens via keyboard.
  React.useEffect(() => {
    if (!open || !pendingFocus.current) return
    const position = pendingFocus.current
    pendingFocus.current = null
    const frame = window.requestAnimationFrame(() => {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
      if (!items?.length) return
      items[position === "first" ? 0 : items.length - 1].focus()
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  // Close on outside pointer down, and on Escape from anywhere while open.
  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  const links = getAccountLinks(user.role)
  const firstName = user.name.split(" ")[0] || user.name

  function handleTriggerClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (open) {
      setOpen(false)
      return
    }
    // Keyboard activation (Enter/Space) reports detail 0; move focus into the menu.
    if (event.detail === 0) pendingFocus.current = "first"
    setOpen(true)
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (open) return
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      pendingFocus.current = event.key === "ArrowDown" ? "first" : "last"
      setOpen(true)
    }
  }

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!open) return
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    )
    if (items.length === 0) return

    if (event.key === "Tab") {
      setOpen(false)
      return
    }

    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") {
      return
    }

    event.preventDefault()
    const active = document.activeElement
    const currentIndex = items.indexOf(active as HTMLElement)

    if (currentIndex === -1) {
      items[event.key === "ArrowUp" || event.key === "End" ? items.length - 1 : 0].focus()
      return
    }
    if (event.key === "Home") {
      items[0].focus()
    } else if (event.key === "End") {
      items[items.length - 1].focus()
    } else {
      const delta = event.key === "ArrowDown" ? 1 : -1
      items[(currentIndex + delta + items.length) % items.length].focus()
    }
  }

  async function handleLogout() {
    setOpen(false)
    const result = await logout()
    if (result?.ok !== false) router.replace("/")
  }

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleMenuKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Account menu for ${user.name}`}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex h-11 items-center gap-1.5 rounded-full border border-charcoal/10 bg-white pl-1.5 pr-2.5 text-charcoal transition-[border-color,background-color,scale,transform] duration-100 ease-out hover:border-burgundy/30 hover:bg-warm-ivory/60 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
      >
        <UserAvatar
          image={user.image}
          name={user.name}
          sizes="32px"
          className="size-8"
          fallbackClassName="bg-peach/25 text-xs"
        />
        <span className="hidden max-w-24 truncate text-sm font-semibold xl:inline">
          {firstName}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-charcoal/55 transition-[rotate] duration-150 ease-out",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      <div
        ref={menuRef}
        id="account-menu"
        role="menu"
        aria-label="Account menu"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "absolute right-0 top-[calc(100%+10px)] z-50 w-64 origin-top-right rounded-2xl bg-white p-1.5 shadow-[0_24px_48px_-18px_rgba(41,35,38,0.3)] transition-[opacity,translate,scale] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:scale-100",
          open
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none -translate-y-1 scale-[0.97] opacity-0"
        )}
      >
        <div className="mb-1 flex items-center gap-3 rounded-xl bg-warm-ivory/70 p-2.5">
          <UserAvatar
            image={user.image}
            name={user.name}
            sizes="40px"
            className="size-10"
            fallbackClassName="bg-peach/25 text-sm"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-charcoal">{user.name}</p>
            <p className="truncate text-xs text-charcoal/60">{user.email}</p>
            <p className="mt-0.5 text-xs font-medium text-burgundy">{roleLabel(user.role)}</p>
          </div>
        </div>

        {links.map((item) => {
          const Icon = accountIcons[item.icon]
          return (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              prefetch={false}
              tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)}
              className={menuItemClass}
            >
              <Icon className="size-4 text-charcoal/55" aria-hidden="true" />
              {item.label}
            </Link>
          )
        })}

        <button
          type="button"
          role="menuitem"
          tabIndex={open ? 0 : -1}
          onClick={handleLogout}
          className={cn(menuItemClass, "mt-1 font-semibold text-burgundy hover:bg-burgundy/5 focus-visible:bg-burgundy/5")}
        >
          <LogOut className="size-4" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  )
}
