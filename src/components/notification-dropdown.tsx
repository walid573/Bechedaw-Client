"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Bell, ChevronRight, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import {
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type Notification,
} from "@/lib/api/notifications"

/**
 * Builds a safe internal navigation destination from a notification's type
 * and relatedId. Never constructs URLs from untrusted notification text.
 */
export function destinationForNotification(notification: Notification): {
  href: string
  label: string
} | null {
  const { type, relatedId } = notification
  const id = relatedId ?? null

  switch (type) {
    case "listing_approved":
      return id ? { href: `/listing/${id}`, label: "View listing" } : null
    case "listing_rejected":
      // Rejected listings are not publicly visible; the public listing page
      // 404s. Send sellers to their listings dashboard instead.
      return { href: "/dashboard/seller/listings", label: "My listings" }
    case "new_order":
    case "payment_received":
    case "order_delivered":
    case "order_cancelled":
    case "order_refunded":
      // Seller-side order events. No seller order-detail route exists, so
      // link to the seller orders list.
      return { href: "/dashboard/seller/orders", label: "Seller orders" }
    case "payment_success":
    case "order_confirmed":
    case "order_shipped":
    case "order_expired":
    case "refund_completed":
      return id
        ? { href: `/dashboard/buyer/orders/${id}`, label: "View order" }
        : null
    case "seller_application_approved":
    case "seller_application_rejected":
      // /dashboard/seller is reachable both by pending/rejected applicants
      // (dedicated application status route) and by approved sellers (their
      // dashboard home). Buyer settings is buyer-only and 403s after approval.
      return {
        href: "/dashboard/seller",
        label: "Seller dashboard",
      }
    case "review_moderated":
      // relatedId is a review id, not a listing id, and no single review page
      // is accessible to both recipients (seller + reviewer). Stay non-clickable.
      return null
    default:
      return null
  }
}

function relativeTime(createdAt: string): string {
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return "—"

  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return "Just now"
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}

interface NotificationDropdownProps {
  id?: string
  open: boolean
  onClose: () => void
  onCountChange?: (count: number) => void
}

