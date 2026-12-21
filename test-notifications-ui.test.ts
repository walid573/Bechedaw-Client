/// <reference types="jsdom" />

import { describe, it, expect, mock, beforeEach, afterEach } from "bun:test"
import React from "react"
import { JSDOM } from "jsdom"

// ---------------------------------------------------------------------------
// jsdom environment (bun test runs in node by default, no document).
// ---------------------------------------------------------------------------
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost",
})

function setupJsdom(): void {
  global.document = dom.window.document
  globalThis.document = dom.window.document
  global.window = dom.window as unknown as Window & typeof globalThis
  globalThis.window = dom.window as unknown as Window & typeof globalThis
  global.HTMLElement = dom.window.HTMLElement
  globalThis.HTMLElement = dom.window.HTMLElement as unknown as typeof HTMLElement
  global.navigator = dom.window.navigator
  globalThis.navigator = dom.window.navigator
}

setupJsdom()

// ---------------------------------------------------------------------------
// Mock auth context so the bell can be rendered as signed-in / signed-out.
// ---------------------------------------------------------------------------
let authState: { user: unknown; hydrated: boolean } = {
  user: null,
  hydrated: true,
}

mock.module("@/components/auth-provider", () => ({
  useAuth: () => authState,
}))

// ---------------------------------------------------------------------------
// Mock the notifications API with reliable call tracking.
// ---------------------------------------------------------------------------
const LISTING_ID = "6b27f8c94f9554a9f1d570cc"
const ORDER_ID = "6b27f8c94f9554a9f1d570cd"

let listImpl: () => Promise<unknown>
let unreadImpl: () => Promise<unknown>
let markReadCalls: string[] = []
let markAllCalls = 0
let markReadImpl: (id: string) => Promise<unknown>

function notif(overrides: Record<string, unknown> = {}) {
  return {
    id: "n1",
    type: "listing_approved",
    title: "Listing approved",
    body: "Your listing is live.",
    isRead: false,
    relatedId: LISTING_ID,
    createdAt: new Date().toISOString(),
    ...overrides,
  }
}

function resetMocks() {
  markReadCalls = []
  markAllCalls = 0
  listImpl = async () => ({
    status: 200,
    body: { success: true, message: "OK", data: [notif()] },
  })
  unreadImpl = async () => ({
    status: 200,
    body: { success: true, message: "OK", data: { unreadCount: 1 } },
  })
  markReadImpl = async (id: string) => ({
    status: 200,
    body: { success: true, message: "OK", data: { notificationId: id, isRead: true } },
  })
}

resetMocks()

mock.module("@/lib/api/notifications", () => ({
  listNotifications: async () => listImpl(),
  getUnreadCount: async () => unreadImpl(),
  markNotificationRead: async (id: string) => {
    markReadCalls.push(id)
    return markReadImpl(id)
  },
  markAllNotificationsRead: async () => {
    markAllCalls += 1
    return {
      status: 200,
      body: { success: true, message: "OK", data: { markedRead: 1 } },
    }
  },
}))

// next/link and next/navigation stubs.
mock.module("next/link", () => ({
  default: (props: { children?: React.ReactNode; href?: string; className?: string }) =>
    React.createElement("a", { href: props.href, className: props.className }, props.children),
}))
mock.module("next/navigation", () => ({
  useRouter: () => ({ push: () => undefined, replace: () => undefined }),
  usePathname: () => "/",
}))

// ---------------------------------------------------------------------------
// Import testing-library AFTER jsdom is configured.
// ---------------------------------------------------------------------------
const { render, fireEvent, act, waitFor, cleanup } = await import(
  "@testing-library/react"
)
const { NotificationBell } = await import("./src/components/notification-bell")

// Do not use the module-level `screen` singleton here. `@testing-library/react`
// binds `screen` to whichever jsdom document was active when the module was
// first imported in the shared bun process (e.g. the AI Assistant widget test),
// so use the per-render queries bound to this file's document instead.
function renderBell() {
  setupJsdom()
  return render(React.createElement(NotificationBell))
}

type BellView = ReturnType<typeof renderBell>

// The bell button and the open dropdown menu both expose aria-label
// "Notifications", so target the bell by its button role.
function getBellButton(view: BellView) {
  return view.getByRole("button", { name: "Notifications" })
}

async function openDropdown(view: BellView) {
  fireEvent.click(getBellButton(view))
  // The dropdown always renders a role="menu" container in every state
  // (list, empty, loading, error), so wait on that rather than on text.
  await waitFor(() => view.getByRole("menu"))
}

beforeEach(() => {
  resetMocks()
})

afterEach(() => {
  // Re-apply this file's jsdom globals before cleanup so it targets the
  // notification test document even after another test file changed globals.
  setupJsdom()
  cleanup()
  dom.window.document.body.innerHTML = ""
})

