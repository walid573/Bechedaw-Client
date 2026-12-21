/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import type { Root } from "react-dom/client"

/**
 * Admin Sellers manager (combined seller + applicant view).
 *
 * Same fetch-stub strategy as the avatar integration tests. Approvals, bans
 * and the rejection reason flow are exercised through buttons and the
 * rejection dialog guards its confirm button until a reason is entered.
 */

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost",
})

function setupJsdom(): void {
  // React's controlled-input restoration touches the legacy IE attachEvent
  // API, which jsdom does not implement; without this no-op the input event
  // dispatch aborts before React commits the state update.
  for (const proto of [
    dom.window.HTMLElement.prototype,
    dom.window.HTMLInputElement.prototype,
    dom.window.HTMLTextAreaElement.prototype,
  ]) {
    ;(proto as unknown as { attachEvent?: () => void }).attachEvent = () => {}
    ;(proto as unknown as { detachEvent?: () => void }).detachEvent = () => {}
  }

  global.document = dom.window.document
  globalThis.document = dom.window.document
  global.window = dom.window as unknown as Window & typeof globalThis
  globalThis.window = dom.window as unknown as Window & typeof globalThis
  global.HTMLElement = dom.window.HTMLElement
  globalThis.HTMLElement = dom.window.HTMLElement as unknown as typeof HTMLElement
  global.HTMLAnchorElement = dom.window.HTMLAnchorElement
  globalThis.HTMLAnchorElement =
    dom.window.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
  global.navigator = dom.window.navigator
  globalThis.navigator = dom.window.navigator
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
    true
}

// react-dom computes DOM feature detection once at import time. Load it only
// after this file's jsdom globals exist so this file cannot disable input
// events for later jsdom tests in the shared bun process.
setupJsdom()
const { createRoot } = await import("react-dom/client")

const realFetch = globalThis.fetch

interface SellerItem {
  id: string
  name: string
  email: string
  image: string | null
  role: "user" | "seller" | "admin"
  sellerStatus: "none" | "pending" | "approved" | "rejected"
  isBanned: boolean
  createdAt: string
  listingCount: number
  application: {
    id: string
    status: string
    businessName: string | null
    businessDescription: string | null
    phone: string | null
    city: string | null
    reason: string | null
    submittedAt: string | null
  } | null
}

let listResponse: {
  items: SellerItem[]
  counts: { total: number; approved: number; pending: number; rejected: number; banned: number }
} = {
  items: [],
  counts: { total: 0, approved: 0, pending: 0, rejected: 0, banned: 0 },
}
let listQueries: string[] = []
let approvedApplicationIds: string[] = []
let rejectedWith: Array<{ id: string; reason: string }> = []
let bans: Array<{ id: string; isBanned: boolean }> = []

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function approvedSeller(overrides: Partial<SellerItem> = {}): SellerItem {
  return {
    id: "64b7f0c2f1a2b3c4d5e6f701",
    name: "Rahim Ahmed",
    email: "rahim@bechedaw.test",
    image: null,
    role: "seller",
    sellerStatus: "approved",
    isBanned: false,
    createdAt: "2026-11-01T10:00:00.000Z",
    listingCount: 4,
    application: null,
    ...overrides,
  }
}

function pendingApplicant(overrides: Partial<SellerItem> = {}): SellerItem {
  return {
    id: "64b7f0c2f1a2b3c4d5e6f702",
    name: "Nusrat Jahan",
    email: "nusrat@bechedaw.test",
    image: null,
    role: "user",
    sellerStatus: "pending",
    isBanned: false,
    createdAt: "2026-12-18T10:00:00.000Z",
    listingCount: 0,
    application: {
      id: "64b7f0c2f1a2b3c4d5e6f703",
      status: "pending",
      businessName: "Gadget Bazaar",
      businessDescription: "Refurbished gadgets with warranty.",
      phone: "+8801700000001",
      city: "Dhaka",
      reason: null,
      submittedAt: "2026-12-18T10:00:00.000Z",
    },
    ...overrides,
  }
}

function listEnvelope() {
  return json({
    success: true,
    message: "OK",
    data: listResponse.items,
    meta: {
      page: 1,
      limit: 10,
      total: listResponse.items.length,
      totalPages: 1,
      hasNext: false,
      counts: listResponse.counts,
    },
  })
}

let activeRoot: Root | null = null

async function renderManager(): Promise<HTMLElement> {
  listQueries = []
  approvedApplicationIds = []
  rejectedWith = []
  bans = []
  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  const { AdminSellersManager } = await import(
    "./src/components/dashboard/admin-sellers-manager"
  )
  await act(async () => {
    root.render(React.createElement(AdminSellersManager))
  })
  return container
}

function text(container: HTMLElement): string {
  return container.textContent ?? ""
}

// Raw DOM click: React's root-delegated listeners pick up bubbling events,
// so @testing-library/react is not needed here (importing it process-wide
// breaks other test files that bind to their own jsdom document).
function click(element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
}

function findButton(container: HTMLElement, label: string): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find((button) =>
    (button.textContent ?? "").includes(label),
  )
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
  })
}

