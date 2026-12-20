import { describe, it, expect, mock, beforeEach } from "bun:test"

let mockFetch: ReturnType<typeof mock>
let mockNextResponse: {
  json: ReturnType<typeof mock>
}

beforeEach(() => {
  mockFetch = mock()
  mockNextResponse = {
    json: mock((body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status,
    })),
  }

  mock.module("next/server", () => ({
    NextResponse: mockNextResponse,
  }))
  ;(globalThis as unknown as { fetch?: unknown }).fetch = mockFetch as unknown
})

describe("GET /api/categories", () => {
  it("returns real category IDs and names from the backend", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: mock(async () => ({
        success: true,
        message: "Categories retrieved",
        data: [
          { id: "cat-electronics", name: "Electronics" },
          { id: "cat-fashion", name: "Fashion & Clothing" },
        ],
      })),
    })

    const { GET } = await import("./src/app/api/categories/route")

    const res = await GET()

    expect(mockFetch.mock.calls.length).toBe(1)
    const call = mockFetch.mock.calls[0] as unknown as [string]
    const [url] = call
    expect(String(url)).toContain("/api/v1/categories")
    expect(res.status).toBe(200)
    const body = res.body as { success?: boolean; data?: unknown }
    expect(body.success).toBe(true)
    expect(body.data).toEqual([
      { id: "cat-electronics", name: "Electronics" },
      { id: "cat-fashion", name: "Fashion & Clothing" },
    ])
  })

  it("preserves backend error status codes", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: mock(async () => ({
        success: false,
        message: "Internal server error",
        error: { code: "INTERNAL_ERROR" },
      })),
    })

    const { GET } = await import("./src/app/api/categories/route")

    const res = await GET()
    expect(res.status).toBe(500)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe("INTERNAL_ERROR")
  })

  it("handles network errors gracefully", async () => {
    mockFetch.mockRejectedValue(new Error("ECONNREFUSED"))

    const { GET } = await import("./src/app/api/categories/route")

    const res = await GET()
    expect(res.status).toBe(502)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe("NETWORK_ERROR")
  })
})