describe("NotificationBell visibility", () => {
  it("does not render for logged-out users", () => {
    authState = { user: null, hydrated: true }
    const view = renderBell()
    expect(view.queryByLabelText("Notifications")).toBeNull()
  })

  it("does not render while auth is not hydrated", () => {
    authState = { user: { id: "u1", name: "A", role: "user" }, hydrated: false }
    const view = renderBell()
    expect(view.queryByLabelText("Notifications")).toBeNull()
  })

  it("renders the bell for authenticated users", () => {
    authState = { user: { id: "u1", name: "A", role: "user" }, hydrated: true }
    const view = renderBell()
    expect(view.getByLabelText("Notifications")).toBeDefined()
  })
})

describe("unread badge", () => {
  it("shows the unread count badge", async () => {
    authState = { user: { id: "u1", name: "A", role: "user" }, hydrated: true }
    const view = renderBell()
    await waitFor(() =>
      expect(view.getByLabelText("1 unread notifications")).toBeDefined(),
    )
  })

  it("hides the badge when the count is zero", async () => {
    authState = { user: { id: "u1", name: "A", role: "user" }, hydrated: true }
    unreadImpl = async () => ({
      status: 200,
      body: { success: true, message: "OK", data: { unreadCount: 0 } },
    })
    const view = renderBell()
    // give the effect a tick
    await waitFor(() => expect(view.getByLabelText("Notifications")).toBeDefined())
    expect(view.queryByLabelText(/unread notifications/)).toBeNull()
  })

  it("caps large counts at 99", async () => {
    authState = { user: { id: "u1", name: "A", role: "user" }, hydrated: true }
    unreadImpl = async () => ({
      status: 200,
      body: { success: true, message: "OK", data: { unreadCount: 150 } },
    })
    const view = renderBell()
    await waitFor(() =>
      expect(view.getByLabelText("99 unread notifications")).toBeDefined(),
    )
  })
})

describe("dropdown behaviour", () => {
  beforeEach(() => {
    authState = { user: { id: "u1", name: "A", role: "user" }, hydrated: true }
  })

  it("opens and closes the dropdown", async () => {
    const view = renderBell()
    await openDropdown(view)
    expect(view.getByText("Listing approved")).toBeDefined()
    fireEvent.click(getBellButton(view))
    await waitFor(() => expect(view.queryByText("Listing approved")).toBeNull())
  })

  it("renders read and unread notification items", async () => {
    listImpl = async () => ({
      status: 200,
      body: {
        success: true,
        message: "OK",
        data: [
          notif({ id: "a", title: "Unread one", isRead: false }),
          notif({ id: "b", title: "Read one", isRead: true }),
        ],
      },
    })
    const view = renderBell()
    await openDropdown(view)
    expect(view.getByText("Unread")).toBeDefined()
    expect(view.getByText("Read")).toBeDefined()
    expect(view.getByText("Unread one")).toBeDefined()
    expect(view.getByText("Read one")).toBeDefined()
  })

  it("marks a single notification as read via the API", async () => {
    const view = renderBell()
    await openDropdown(view)
    fireEvent.click(view.getByLabelText(/Mark .* as read/))
    await waitFor(() => expect(markReadCalls).toContain("n1"))
  })

  it("marks all notifications as read via the API", async () => {
    listImpl = async () => ({
      status: 200,
      body: {
        success: true,
        message: "OK",
        data: [
          notif({ id: "a", isRead: false }),
          notif({ id: "b", isRead: false }),
        ],
      },
    })
    const view = renderBell()
    await openDropdown(view)
    fireEvent.click(view.getByRole("button", { name: /Mark all as read/i }))
    await waitFor(() => expect(markAllCalls).toBe(1))
  })

  it("shows the empty state when there are no notifications", async () => {
    listImpl = async () => ({
      status: 200,
      body: { success: true, message: "OK", data: [] },
    })
    const view = renderBell()
    await openDropdown(view)
    expect(view.getByText("No notifications")).toBeDefined()
  })

  it("shows the loading state before the list resolves", async () => {
    listImpl = () => new Promise(() => undefined) // never resolves
    const view = renderBell()
    await act(async () => {
      fireEvent.click(view.getByLabelText("Notifications"))
    })
    // The dropdown's useEffect triggers fetchNotifications, which sets loading.
    await waitFor(() => view.getByText(/Loading notifications/))
  })

  it("shows an error state with retry when the API fails", async () => {
    listImpl = async () => ({
      status: 500,
      body: { success: false, message: "Server exploded", error: { code: "INTERNAL_ERROR" } },
    })
    const view = renderBell()
    await openDropdown(view)
    expect(view.getByText(/Couldn't load notifications/)).toBeDefined()
    expect(view.getByRole("button", { name: /Retry/i })).toBeDefined()
  })
})
