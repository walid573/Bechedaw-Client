import { describe, it, expect, mock, beforeEach } from "bun:test"

/**
 * Proxies for admin review moderation:
 *   GET /api/admin/reviews, DELETE /api/admin/reviews/[id]
 *
 * The moderation reason is mandatory end to end: the proxy refuses blank or
 * out-of-range reasons before the backend is called, and unknown fields are
 * never forwarded.
 */

let mockBackendRequest: ReturnType<typeof mock>

beforeEach(() => {
  mockBackendRequest = mock()
  mock.module("@/lib/api/server", () => ({
    backendRequest: mockBackendRequest,
  }))
  mock.module("next/server", () => ({
    NextResponse: {
      json: (body: unknown, init?: { status?: number }) => ({
        body,
        status: init?.status,
      }),
    },
  }))
})

type ProxyResult = {
  body: { success?: boolean; message?: string; error?: { code?: string } }
  status?: number
}

const REVIEW_ID = "64b7f0c2f1a2b3c4d5e6f701"

describe("GET /api/admin/reviews", () => {
  it("forwards rating, search, sort and pagination", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: [] } })

    const { GET } = await import("./src/app/api/admin/reviews/route")
    const request = new Request(
      "http://localhost:3000/api/admin/reviews?rating=2&search=abuse&sort=rating_asc&page=3&limit=5",
    )

    const res = (await GET(request)) as ProxyResult

    const [path] = mockBackendRequest.mock.calls[0] as unknown as [string]
    expect(path).toBe("/api/v1/admin/reviews?search=abuse&rating=2&sort=rating_asc&page=3&limit=5")
    expect(res.status).toBe(200)
  })

  it("drops empty rating filters", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: [] } })

    const { GET } = await import("./src/app/api/admin/reviews/route")
    await GET(new Request("http://localhost:3000/api/admin/reviews?rating=&page=1&limit=10"))

    const [path] = mockBackendRequest.mock.calls[0] as unknown as [string]
    expect(path).toBe("/api/v1/admin/reviews?page=1&limit=10")
  })
})

describe("DELETE /api/admin/reviews/[id]", () => {
  it("forwards the reason and nothing else", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 200,
      body: {
        success: true,
        data: { id: REVIEW_ID, orderId: "64b7f0c2f1a2b3c4d5e6f702", notified: { seller: true, reviewer: true } },
      },
    })

    const { DELETE } = await import("./src/app/api/admin/reviews/[id]/route")
    const res = (await DELETE(
      new Request(`http://localhost:3000/api/admin/reviews/${REVIEW_ID}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: "Abusive language", moderatorId: "x" }),
      }),
      { params: Promise.resolve({ id: REVIEW_ID }) },
    )) as ProxyResult

    const [path, init] = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: Record<string, unknown> },
    ]
    expect(path).toBe(`/api/v1/admin/reviews/${REVIEW_ID}`)
    expect(init?.method).toBe("DELETE")
    expect(init?.body).toEqual({ reason: "Abusive language" })
    expect(init?.body?.moderatorId).toBeUndefined()
    expect(res.status).toBe(200)
  })

  it("rejects a missing reason without calling the backend", async () => {
    const { DELETE } = await import("./src/app/api/admin/reviews/[id]/route")
    const res = (await DELETE(
      new Request(`http://localhost:3000/api/admin/reviews/${REVIEW_ID}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: REVIEW_ID }) },
    )) as ProxyResult

    expect(res.status).toBe(400)
    expect(res.body.error?.code).toBe("VALIDATION_ERROR")
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects a reason shorter than 3 characters", async () => {
    const { DELETE } = await import("./src/app/api/admin/reviews/[id]/route")
    const res = (await DELETE(
      new Request(`http://localhost:3000/api/admin/reviews/${REVIEW_ID}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: "no" }),
      }),
      { params: Promise.resolve({ id: REVIEW_ID }) },
    )) as ProxyResult

    expect(res.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects a reason longer than 500 characters", async () => {
    const { DELETE } = await import("./src/app/api/admin/reviews/[id]/route")
    const res = (await DELETE(
      new Request(`http://localhost:3000/api/admin/reviews/${REVIEW_ID}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: "x".repeat(501) }),
      }),
      { params: Promise.resolve({ id: REVIEW_ID }) },
    )) as ProxyResult

    expect(res.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects an invalid review id", async () => {
    const { DELETE } = await import("./src/app/api/admin/reviews/[id]/route")
    const res = (await DELETE(
      new Request("http://localhost:3000/api/admin/reviews/nope", {
        method: "DELETE",
        body: JSON.stringify({ reason: "Valid reason" }),
      }),
      { params: Promise.resolve({ id: "nope" }) },
    )) as ProxyResult

    expect(res.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("preserves the backend 404 for an already-removed review", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 404,
      body: { success: false, message: "Review", error: { code: "NOT_FOUND" } },
    })

    const { DELETE } = await import("./src/app/api/admin/reviews/[id]/route")
    const res = (await DELETE(
      new Request(`http://localhost:3000/api/admin/reviews/${REVIEW_ID}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: "Valid reason" }),
      }),
      { params: Promise.resolve({ id: REVIEW_ID }) },
    )) as ProxyResult

    expect(res.status).toBe(404)
  })
})
