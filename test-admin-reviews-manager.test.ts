/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import type { Root } from "react-dom/client"

/**
 * Admin Reviews manager.
 *
 * Same fetch-stub strategy as the avatar integration tests. Rating filters
 * are buttons (no controlled-input typing needed) and the moderation reason
 * is guarded by a disabled confirm button until a reason is entered.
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

interface ReviewItem {
  id: string
  rating: number
  comment: string
  createdAt: string
  reviewer: { id: string; name: string; email: string } | null
  seller: { id: string; name: string } | null
  listing: { id: string; title: string; image: string | null } | null
  order: { id: string; orderNumber: string; status: string } | null
}

let listResponse: {
  items: ReviewItem[]
  counts: {
    total: number
    rating1: number
    rating2: number
    rating3: number
    rating4: number
    rating5: number
  }
} = {
  items: [],
  counts: { total: 0, rating1: 0, rating2: 0, rating3: 0, rating4: 0, rating5: 0 },
}
let listQueries: string[] = []
let removedWith: Array<{ url: string; reason: string }> = []
let failList = false

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function reviewItem(overrides: Partial<ReviewItem> = {}): ReviewItem {
  return {
    id: "64b7f0c2f1a2b3c4d5e6f701",
    rating: 2,
    comment: "Packaging was damaged on arrival.",
    createdAt: "2026-12-20T10:00:00.000Z",
    reviewer: { id: "64b7f0c2f1a2b3c4d5e6f702", name: "Tasnim Rahman", email: "buyer@bechedaw.com" },
    seller: { id: "64b7f0c2f1a2b3c4d5e6f703", name: "Rahim Ahmed" },
    listing: {
      id: "64b7f0c2f1a2b3c4d5e6f704",
      title: "Sony WH-1000XM4 Wireless",
      image: "/listing-headphones.jpg",
    },
    order: { id: "64b7f0c2f1a2b3c4d5e6f705", orderNumber: "ORD-8421", status: "delivered" },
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
  removedWith = []
  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  const { AdminReviewsManager } = await import(
    "./src/components/dashboard/admin-reviews-manager"
  )
  await act(async () => {
    root.render(React.createElement(AdminReviewsManager))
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
  failList = false
  listResponse = {
    items: [reviewItem()],
    counts: { total: 1, rating1: 0, rating2: 1, rating3: 0, rating4: 0, rating5: 0 },
  }
  globalThis.fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
    const method = init?.method ?? "GET"

    if (url.startsWith("/api/admin/reviews?") || url === "/api/admin/reviews") {
      if (failList) throw new Error("Backend unreachable")
      listQueries.push(url)
      return listEnvelope()
    }

    if (url.startsWith("/api/admin/reviews/")) {
      let reason = ""
      try {
        const parsed = JSON.parse(String(init?.body ?? "{}")) as { reason?: string }
        reason = parsed.reason ?? ""
      } catch {
        reason = ""
      }
      removedWith.push({ url, reason })
      return json({
        success: true,
        message: "OK",
        data: { id: "removed", orderId: "64b7f0c2f1a2b3c4d5e6f705", notified: { seller: true, reviewer: true } },
      })
    }

    throw new Error(`Unexpected fetch in admin reviews test: ${method} ${url}`)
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

describe("Admin Reviews manager", () => {
  it("renders reviews with reviewer, seller, listing, order context and counts", async () => {
    const container = await renderManager()
    const content = text(container)

    expect(content).toContain("Sony WH-1000XM4 Wireless")
    expect(content).toContain("Packaging was damaged on arrival.")
    expect(content).toContain("Tasnim Rahman")
    expect(content).toContain("buyer@bechedaw.com")
    expect(content).toContain("Rahim Ahmed")
    expect(content).toContain("ORD-8421")
    expect(content).toContain("delivered")
    expect(content).toContain("2 stars")
    expect(container.querySelector("[aria-label='Rated 2 out of 5']") !== null).toBe(true)
  })

  it("filters by rating through the API when a rating tab is clicked", async () => {
    const container = await renderManager()

    const fiveStarTab = Array.from(container.querySelectorAll("[role='tab']")).find(
      (tab) => (tab.textContent ?? "").trim().startsWith("5 stars"),
    )
    expect(fiveStarTab !== undefined).toBe(true)

    click(fiveStarTab!)
    await flush()

    expect(listQueries.length).toBe(2)
    expect(listQueries[1]).toContain("rating=5")
  })

  it("shows an error state with retry when the backend fails", async () => {
    failList = true
    const container = await renderManager()

    expect(text(container)).toContain("Backend unreachable")
    const retry = findButton(container, "Retry")
    expect(retry !== undefined).toBe(true)

    failList = false
    click(retry!)
    await flush()

    expect(text(container)).toContain("Sony WH-1000XM4 Wireless")
  })

  it("shows the empty state when no reviews match", async () => {
    listResponse = {
      items: [],
      counts: { total: 0, rating1: 0, rating2: 0, rating3: 0, rating4: 0, rating5: 0 },
    }
    const container = await renderManager()

    expect(text(container)).toContain("No reviews yet")
  })

  it("opens the removal dialog with its safety rails and closes cleanly", async () => {
    const container = await renderManager()

    click(findButton(container, "Remove")!)
    await act(async () => {})

    const content = text(container)
    expect(content).toContain("Remove Review")
    // The dialog explains the notification and the re-review consequence.
    expect(content).toContain("delivered order eligible for another review")
    expect(content).toContain("Moderation reason")

    // The reason is mandatory: confirm stays disabled until one is entered
    // (typing itself is covered by the proxy and backend tests, because
    // jsdom cannot drive React controlled inputs).
    const confirm = findButton(container, "Confirm Remove")
    expect(confirm?.disabled).toBe(true)
    expect(removedWith.length).toBe(0)

    click(findButton(container, "Cancel")!)
    await act(async () => {})

    expect(text(container).includes("Remove Review")).toBe(false)
    expect(removedWith.length).toBe(0)
  })
})