let savedGlobals: Record<string, unknown> | null = null
// @testing-library/react must be imported AFTER the jsdom globals exist
// (same reason test-ai-assistant-widget imports it dynamically); a top-level
// import leaks a broken document binding into every later test file.
beforeEach(() => {
  // Snapshot the shared jsdom globals so this file can restore them for
  // later test files (bun runs all files in one process).
  savedGlobals = {
    document: global.document,
    window: global.window,
    HTMLElement: global.HTMLElement,
    HTMLAnchorElement: global.HTMLAnchorElement,
    navigator: global.navigator,
  }
  setupJsdom()
  listResponse = {
    items: [approvedSeller(), pendingApplicant()],
    counts: { total: 2, approved: 1, pending: 1, rejected: 0, banned: 0 },
  }
  globalThis.fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
    const method = init?.method ?? "GET"

    if (url.startsWith("/api/admin/sellers?") || url === "/api/admin/sellers") {
      listQueries.push(url)
      return listEnvelope()
    }

    if (url.includes("/api/admin/seller-applications/") && url.endsWith("/approve")) {
      approvedApplicationIds.push(url)
      return json({ success: true, message: "OK", data: { id: "app" } })
    }

    if (url.includes("/api/admin/seller-applications/") && url.endsWith("/reject")) {
      let reason = ""
      try {
        reason = (JSON.parse(String(init?.body ?? "{}")) as { reason?: string }).reason ?? ""
      } catch {
        reason = ""
      }
      rejectedWith.push({ id: url, reason })
      return json({ success: true, message: "OK", data: { id: "app" } })
    }

    if (url.includes("/api/admin/users/") && url.endsWith("/ban")) {
      let isBanned = false
      try {
        isBanned = (JSON.parse(String(init?.body ?? "{}")) as { isBanned?: boolean }).isBanned ?? false
      } catch {
        isBanned = false
      }
      bans.push({ id: url, isBanned })
      return json({ success: true, message: "OK", data: { id: "user" } })
    }

    throw new Error(`Unexpected fetch in admin sellers test: ${method} ${url}`)
  }) as typeof fetch
})

afterEach(async () => {
  const root = activeRoot
  activeRoot = null
  if (root) {
    await act(async () => {
      root.unmount()
    })
  }
  dom.window.document.body.innerHTML = ""
  globalThis.fetch = realFetch

  // Hand the shared jsdom globals back to whichever file set them last.
  if (savedGlobals) {
    global.document = savedGlobals.document as Document
    global.window = savedGlobals.window as unknown as Window & typeof globalThis
    global.HTMLElement = savedGlobals.HTMLElement as unknown as typeof HTMLElement
    global.HTMLAnchorElement = savedGlobals.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
    global.navigator = savedGlobals.navigator as Navigator
    savedGlobals = null
  }
})

describe("Admin Sellers manager", () => {
  it("renders the combined view with distinct seller and applicant states", async () => {
    const container = await renderManager()
    const content = text(container)

    // Approved seller
    expect(content).toContain("Rahim Ahmed")
    expect(content).toContain("rahim@bechedaw.test")
    expect(content).toContain("Approved seller")
    expect(content).toContain("4")
    // Pending applicant with business name from the joined application
    expect(content).toContain("Nusrat Jahan")
    expect(content).toContain("Pending applicant")
    expect(content).toContain("Gadget Bazaar")
    // Status counts
    expect(content).toContain("Approved sellers")
    expect(content).toContain("Pending applicants")
  })

  it("filters by status through the API when a status tab is clicked", async () => {
    const container = await renderManager()

    const pendingTab = Array.from(container.querySelectorAll("[role='tab']")).find(
      (tab) => (tab.textContent ?? "").includes("Pending applicants"),
    )
    expect(pendingTab !== undefined).toBe(true)

    click(pendingTab!)
    await flush()

    expect(listQueries.length).toBe(2)
    expect(listQueries[1]).toContain("sellerStatus=pending")
  })

  it("approves a pending applicant through the existing application endpoint", async () => {
    const container = await renderManager()

    const approve = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.getAttribute("aria-label") ?? "").includes("Approve Nusrat Jahan"),
    )
    expect(approve !== undefined).toBe(true)

    click(approve!)
    await flush()

    expect(approvedApplicationIds.length).toBe(1)
    expect(approvedApplicationIds[0]).toContain("/api/admin/seller-applications/64b7f0c2f1a2b3c4d5e6f703/approve")
  })

  it("opens the rejection dialog with its reason requirement and closes cleanly", async () => {
    const container = await renderManager()

    const reject = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.getAttribute("aria-label") ?? "").includes("Reject Nusrat Jahan"),
    )
    click(reject!)
    await act(async () => {})

    expect(text(container)).toContain("Reject Seller Application")

    // The reason is mandatory: confirm stays disabled until one is entered
    // (typing itself is covered by the proxy and backend tests, because
    // jsdom cannot drive React controlled inputs).
    const confirm = findButton(container, "Confirm Reject")
    expect(confirm?.disabled).toBe(true)
    expect(rejectedWith.length).toBe(0)

    click(findButton(container, "Cancel")!)
    await act(async () => {})

    expect(text(container).includes("Reject Seller Application")).toBe(false)
    expect(rejectedWith.length).toBe(0)
  })

  it("bans an approved seller through the existing user endpoint after confirmation", async () => {
    const container = await renderManager()

    const ban = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.getAttribute("aria-label") ?? "").includes("Ban Rahim Ahmed"),
    )
    expect(ban !== undefined).toBe(true)

    click(ban!)
    await act(async () => {})

    expect(text(container)).toContain("Ban Seller")
    expect(text(container)).toContain("4 listings") // existing orders stay intact

    click(findButton(container, "Confirm Ban")!)
    await flush()

    expect(bans.length).toBe(1)
    expect(bans[0].isBanned).toBe(true)
    expect(bans[0].id).toContain("/api/admin/users/64b7f0c2f1a2b3c4d5e6f701/ban")
  })

  it("shows the empty state when nothing matches", async () => {
    listResponse = {
      items: [],
      counts: { total: 0, approved: 0, pending: 0, rejected: 0, banned: 0 },
    }
    const container = await renderManager()

    expect(text(container)).toContain("No sellers or applicants yet")
  })
})
