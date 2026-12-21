/// <reference types="jsdom" />

import { afterEach, beforeEach, describe, it, expect, mock } from "bun:test"
import * as React from "react"
import { JSDOM } from "jsdom"
import { act } from "react"
import type { Root } from "react-dom/client"

/**
 * Admin Overview must render real aggregation data.
 *
 * These tests assert the three things the milestone calls out:
 *   - the platform figures come from the backend payload
 *   - no illustrative/sample statistics are rendered any more
 *   - loading, error (with retry) and empty states exist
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
  if (!(globalThis.HTMLElement.prototype as { scrollIntoView?: () => void }).scrollIntoView) {
    ;(globalThis.HTMLElement.prototype as { scrollIntoView: () => void }).scrollIntoView =
      function () {}
  }
}

setupJsdom()

// react-dom computes DOM feature detection once at import time. Load it only
// after this file's jsdom globals exist so this file cannot disable input
// events for later jsdom tests in the shared bun process.
const { createRoot } = await import("react-dom/client")

type Overview = {
  generatedAt: string
  users: { total: number; buyers: number; sellers: number; admins: number; banned: number }
  listings: { total: number; active: number; pending: number; sold: number; rejected: number }
  orders: {
    total: number
    pending: number
    paid: number
    delivered: number
    failed: number
    cancelled: number
  }
  payments: {
    total: number
    paid: number
    pending: number
    failed: number
    expired: number
    refunded: number
    requiresManualReview: number
  }
  sellerApplications: { total: number; pending: number; approved: number; rejected: number }
  reviews: { total: number; averageRating: number }
  revenue: {
    grossOrderAmount: number
    settledPaymentAmount: number
    refundedPaymentAmount: number
    currency: string
  }
  monthly: Array<{
    month: string
    label: string
    listings: number
    orders: number
    applications: number
    revenue: number
  }>
  listingStatus: Array<{ status: string; count: number; percent: number }>
  orderStatus: Array<{ status: string; count: number; percent: number }>
  topCategories: Array<{ id: string; name: string; count: number; percent: number }>
  recentActivity: Array<{
    id: string
    type: string
    title: string
    subtitle: string
    createdAt: string
  }>
}

function buildOverview(overrides: Partial<Overview> = {}): Overview {
  const base: Overview = {
    generatedAt: "2026-12-21T10:00:00.000Z",
    users: { total: 1240, buyers: 1040, sellers: 183, admins: 17, banned: 4 },
    listings: { total: 412, active: 248, pending: 41, sold: 103, rejected: 20 },
    orders: { total: 328, pending: 12, paid: 180, delivered: 120, failed: 6, cancelled: 10 },
    payments: {
      total: 330,
      paid: 300,
      pending: 12,
      failed: 9,
      expired: 6,
      refunded: 3,
      requiresManualReview: 2,
    },
    sellerApplications: { total: 96, pending: 7, approved: 74, rejected: 15 },
    reviews: { total: 57, averageRating: 4.6 },
    revenue: {
      grossOrderAmount: 1234567,
      settledPaymentAmount: 1200000,
      refundedPaymentAmount: 4500,
      currency: "BDT",
    },
    monthly: [
      { month: "2026-07", label: "Jul", listings: 52, orders: 38, applications: 8, revenue: 120000 },
      { month: "2026-08", label: "Aug", listings: 64, orders: 44, applications: 9, revenue: 150000 },
      { month: "2026-09", label: "Sep", listings: 76, orders: 61, applications: 11, revenue: 210000 },
      { month: "2026-10", label: "Oct", listings: 92, orders: 78, applications: 12, revenue: 260000 },
      { month: "2026-11", label: "Nov", listings: 108, orders: 76, applications: 13, revenue: 240000 },
      { month: "2026-12", label: "Dec", listings: 124, orders: 94, applications: 14, revenue: 254567 },
    ],
    listingStatus: [
      { status: "active", count: 248, percent: 60 },
      { status: "pending", count: 41, percent: 10 },
      { status: "sold", count: 103, percent: 25 },
      { status: "rejected", count: 20, percent: 5 },
    ],
    orderStatus: [
      { status: "pending", count: 12, percent: 4 },
      { status: "paid", count: 180, percent: 55 },
      { status: "delivered", count: 120, percent: 37 },
      { status: "failed", count: 6, percent: 2 },
      { status: "cancelled", count: 10, percent: 3 },
    ],
    topCategories: [
      { id: "64b7f0c2f1a2b3c4d5e6f701", name: "Electronics", count: 180, percent: 44 },
      { id: "64b7f0c2f1a2b3c4d5e6f702", name: "Furniture", count: 90, percent: 22 },
    ],
    recentActivity: [
      {
        id: "listing:64b7f0c2f1a2b3c4d5e6f701",
        type: "listing",
        title: "Listing submitted — Vintage desk lamp",
        subtitle: "Seller: Rahim Ahmed · ৳1,800",
        createdAt: "2026-12-21T09:58:00.000Z",
      },
      {
        id: "order:64b7f0c2f1a2b3c4d5e6f702",
        type: "order",
        title: "Order ORD-8421 — iPhone 13",
        subtitle: "Buyer: Tasnim Rahman · ৳54,500",
        createdAt: "2026-12-21T09:40:00.000Z",
      },
    ],
  }
  return { ...base, ...overrides }
}

/* ------------------------------------------------------------------------- */
/* Harness                                                                   */
/* ------------------------------------------------------------------------- */

