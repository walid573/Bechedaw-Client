import { describe, it, expect, mock, beforeEach } from "bun:test"

let mockFetch: ReturnType<typeof mock>
let mockNextResponse: { json: ReturnType<typeof mock> }

function jsonResponse(status: number, body: unknown, ok?: boolean) {
  return {
    ok: ok ?? (status >= 200 && status < 300),
    status,
    json: mock(async () => body),
  }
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

const SELLER_ID = "6b25301069dfe59362a68e9c"

describe("GET /api/sellers/[sellerId]/profile proxy", () => {
  it("forwards only page, limit and sort to the public backend endpoint", async () => {
    const envelope = {
      success: true,
      message: "Seller profile loaded",
      data: { seller: { id: SELLER_ID, name: "Rafi Ahmed" }, listings: [] },
      meta: { page: 2, limit: 2, total: 6, totalPages: 3, hasNext: true },
    }
    mockFetch.mockResolvedValue(jsonResponse(200, envelope))

    const { GET } = await import("./src/app/api/sellers/[sellerId]/profile/route")
    const res = await GET(
      new Request(
        `http://localhost:3000/api/sellers/${SELLER_ID}/profile?page=2&limit=2&sort=price_asc&email=secret&admin=true`,
      ),
      { params: Promise.resolve({ sellerId: SELLER_ID }) },
    )

    expect(mockFetch.mock.calls.length).toBe(1)
    const [url, init] = mockFetch.mock.calls[0] as unknown as [
      string,
      RequestInit & { cache?: string },
    ]
    expect(url).toBe(
      `http://localhost:5000/api/v1/sellers/${SELLER_ID}/profile?page=2&limit=2&sort=price_asc`,
    )
    expect(url.includes("email")).toBe(false)
    expect(url.includes("admin")).toBe(false)
    expect(init.method).toBe("GET")
    expect(init.cache).toBe("no-store")
    expect(res.status).toBe(200)
    expect(res.body).toEqual(envelope)
  })

  it("encodes the seller id path segment", async () => {
    mockFetch.mockResolvedValue(
      jsonResponse(400, {
        success: false,
        message: "Validation failed",
        error: { code: "VALIDATION_ERROR" },
      }),
    )

    const { GET } = await import("./src/app/api/sellers/[sellerId]/profile/route")
    await GET(new Request("http://localhost:3000/api/sellers/a%2Fb/profile"), {
      params: Promise.resolve({ sellerId: "a/b" }),
    })

    const [url] = mockFetch.mock.calls[0] as unknown as [string]
    expect(url).toContain("/api/v1/sellers/a%2Fb/profile")
  })

  it("preserves backend 404 responses for unavailable sellers", async () => {
    const envelope = {
      success: false,
      message: "Seller not found",
      error: { code: "NOT_FOUND" },
    }
    mockFetch.mockResolvedValue(jsonResponse(404, envelope))

    const { GET } = await import("./src/app/api/sellers/[sellerId]/profile/route")
    const res = await GET(
      new Request(`http://localhost:3000/api/sellers/${SELLER_ID}/profile`),
      { params: Promise.resolve({ sellerId: SELLER_ID }) },
    )

    expect(res.status).toBe(404)
    expect(res.body).toEqual(envelope)
  })

  it("preserves backend 400 validation responses", async () => {
    const envelope = {
      success: false,
      message: "Validation failed",
      error: { code: "VALIDATION_ERROR" },
    }
    mockFetch.mockResolvedValue(jsonResponse(400, envelope))

    const { GET } = await import("./src/app/api/sellers/[sellerId]/profile/route")
    const res = await GET(
      new Request("http://localhost:3000/api/sellers/not-an-id/profile"),
      { params: Promise.resolve({ sellerId: "not-an-id" }) },
    )

    expect(res.status).toBe(400)
    expect(res.body).toEqual(envelope)
  })

  it("returns 502 UPSTREAM_ERROR when an ok response is not a valid envelope", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: mock(async () => {
        throw new Error("invalid json")
      }),
    })

    const { GET } = await import("./src/app/api/sellers/[sellerId]/profile/route")
    const res = await GET(
      new Request(`http://localhost:3000/api/sellers/${SELLER_ID}/profile`),
      { params: Promise.resolve({ sellerId: SELLER_ID }) },
    )

    expect(res.status).toBe(502)
    expect((res.body as unknown as { success: boolean }).success).toBe(false)
    expect((res.body as unknown as { error?: { code?: string } }).error?.code).toBe("UPSTREAM_ERROR")
  })

  it("returns 502 NETWORK_ERROR when the backend cannot be reached", async () => {
    mockFetch.mockRejectedValue(new Error("ECONNREFUSED"))

    const { GET } = await import("./src/app/api/sellers/[sellerId]/profile/route")
    const res = await GET(
      new Request(`http://localhost:3000/api/sellers/${SELLER_ID}/profile`),
      { params: Promise.resolve({ sellerId: SELLER_ID }) },
    )

    expect(res.status).toBe(502)
    expect((res.body as unknown as { success: boolean }).success).toBe(false)
    expect((res.body as unknown as { error?: { code?: string } }).error?.code).toBe("NETWORK_ERROR")
  })
})
