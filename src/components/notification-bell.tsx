"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Bell } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { NotificationDropdown } from "@/components/notification-dropdown"
import { getUnreadCount } from "@/lib/api/notifications"
import { cn } from "@/lib/utils"

export function NotificationBell() {
  const { user, hydrated } = useAuth()
  const [open, setOpen] = React.useState(false)
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [coords, setCoords] = React.useState<{
    top: number
    left: number
    width: number
  } | null>(null)
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const panelRef = React.useRef<HTMLDivElement>(null)

  const isAuthenticated = hydrated && Boolean(user)

  const refreshCount = React.useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0)
      return
    }
    try {
      const res = await getUnreadCount()
      if (res.body.success) {
        setUnreadCount(res.body.data.unreadCount)
      }
    } catch {
      // Best-effort; the dropdown itself will surface errors.
    }
  }, [isAuthenticated])

  React.useEffect(() => {
    void refreshCount()
  }, [refreshCount])

  const updatePosition = React.useCallback(() => {
    const button = buttonRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const width = Math.min(320, Math.max(0, window.innerWidth - 16))
    const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
    let top = rect.bottom + 10
    const panelHeight = panelRef.current?.offsetHeight ?? 0
    if (panelHeight > 0 && top + panelHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - panelHeight - 10)
    }
    setCoords({ top, left, width })
  }, [])

  const toggleOpen = () => {
    if (open) {
      setOpen(false)
      return
    }
    const button = buttonRef.current
    if (button) {
      const rect = button.getBoundingClientRect()
      const width = Math.min(320, Math.max(0, window.innerWidth - 16))
      const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
      setCoords({ top: rect.bottom + 10, left, width })
    }
    setOpen(true)
  }

  React.useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    const onResize = () => updatePosition()
    window.addEventListener("resize", onResize)
    window.addEventListener("scroll", onResize, true)
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("scroll", onResize, true)
    }
  }, [open, updatePosition])

  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("touchstart", onPointerDown)
    document.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("touchstart", onPointerDown)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  // Close the menu if the bell disappears (e.g. logout).
  React.useEffect(() => {
    if (!isAuthenticated) setOpen(false)
  }, [isAuthenticated])

  // Only show the bell to authenticated users. Hooks run above this return so
  // the hook order stays stable across login/logout transitions.
  if (!isAuthenticated) return null

  const badge = unreadCount > 0 ? Math.min(unreadCount, 99) : null

  return (
    <div className="relative inline-flex items-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleOpen}
        aria-label="Notifications"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? "notification-dropdown" : undefined}
        className={cn(
          "relative inline-flex size-11 items-center justify-center rounded-full text-charcoal transition-[background-color,scale,transform] duration-100 ease-out hover:bg-warm-ivory active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2",
          badge ? "ring-2 ring-burgundy" : "",
        )}
      >
        <Bell
          className={cn("size-5", badge ? "text-burgundy" : "text-charcoal")}
          aria-hidden="true"
        />
        {badge && (
          <span
            id="notification-badge"
            aria-label={`${badge} unread notifications`}
            className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-burgundy text-[10px] font-bold text-white ring-2 ring-white"
          >
            {badge}
          </span>
        )}
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            className="fixed z-[80] overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-18px_rgba(41,35,38,0.3)] ring-1 ring-charcoal/10"
            style={{ top: coords.top, left: coords.left, width: coords.width }}
          >
            <NotificationDropdown
              id="notification-dropdown"
              open={open}
              onClose={() => setOpen(false)}
              onCountChange={setUnreadCount}
            />
          </div>,
          document.body,
        )}
    </div>
  )
}