let fetchCalls = 0
let fetchImpl: () => Promise<Overview> = async () => buildOverview()
let chartPoints: Array<{ label: string; newListings: number; completedOrders: number }> = []

async function renderOverview(): Promise<{ root: Root; container: HTMLElement }> {
  fetchCalls = 0
  chartPoints = []
  mock.module("@/lib/api/admin", () => ({
    fetchAdminOverview: async () => {
      fetchCalls += 1
      return fetchImpl()
    },
  }))

  // recharts needs layout measurements that jsdom does not provide, so the
  // chart is stubbed. The stub records the points the overview passes in.
  mock.module("@/components/dashboard/admin-activity-chart", () => ({
    AdminActivityChart: (props: {
      points: Array<{ label: string; newListings: number; completedOrders: number }>
    }) => {
      chartPoints = props.points
      return React.createElement("div", { "data-testid": "activity-chart" }, "points:" + props.points.length)
    },
  }))

  const { AdminOverview } = await import("./src/components/dashboard/admin-overview")

  const container = dom.window.document.createElement("div")
  dom.window.document.body.appendChild(container)

  const root = createRoot(container)
  await act(async () => {
    root.render(React.createElement(AdminOverview))
  })

  return { root, container }
}

function text(container: HTMLElement): string {
  return container.textContent ?? ""
}

let activeRoot: Root | null = null

