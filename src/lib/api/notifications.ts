import type { ApiResponse } from "@/lib/api/types"
import type { Notification } from "@/lib/types"

export type { Notification }

export interface ClientApiResult<T> {
  status: number
  body: ApiResponse<T>
}

async function requestJson<T>(
  input: string,
  init?: RequestInit,
): Promise<ClientApiResult<T>> {
  try {
    const res = await fetch(input, {
      ...init,
      headers: {
        accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    })
    let parsed: unknown = null
    try {
      parsed = await res.json()
    } catch {
      parsed = null
    }
    if (parsed && typeof parsed === "object" && "success" in parsed) {
      return { status: res.status, body: parsed as ApiResponse<T> }
    }
    return {
      status: res.status,
      body: {
        success: false,
        message: res.ok
          ? "The server returned an unexpected response."
          : `Request failed with status ${res.status}.`,
        error: { code: "UPSTREAM_ERROR" },
      },
    }
  } catch {
    return {
      status: 0,
      body: {
        success: false,
        message: "Network error. Please check your connection and try again.",
        error: { code: "NETWORK_ERROR" },
      },
    }
  }
}

/** Get the authenticated user's notifications (newest first). */
export async function listNotifications(
  limit = 20,
): Promise<ClientApiResult<Notification[]>> {
  const qs = new URLSearchParams({ limit: String(Math.min(Math.max(limit, 1), 20)) })
  return requestJson<Notification[]>(`/api/notifications?${qs.toString()}`)
}

/** Get the count of the authenticated user's unread notifications. */
export async function getUnreadCount(): Promise<ClientApiResult<{ unreadCount: number }>> {
  return requestJson<{ unreadCount: number }>("/api/notifications/unread-count")
}

/** Mark a single notification as read. */
export async function markNotificationRead(
  notificationId: string,
): Promise<ClientApiResult<{ notificationId: string; isRead: boolean }>> {
  return requestJson<{ notificationId: string; isRead: boolean }>(
    `/api/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: "PATCH" },
  )
}

/** Mark all of the authenticated user's notifications as read. */
export async function markAllNotificationsRead(): Promise<
  ClientApiResult<{ markedRead: number }>
> {
  return requestJson<{ markedRead: number }>("/api/notifications/read-all", {
    method: "PATCH",
  })
}
