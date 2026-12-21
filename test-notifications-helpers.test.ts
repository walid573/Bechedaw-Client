/**
 * Pure unit tests for notification navigation mapping and the notifications
 * API layer. No DOM is required.
 */

import { describe, it, expect, mock, beforeEach, afterEach } from "bun:test"
import { destinationForNotification } from "./src/components/notification-dropdown"
import {
  listNotifications,
  getUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from "./src/lib/api/notifications"
import type { Notification } from "./src/lib/types"

const LISTING_ID = "6b27f8c94f9554a9f1d570cc"
const ORDER_ID = "6b27f8c94f9554a9f1d570cd"

function notification(overrides: Partial<Notification> = {}): Notification {
  return {
    id: "n1",
    type: "listing_approved",
    title: "Title",
    body: "Body",
    isRead: false,
    relatedId: LISTING_ID,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

describe("destinationForNotification", () => {
  it("maps listing notifications to the listing page", () => {
    expect(destinationForNotification(notification())).toEqual({
      href: `/listing/${LISTING_ID}`,
      label: "View listing",
    })
    expect(
      destinationForNotification(notification({ type: "listing_rejected" })),
    ).toEqual({ href: `/listing/${LISTING_ID}`, label: "View listing" })
  })

  it("maps new-order notifications to seller order details", () => {
    expect(
      destinationForNotification(
        notification({ type: "new_order", relatedId: ORDER_ID }),
      ),
    ).toEqual({ href: `/dashboard/seller/orders/${ORDER_ID}`, label: "View order" })
  })

  it("maps payment-success notifications to buyer order details", () => {
    expect(
      destinationForNotification(
        notification({ type: "payment_success", relatedId: ORDER_ID }),
      ),
    ).toEqual({ href: `/dashboard/buyer/orders/${ORDER_ID}`, label: "View order" })
  })

  it("maps seller-application notifications to account settings", () => {
    for (const type of [
      "seller_application_approved",
      "seller_application_rejected",
    ] as const) {
      expect(destinationForNotification(notification({ type }))).toEqual({
        href: "/dashboard/buyer/settings",
        label: "Account settings",
      })
    }
  })

  it("maps review-moderation notifications to the listing page", () => {
    expect(
      destinationForNotification(notification({ type: "review_moderated" })),
    ).toEqual({ href: `/listing/${LISTING_ID}`, label: "View listing" })
  })

  it("returns null when relatedId is missing for id-based types", () => {
    expect(
      destinationForNotification(notification({ relatedId: null })),
    ).toBeNull()
    expect(
      destinationForNotification(
        notification({ type: "new_order", relatedId: null }),
      ),
    ).toBeNull()
  })
})

/* ------------------------------------------------------------------ */
/* API layer (fetch mocked)                                            */
/* ------------------------------------------------------------------ */

const realFetch = globalThis.fetch
let fetchCalls: string[] = []
let lastInit: RequestInit | undefined

function okEnvelope(data: unknown) {
  return {
    status: 200,
    json: mock(async () => ({ success: true, message: "OK", data })),
  }
}

beforeEach(() => {
  fetchCalls = []
  lastInit = undefined
  ;(globalThis as unknown as { fetch?: unknown }).fetch = mock(
    async (url: string, init?: RequestInit) => {
      fetchCalls.push(url)
      lastInit = init
      if (url.includes("unread-count")) return okEnvelope({ unreadCount: 3 })
      if (url.includes("read-all")) return okEnvelope({ markedRead: 1 })
      if (url.includes("/read")) {
        return okEnvelope({ notificationId: "n1", isRead: true })
      }
      return okEnvelope([notification()])
    },
  ) as unknown
})

afterEach(() => {
  ;(globalThis as unknown as { fetch?: unknown }).fetch = realFetch as unknown
})

describe("notifications API layer", () => {
  it("lists notifications with a clamped limit", async () => {
    const res = await listNotifications(99)
    expect(fetchCalls[0]).toBe("/api/notifications?limit=20")
    expect(res.body.success).toBe(true)
    if (!res.body.success) throw new Error("expected a successful notifications response")
    expect(Array.isArray(res.body.data)).toBe(true)
  })

  it("gets the unread count", async () => {
    const res = await getUnreadCount()
    expect(fetchCalls[0]).toBe("/api/notifications/unread-count")
    expect(res.body.success && res.body.data.unreadCount).toBe(3)
  })

  it("marks one notification read with PATCH", async () => {
    const res = await markNotificationRead("n1")
    expect(fetchCalls[0]).toBe("/api/notifications/n1/read")
    expect(lastInit?.method).toBe("PATCH")
    expect(res.body.success).toBe(true)
  })

  it("marks all notifications read with PATCH", async () => {
    const res = await markAllNotificationsRead()
    expect(fetchCalls[0]).toBe("/api/notifications/read-all")
    expect(lastInit?.method).toBe("PATCH")
    expect(res.body.success).toBe(true)
  })

  it("returns a network error result when fetch throws", async () => {
    ;(globalThis as unknown as { fetch?: unknown }).fetch = mock(async () => {
      throw new Error("boom")
    }) as unknown
    const res = await getUnreadCount()
    expect(res.status).toBe(0)
    expect(res.body.success).toBe(false)
    expect(!res.body.success && res.body.error.code).toBe("NETWORK_ERROR")
  })
})
