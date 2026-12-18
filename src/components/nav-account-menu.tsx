"use client"

import * as React from "react"
import Image from "next/image"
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
  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm font-medium text-charcoal transition-[background-color,color,transform] duration-100 ease-out hover:bg-warm-ivory hover:text-burgundy focus-visible:bg-warm-ivory focus-visible:text-burgundy focus-visible:outline-none active:scale-[0.98]"

export function AccountMenu({ user }: { user: AppUser }) {
  const router = useRouter()
  const { logout } = useAuth()
  const [open, setOpen] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const links = getAccountLinks(user.role)
  const firstName = user.name.split(" ")[0] || user.name

  function focusItem(position: "first" | "last") {
    window.requestAnimationFrame(() => {
      const items = menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')
      if (!items || items.length === 0) return
      items[position === "first" ? 0 : items.length - 1].focus()
    })
  }

  function handleTriggerClick(event: React.MouseEvent<HTMLButtonElement>) {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    // Keyboard activation (Enter/Space) reports detail 0; move focus into the menu.
    if (event.detail === 0) focusItem("first")
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    )
    const currentIndex = items.indexOf(document.activeElement as HTMLElement)

    if (event.key === "Escape" && open) {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
      return
    }

    if (!open) return

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (items.length === 0) return
      event.preventDefault()
      if (!menuRef.current?.contains(document.activeElement)) {
        items[event.key === "ArrowDown" ? 0 : items.length - 1].focus()
        return
      }
      const delta = event.key === "ArrowDown" ? 1 : -1
      items[(currentIndex + delta + items.length) % items.length].focus()
      return
    }

    if (currentIndex === -1) return
    if (event.key === "Home") {
      event.preventDefault()
      items[0].focus()
    } else if (event.key === "End") {
      event.preventDefault()
      items[items.length - 1].focus()
    } else if (event.key === "Tab") {
      setOpen(false)
    }
  }

  function handleLogout() {
    setOpen(false)
    logout()
    router.push("/")
  }

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu"
        aria-label={`Account menu for ${user.name}`}
        onClick={handleTriggerClick}
        className="inline-flex h-11 items-center gap-1.5 rounded-full border border-charcoal/10 bg-white pl-1.5 pr-2.5 text-charcoal transition-[border-color,background-color,transform] duration-100 ease-out hover:border-burgundy/30 hover:bg-warm-ivory/60 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"
      >
        <Image
          src={user.image}
          alt=""
          width={32}
          height={32}
          unoptimized
          className="size-8 rounded-full object-cover"
        />
        <span className="hidden max-w-24 truncate text-sm font-semibold xl:inline">
          {firstName}
        </span>
        <ChevronDown
          className={cn(
            "size-4 text-charcoal/55 transition-transform duration-150 ease-out",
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
        className={cn(
          "absolute right-0 top-[calc(100%+10px)] z-50 w-64 origin-top-right rounded-2xl bg-white p-1.5 shadow-[0_24px_48px_-18px_rgba(41,35,38,0.3)] transition-[opacity,transform,visibility] duration-200 ease-out",
          open
            ? "visible translate-y-0 scale-100 opacity-100"
            : "pointer-events-none invisible -translate-y-1 scale-[0.97] opacity-0"
        )}
      >
        <div className="mb-1 flex items-center gap-3 rounded-xl bg-warm-ivory/70 p-2.5">
          <Image
            src={user.image}
            alt=""
            width={40}
            height={40}
            unoptimized
            className="size-10 shrink-0 rounded-full object-cover"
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
