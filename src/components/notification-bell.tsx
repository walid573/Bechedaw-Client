"use client"

import * as React from "react"
import { Bell } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { NotificationDropdown } from "@/components/notification-dropdown"
import { getUnreadCount } from "@/lib/api/notifications"
import { cn } from "@/lib/utils"

export function NotificationBell() {
  const { user, hydrated } = useAuth()
  const [open, setOpen] = React.useState(false)
  const [unreadCount, setUnreadCount] = React.useState(0)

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

  // Only show the bell to authenticated users. Hooks run above this return so
  // the hook order stays stable across login/logout transitions.
  if (!isAuthenticated) return null

  const badge = unreadCount > 0 ? Math.min(unreadCount, 99) : null

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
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

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-18px_rgba(41,35,38,0.3)] ring-1 ring-charcoal/10">
          <NotificationDropdown
            id="notification-dropdown"
            open={open}
            onClose={() => setOpen(false)}
            onCountChange={setUnreadCount}
          />
        </div>
      )}
    </div>
  )
}