export function NotificationDropdown({
  id,
  open,
  onClose,
  onCountChange,
}: NotificationDropdownProps) {
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [markingRead, setMarkingRead] = React.useState<Set<string>>(new Set())
  const [markingAll, setMarkingAll] = React.useState(false)
  const [actionError, setActionError] = React.useState<string | null>(null)

  const fetchNotifications = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    setActionError(null)
    try {
      const res = await listNotifications(20)
      if (res.body.success && Array.isArray(res.body.data)) {
        setNotifications(res.body.data)
        const count = res.body.data.filter((n) => !n.isRead).length
        setUnreadCount(count)
        onCountChange?.(count)
      } else {
        setError(res.body.message || "Failed to load notifications.")
      }
    } catch {
      setError("Failed to load notifications.")
    } finally {
      setLoading(false)
    }
  }, [onCountChange])

  const fetchUnreadCount = React.useCallback(async () => {
    try {
      const res = await getUnreadCount()
      if (res.body.success) {
        setUnreadCount(res.body.data.unreadCount)
        onCountChange?.(res.body.data.unreadCount)
      }
    } catch {
      // Unread count is best-effort; the dropdown list is authoritative.
    }
  }, [onCountChange])

  React.useEffect(() => {
    if (!open) return
    void fetchNotifications()
    void fetchUnreadCount()
  }, [open, fetchNotifications, fetchUnreadCount])

  const handleMarkRead = async (id: string) => {
    setMarkingRead((prev) => new Set(prev).add(id))
    try {
      const res = await markNotificationRead(id)
      if (res.body.success) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === id ? { ...n, isRead: true } : n,
          ),
        )
        setUnreadCount((prev) => Math.max(prev - 1, 0))
        onCountChange?.(Math.max(unreadCount - 1, 0))
        void fetchUnreadCount()
      }
    } catch {
      // Best-effort; errors are surfaced by the next fetch.
    } finally {
      setMarkingRead((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const handleMarkAllRead = async () => {
    // Re-entry guard: never send a second request while one is processing,
    // and do nothing when there is nothing unread.
    if (markingAll) return
    if (!notifications.some((n) => !n.isRead)) return

    setMarkingAll(true)
    setActionError(null)
    try {
      const res = await markAllNotificationsRead()
      if (res.body.success) {
        // Sync the list and the badge from the confirmed backend response
        // before closing, so closing can never interrupt the request or
        // leave a stale unread count behind.
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, isRead: true })),
        )
        setUnreadCount(0)
        onCountChange?.(0)
        onClose()
      } else {
        // Keep the dropdown open and surface a meaningful error; nothing is
        // marked read locally when the backend did not confirm.
        setActionError(
          res.body.message ||
            "Could not mark notifications as read. Please try again.",
        )
      }
    } catch {
      setActionError("Network error. Please check your connection and try again.")
    } finally {
      setMarkingAll(false)
    }
  }

  const handleRetry = () => {
    void fetchNotifications()
  }

  if (loading) {
    return (
      <div
        id={id}
        role="menu"
        aria-label="Notifications"
        className="w-full p-2"
      >
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-charcoal/55">
          <Spinner className="animate-[spin_1.5s_linear_infinite]" />
          <span>Loading notifications…</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div
        id={id}
        role="menu"
        aria-label="Notifications"
        className="w-full p-2"
      >
        <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
          <XCircle className="size-6 text-charcoal/40" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-charcoal">
            Couldn't load notifications
          </h3>
          <p className="text-xs text-charcoal/55">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="mt-2 text-burgundy border-burgundy/20 hover:bg-burgundy/5"
          >
            Retry
          </Button>
        </div>
      </div>
    )
  }

  const unreadNotifications = notifications.filter((n) => !n.isRead)
  const readNotifications = notifications.filter((n) => n.isRead)

  if (notifications.length === 0) {
    return (
      <div
        id={id}
        role="menu"
        aria-label="Notifications"
        className="w-full p-2"
      >
        <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
          <Bell className="size-6 text-charcoal/30" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-charcoal">No notifications</h3>
          <p className="text-xs text-charcoal/55">
            You're all caught up. New activity will appear here.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      id={id}
      role="menu"
      aria-label="Notifications"
      className="w-full p-0"
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-charcoal/10">
        <h2 className="text-sm font-semibold text-charcoal">Notifications</h2>
        {unreadNotifications.length > 0 && (
          <Button
            size="xs"
            variant="outline"
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="text-xs text-burgundy border-burgundy/20 hover:bg-burgundy/5"
          >
            {markingAll ? (
              <>
                <Spinner className="size-3 animate-spin" aria-hidden="true" />
                Marking…
              </>
            ) : (
              "Mark all as read"
            )}
          </Button>
        )}
      </div>

      {actionError && (
        <p
          role="alert"
          className="mx-3 mt-2 rounded-lg border border-burgundy/15 bg-burgundy/5 px-3 py-2 text-xs font-medium leading-5 text-burgundy"
        >
          {actionError}
        </p>
      )}

      <div className="max-h-[420px] overflow-y-auto py-1">
        {unreadNotifications.length > 0 && (
          <div className="px-2 pb-1">
            <h3 className="px-2 text-[10px] font-semibold uppercase tracking-wider text-charcoal/40">
              Unread
            </h3>
            {unreadNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={handleMarkRead}
                markingRead={markingRead}
              />
            ))}
          </div>
        )}

        {readNotifications.length > 0 && (
          <div className="px-2 pt-1 border-t border-charcoal/5">
            <h3 className="px-2 text-[10px] font-semibold uppercase tracking-wider text-charcoal/40">
              Read
            </h3>
            {readNotifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                onMarkRead={handleMarkRead}
                markingRead={markingRead}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

interface NotificationItemProps {
  notification: Notification
  onMarkRead: (id: string) => void
  markingRead: Set<string>
}

function NotificationItem({
  notification,
  onMarkRead,
  markingRead,
}: NotificationItemProps) {
  const router = useRouter()
  const isMarking = markingRead.has(notification.id)
  const dest = destinationForNotification(notification)
  const itemClass = cn(
    "group flex items-center gap-2 px-3 py-2.5 rounded-lg transition-colors",
    notification.isRead
      ? "bg-white text-charcoal cursor-pointer hover:bg-charcoal/5"
      : "bg-burgundy/5 text-charcoal border-l-2 border-burgundy cursor-pointer hover:bg-burgundy/10",
  )

  const readAction = isMarking ? (
    <Spinner className="size-3.5 text-charcoal/40" />
  ) : (
    <Button
      variant="ghost"
      size="icon-xs"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void onMarkRead(notification.id)
      }}
      className="text-charcoal/40 hover:text-burgundy p-1"
      aria-label={`Mark “${notification.title}” as read`}
    >
      <XCircle className="size-3.5" aria-hidden="true" />
    </Button>
  )

  const renderItem = (href: string) => (
    <Link
      href={href}
      className={itemClass}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void onMarkRead(notification.id)
        void router.push(href)
      }}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium leading-tight">
            {notification.title}
          </p>
          {readAction}
        </div>
        <p className="mt-0.5 text-xs text-charcoal/55 line-clamp-1">
          {notification.body}
        </p>
        <p className="mt-1 text-[10px] text-charcoal/40">
          {relativeTime(notification.createdAt)}
        </p>
      </div>
      <ChevronRight
        className="size-3.5 shrink-0 text-charcoal/30 group-hover:text-charcoal/50"
        aria-hidden="true"
      />
    </Link>
  )

  const renderPlain = () => (
    <div
      className={itemClass}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void onMarkRead(notification.id)
      }}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium leading-tight">
            {notification.title}
          </p>
          {readAction}
        </div>
        <p className="mt-0.5 text-xs text-charcoal/55 line-clamp-1">
          {notification.body}
        </p>
        <p className="mt-1 text-[10px] text-charcoal/40">
          {relativeTime(notification.createdAt)}
        </p>
      </div>
    </div>
  )

  return dest ? renderItem(dest.href) : renderPlain()
}