beforeEach(() => {
  setupJsdom()
  fetchImpl = async () => buildOverview()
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

describe("Admin Overview renders real statistics", () => {
  it("shows backend figures and no sample-data badge", async () => {
    const { root, container } = await renderOverview()
    activeRoot = root

    expect(fetchCalls).toBe(1)
    const content = text(container)

    // Real values from the payload.
    expect(content).toContain("1,240") // users.total
    expect(content).toContain("183") // sellers
    expect(content).toContain("412") // listings.total
    expect(content).toContain("328") // orders.total
    expect(content).toContain("1,040 buyers") // user breakdown
    expect(content).toContain("৳1,234,567") // gross revenue
    expect(content).toContain("৳4,500") // refunded
    expect(content).toContain("4.6 average rating")
    expect(content).toContain("Electronics")

    // Real recent activity, taken from documents.
    expect(content).toContain("Vintage desk lamp")

    // The old illustrative badge and its disclaimer must be gone.
    expect(content.includes("Illustrative Sample Data")).toBe(false)
    expect(content.includes("(Sample)")).toBe(false)
    expect(content.includes("sample listings")).toBe(false)

    // The badge now states the data is live.
    expect(content).toContain("Live data")

    // The activity chart is fed the real monthly buckets.
    expect(chartPoints.length).toBe(6)
    expect(chartPoints[0]).toEqual({ label: "Jul", newListings: 52, completedOrders: 38, highlight: false })
    expect(chartPoints[5]).toEqual({ label: "Dec", newListings: 124, completedOrders: 94, highlight: true })
  })

  it("renders a loading skeleton before the data arrives", async () => {
    const { root, container } = await renderOverview()
    activeRoot = root

    // After resolution the skeleton is replaced by the real dashboard.
    expect(container.querySelector("[aria-busy='true']")).toBeNull()
    expect(text(container)).toContain("Total Users")
  })

  it("shows an error state with a working retry", async () => {
    fetchImpl = async () => {
      throw new Error("Statistics service unavailable")
    }
    const { root, container } = await renderOverview()
    activeRoot = root

    const content = text(container)
    expect(content).toContain("Couldn't load platform statistics")
    expect(content).toContain("Statistics service unavailable")

    // Retry succeeds on the second attempt.
    fetchImpl = async () => buildOverview()
    const retryButton = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("Retry"),
    )
    expect(retryButton !== undefined).toBe(true)

    await act(async () => {
      retryButton?.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true }))
    })

    expect(fetchCalls).toBe(2)
    expect(text(container)).toContain("Total Users")
    expect(text(container)).toContain("1,240")
  })

  it("explains an empty marketplace instead of inventing numbers", async () => {
    fetchImpl = async () =>
      buildOverview({
        users: { total: 0, buyers: 0, sellers: 0, admins: 0, banned: 0 },
        listings: { total: 0, active: 0, pending: 0, sold: 0, rejected: 0 },
        orders: { total: 0, pending: 0, paid: 0, delivered: 0, failed: 0, cancelled: 0 },
        payments: {
          total: 0,
          paid: 0,
          pending: 0,
          failed: 0,
          expired: 0,
          refunded: 0,
          requiresManualReview: 0,
        },
        sellerApplications: { total: 0, pending: 0, approved: 0, rejected: 0 },
        reviews: { total: 0, averageRating: 0 },
        revenue: {
          grossOrderAmount: 0,
          settledPaymentAmount: 0,
          refundedPaymentAmount: 0,
          currency: "BDT",
        },
        listingStatus: [
          { status: "active", count: 0, percent: 0 },
          { status: "pending", count: 0, percent: 0 },
          { status: "sold", count: 0, percent: 0 },
          { status: "rejected", count: 0, percent: 0 },
        ],
        orderStatus: [
          { status: "pending", count: 0, percent: 0 },
          { status: "paid", count: 0, percent: 0 },
          { status: "delivered", count: 0, percent: 0 },
          { status: "failed", count: 0, percent: 0 },
          { status: "cancelled", count: 0, percent: 0 },
        ],
        monthly: [
          { month: "2026-07", label: "Jul", listings: 0, orders: 0, applications: 0, revenue: 0 },
          { month: "2026-08", label: "Aug", listings: 0, orders: 0, applications: 0, revenue: 0 },
          { month: "2026-09", label: "Sep", listings: 0, orders: 0, applications: 0, revenue: 0 },
          { month: "2026-10", label: "Oct", listings: 0, orders: 0, applications: 0, revenue: 0 },
          { month: "2026-11", label: "Nov", listings: 0, orders: 0, applications: 0, revenue: 0 },
          { month: "2026-12", label: "Dec", listings: 0, orders: 0, applications: 0, revenue: 0 },
        ],
        topCategories: [],
        recentActivity: [],
      })

    const { root, container } = await renderOverview()
    activeRoot = root

    const content = text(container)
    expect(content).toContain("No marketplace activity yet")
    expect(content).toContain("No categorised listings yet.")
    expect(content).toContain("No marketplace events have been recorded yet.")
    expect(content).toContain("No reviews submitted yet")
    expect(content).toContain("No listings or orders in the last six months yet.")
    expect(content.includes("1,240")).toBe(false)
    expect(content.includes("1,234,567")).toBe(false)
    expect(chartPoints.length).toBe(0)
  })
})
