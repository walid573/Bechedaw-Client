import { describe, it, expect, mock, beforeEach } from "bun:test"

/**
 * Proxy for the combined admin seller view (GET /api/admin/sellers).
 *
 * The route is deliberately read-only: approval/rejection flows through the
 * seller-application endpoints and bans through /admin/users, so no mutation
 * handler may be exported here.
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

describe("GET /api/admin/sellers", () => {
  it("forwards sellerStatus, isBanned, search, sort and pagination", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: [] } })

    const { GET } = await import("./src/app/api/admin/sellers/route")
    const request = new Request(
      "http://localhost:3000/api/admin/sellers?sellerStatus=pending&isBanned=false&search=gadget&sort=oldest&page=2&limit=5",
    )

    const res = (await GET(request)) as { status?: number }

    const [path] = mockBackendRequest.mock.calls[0] as unknown as [string]
    expect(path).toBe(
      "/api/v1/admin/sellers?search=gadget&sellerStatus=pending&isBanned=false&sort=oldest&page=2&limit=5",
    )
    expect(res.status).toBe(200)
  })

  it("drops blank filters and calls the bare endpoint when nothing is set", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: [] } })

    const { GET } = await import("./src/app/api/admin/sellers/route")
    await GET(new Request("http://localhost:3000/api/admin/sellers?sellerStatus=&isBanned="))

    const [path] = mockBackendRequest.mock.calls[0] as unknown as [string]
    expect(path).toBe("/api/v1/admin/sellers")
  })

  it("exports no mutation handlers", async () => {
    const mod = await import("./src/app/api/admin/sellers/route")

    expect(typeof mod.GET).toBe("function")
    expect((mod as Record<string, unknown>).POST).toBeUndefined()
    expect((mod as Record<string, unknown>).PATCH).toBeUndefined()
    expect((mod as Record<string, unknown>).DELETE).toBeUndefined()
    expect((mod as Record<string, unknown>).PUT).toBeUndefined()
  })

  it("preserves backend error statuses", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 502,
      body: { success: false, message: "Backend unreachable", error: { code: "NETWORK_ERROR" } },
    })

    const { GET } = await import("./src/app/api/admin/sellers/route")
    const res = (await GET(new Request("http://localhost:3000/api/admin/sellers"))) as {
      status?: number
      body: { error?: { code?: string } }
    }

    expect(res.status).toBe(502)
    expect(res.body.error?.code).toBe("NETWORK_ERROR")
  })
})
