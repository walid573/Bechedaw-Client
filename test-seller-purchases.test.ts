/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect, mock } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"

/**
 * Seller "My Purchases" page.
 *
 * It reuses the buyer order API, so these tests mock `listBuyerOrders` and
 * check the loading, empty, populated, paginated and error states.
 */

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
  global.HTMLAnchorElement = dom.window.HTMLAnchorElement
  globalThis.HTMLAnchorElement =
    dom.window.HTMLAnchorElement as unknown as typeof HTMLAnchorElement
  global.navigator = dom.window.navigator
  globalThis.navigator = dom.window.navigator
  ;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
    true
}

setupJsdom()

type BuyerOrderRow = {
  id: string
  orderNumber: string
  status: "pending" | "paid" | "delivered" | "failed" | "cancelled"
  amount: number
  currency: string
  paymentId: string | null
  placedAt: string
  paidAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  listing: {
    id: string
    title: string
    category: string | null
    image: string
    imageAlt: string
    publicId: string | null
  }
  seller: { id: string; name: string }
}

type ListResult = {
  status: number
  body: {
    success: boolean
    message: string
    data: BuyerOrderRow[]
    meta?: Record<string, unknown>
  }
}

let orderCalls: Array<{ status?: string; page?: number; limit?: number }> = []
let listImpl: (options?: {
  status?: string
  page?: number
  limit?: number
}) => Promise<ListResult> = async () => ({
  status: 200,
  body: {
    success: true,
    message: "Buyer orders loaded",
    data: [],
    meta: { page: 1, limit: 10, total: 0, totalPages: 1, hasNext: false },
  },
})

function row(overrides: Partial<BuyerOrderRow> = {}): BuyerOrderRow {
  return {
    id: "64b7f0c2f1a2b3c4d5e6f701",
    orderNumber: "ORD-8421",
    status: "paid",
    amount: 18900,
    currency: "BDT",
    paymentId: null,
    placedAt: "2026-12-20T10:00:00.000Z",
    paidAt: "2026-12-20T10:05:00.000Z",
    deliveredAt: null,
    cancelledAt: null,
    listing: {
      id: "64b7f0c2f1a2b3c4d5e6f702",
      title: "Sony WH-1000XM4 Wireless",
      category: "Electronics",
      image: "/listing-headphones.jpg",
      imageAlt: "Wireless headphones",
      publicId: "64b7f0c2f1a2b3c4d5e6f702",
    },
    seller: { id: "64b7f0c2f1a2b3c4d5e6f703", name: "Rahim Ahmed" },
    ...overrides,
  }
}

let activeRoot: Root | null = null

async function renderPurchases(): Promise<HTMLElement> {
  orderCalls = []
  mock.module("@/lib/api/buyer", () => ({
    listBuyerOrders: async (options?: {
      status?: string
      page?: number
      limit?: number
    }) => {
      orderCalls.push(options ?? {})
      return listImpl(options)
    },
  }))

  const { SellerPurchases } = await import("./src/components/dashboard/seller-purchases")

  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)
  const root = createRoot(container)
  activeRoot = root
  await act(async () => {
    root.render(React.createElement(SellerPurchases))
  })
  return container
}

function text(container: HTMLElement): string {
  return container.textContent ?? ""
}

beforeEach(() => {
  setupJsdom()
  listImpl = async () => ({
    status: 200,
    body: {
      success: true,
      message: "Buyer orders loaded",
      data: [],
      meta: { page: 1, limit: 10, total: 0, totalPages: 1, hasNext: false },
    },
  })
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
})

describe("Seller My Purchases", () => {
  it("calls the buyer order API and shows an empty state when there are none", async () => {
    const container = await renderPurchases()

    expect(orderCalls.length).toBe(1)
    expect(orderCalls[0].page).toBe(1)
    expect(orderCalls[0].limit).toBe(10)
    expect(orderCalls[0].status).toBeUndefined()

    const content = text(container)
    expect(content).toContain("My Purchases")
    expect(content).toContain("You haven't bought anything yet")
    // The empty state links to browse listings and explains the separation
    // from orders received as a seller.
    expect(content).toContain("Orders received on your own listings")
    const links = Array.from(container.querySelectorAll("a")).map((link) =>
      link.getAttribute("href"),
    )
    expect(links).toContain("/browse")
    expect(links).toContain("/dashboard/seller/orders")
  })

  it("lists purchases with listing, seller, amount, status and pagination", async () => {
    listImpl = async () => ({
      status: 200,
      body: {
        success: true,
        message: "Buyer orders loaded",
        data: [row(), row({ id: "64b7f0c2f1a2b3c4d5e6f709", orderNumber: "ORD-9001", status: "pending", amount: 6500 })],
        meta: { page: 1, limit: 10, total: 12, totalPages: 2, hasNext: true },
      },
    })

    const container = await renderPurchases()
    const content = text(container)

    expect(content).toContain("ORD-8421")
    expect(content).toContain("Sony WH-1000XM4 Wireless")
    expect(content).toContain("Rahim Ahmed")
    expect(content).toContain("ORD-9001")
    expect(content).toContain("Complete payment")
    expect(content).toContain("Page 1 of 2")
    expect(content).toContain("12 purchases")

    const buttons = Array.from(container.querySelectorAll("button"))
    const prev = buttons.find((button) => (button.textContent ?? "").includes("Prev"))
    const next = buttons.find((button) => (button.textContent ?? "").includes("Next"))
    expect(prev?.disabled).toBe(true)
    expect(next?.disabled).toBe(false)

    // Paging forward requests page 2 from the API.
    await act(async () => {
      next?.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
    })
    expect(orderCalls.length).toBe(2)
    expect(orderCalls[1].page).toBe(2)
    expect(orderCalls[1].limit).toBe(10)
  })

  it("filters by status through the API instead of filtering in the browser", async () => {
    const container = await renderPurchases()

    const paidTab = Array.from(container.querySelectorAll("[role='tab']")).find(
      (tab) => (tab.textContent ?? "").trim() === "Paid",
    )
    expect(paidTab !== undefined).toBe(true)

    await act(async () => {
      paidTab?.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
    })

    expect(orderCalls.length).toBe(2)
    expect(orderCalls[1].status).toBe("paid")
    expect(orderCalls[1].page).toBe(1)
  })

  it("shows an error state with a retry that recovers", async () => {
    listImpl = async () => ({
      status: 502,
      body: {
        success: false,
        message: "We couldn't reach the Bechedaw server.",
        data: [],
      },
    })

    const container = await renderPurchases()
    expect(text(container)).toContain("Couldn't load your purchases")
    expect(text(container)).toContain("We couldn't reach the Bechedaw server.")

    listImpl = async () => ({
      status: 200,
      body: {
        success: true,
        message: "Buyer orders loaded",
        data: [row()],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1, hasNext: false },
      },
    })

    const retry = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("Retry"),
    )
    expect(retry !== undefined).toBe(true)

    await act(async () => {
      retry?.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
    })

    expect(orderCalls.length).toBe(2)
    expect(text(container)).toContain("ORD-8421")
  })
})
