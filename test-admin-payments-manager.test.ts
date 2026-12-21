/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import type { Root } from "react-dom/client"

/**
 * Admin Payments manager.
 *
 * Same fetch-stub strategy as the other dashboard manager tests. The manager
 * now loads live data from `/api/admin/payments` (server-side filtering,
 * sorting, pagination and KPI counts). Filters are buttons/selects driven by
 * raw DOM events; no controlled-input typing is required.
 */

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  url: "http://localhost",
})

function setupJsdom(): void {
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

// react-dom computes DOM feature detection (canUseDOM / isInputEventSupported)
// once when it is first imported. Import it only after this file's jsdom
// globals exist so running this test first in a shared process cannot disable
// input events for other jsdom test files.
setupJsdom()
const { createRoot } = await import("react-dom/client")

const realFetch = globalThis.fetch

interface PaymentItem {
  id: string
  paymentId: string
  status: string
  provider: string
  amount: number
  currency: string
  transactionId: string | null
  createdAt: string
  paidAt: string | null
  failedAt: string | null
  expiresAt: string | null
  requiresManualReview: boolean
  manualReviewReason: string | null
  order: { orderNumber: string; orderStatus: string } | null
  listing: { title: string; image: string; price: number } | null
  buyer: { id: string; name: string; email: string } | null
}

let items: PaymentItem[] = []
let listQueries: string[] = []
let failList = false

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function paymentItem(overrides: Partial<PaymentItem> = {}): PaymentItem {
  return {
    id: "64b7f0c2f1a2b3c4d5e6f801",
    paymentId: "PAY-9051042A1B2C3D4E",
    status: "paid",
    provider: "Stripe",
    amount: 45000,
    currency: "BDT",
    transactionId: "pi_qapay_1",
    createdAt: "2026-12-20T10:00:00.000Z",
    paidAt: "2026-12-20T10:05:00.000Z",
    failedAt: null,
    expiresAt: null,
    requiresManualReview: false,
    manualReviewReason: null,
    order: { orderNumber: "ORD-8421", orderStatus: "paid" },
    listing: {
      title: "Sony WH-1000XM4 Wireless",
      image: "/listing-headphones.jpg",
      price: 45000,
    },
    buyer: { id: "64b7f0c2f1a2b3c4d5e6f802", name: "Tasnim Rahman", email: "buyer@bechedaw.com" },
    ...overrides,
  }
}

function listEnvelope(overrides: Partial<{ items: PaymentItem[]; counts: Record<string, unknown> }> = {}) {
  const rows = overrides.items ?? items
  return json({
    success: true,
    message: "OK",
    data: rows,
    meta: {
      page: 1,
      limit: 6,
      total: rows.length,
      totalPages: 1,
      hasNext: false,
      counts: overrides.counts ?? {
        total: rows.length,
        pending: 0,
        paid: rows.length,
        failed: 0,
        expired: 0,
        refunded: 0,
        requiresManualReview: 0,
        totals: { all: 45000 * rows.length, paid: 45000 * rows.length, pending: 0, failed: 0 },
      },
    },
  })
}

let activeRoot: Root | null = null

async function renderManager(): Promise<HTMLElement> {
  listQueries = []
  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  const { AdminPaymentsManager } = await import(
    "./src/components/dashboard/admin-payments-manager"
  )
  await act(async () => {
    root.render(React.createElement(AdminPaymentsManager))
  })
  return container
}

function text(container: HTMLElement): string {
  return container.textContent ?? ""
}

function click(element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
}

function findButton(container: HTMLElement, label: string): HTMLButtonElement | undefined {
  return Array.from(container.querySelectorAll("button")).find((button) =>
    (button.textContent ?? "").includes(label),
  )
}

async function flush(extraMs = 350) {
  // The manager debounces its load with a 250 ms timer.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, extraMs))
  })
}

let savedGlobals: Record<string, unknown> | null = null
beforeEach(() => {
  savedGlobals = {
    document: global.document,
    window: global.window,
    HTMLElement: global.HTMLElement,
    HTMLAnchorElement: global.HTMLAnchorElement,
    navigator: global.navigator,
    IS_REACT_ACT_ENVIRONMENT: (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean })
      .IS_REACT_ACT_ENVIRONMENT,
  }
  setupJsdom()
  failList = false
  items = [paymentItem()]
  globalThis.fetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> => {
    const url =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url
    const method = init?.method ?? "GET"

    if (url.startsWith("/api/admin/payments")) {
      if (failList) throw new Error("Backend unreachable")
      listQueries.push(url)
      // Manual-review queue fetches carry requiresManualReview=true.
      if (url.includes("requiresManualReview=true")) {
        return listEnvelope({ items: [] })
      }
      return listEnvelope()
    }

    throw new Error(`Unexpected fetch in admin payments test: ${method} ${url}`)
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
  ;(globalThis as unknown as { fetch?: unknown }).fetch = realFetch as unknown
  if (savedGlobals) {
    global.document = savedGlobals.document as typeof global.document
    globalThis.document = savedGlobals.document as typeof document
    global.window = savedGlobals.window as unknown as Window & typeof globalThis
    globalThis.window = savedGlobals.window as unknown as Window & typeof globalThis
    global.HTMLElement = savedGlobals.HTMLElement as unknown as typeof HTMLElement
    globalThis.HTMLElement = savedGlobals.HTMLElement as unknown as typeof HTMLElement
    global.HTMLAnchorElement = savedGlobals.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
    globalThis.HTMLAnchorElement =
      savedGlobals.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
    global.navigator = savedGlobals.navigator as typeof navigator
    globalThis.navigator = savedGlobals.navigator as typeof navigator
    ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
      savedGlobals.IS_REACT_ACT_ENVIRONMENT as boolean | undefined
  }
})

describe("admin payments live data", () => {
  it("renders KPI cards from the backend counts and amount totals", async () => {
    const container = await renderManager()
    await flush()

    expect(text(container)).toContain("Total Transactions")
    expect(text(container)).toContain("Successful Payments")
    expect(text(container)).toContain("45,000") // amount formatting from totals
    expect(listQueries.some((q) => q.startsWith("/api/admin/payments?"))).toBe(true)
    expect(text(container).includes("Illustrative")).toBe(false)
    expect(text(container).includes("Sample")).toBe(false)
  })

  it("sends status filters to the backend as query params", async () => {
    const container = await renderManager()
    await flush()

    const paidTab = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("Paid"),
    )
    expect(paidTab).toBeDefined()
    click(paidTab!)
    await flush()

    const listCall = listQueries.find((q) => q.includes("status=paid"))
    expect(listCall).toBeDefined()
  })

  it("fetches the manual-review queue separately", async () => {
    await renderManager()
    await flush()

    const reviewCall = listQueries.find((q) => q.includes("requiresManualReview=true"))
    expect(reviewCall).toBeDefined()
  })

  it("shows the empty state when no payments exist", async () => {
    items = []
    const container = await renderManager()
    await flush()

    expect(text(container)).toContain("No payments yet")
    expect(text(container)).toContain("Payments will appear here once buyers start checking out.")
  })

  it("shows an error with retry when the backend fails", async () => {
    failList = true
    const container = await renderManager()
    await flush()

    expect(text(container)).toContain("Could not load payments")

    // Recovery: a successful retry re-renders the live table.
    failList = false
    const retry = findButton(container, "Retry")
    expect(retry).toBeDefined()
    click(retry!)
    await flush()
    expect(text(container)).toContain("PAY-9051042A1B2C3D4E")
  })
})
