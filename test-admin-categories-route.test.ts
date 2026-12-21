import { describe, it, expect, mock, beforeEach } from "bun:test"

/**
 * Proxies for admin category management:
 *   GET/POST /api/admin/categories, PATCH/DELETE /api/admin/categories/[id]
 *
 * The backend owns slug generation, uniqueness checks and reference-safe
 * deletion; these tests verify the proxies forward only allowlisted fields
 * and preserve backend status codes.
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

const CATEGORY_ID = "64b7f0c2f1a2b3c4d5e6f701"

describe("GET /api/admin/categories", () => {
  it("forwards search, sort and pagination to the backend", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: [] } })

    const { GET } = await import("./src/app/api/admin/categories/route")
    const request = new Request(
      "http://localhost:3000/api/admin/categories?search=electronics&sort=newest&page=2&limit=5&injected=1",
    )

    const res = (await GET(request)) as ProxyResult

    const [path] = mockBackendRequest.mock.calls[0] as unknown as [string]
    expect(path).toBe("/api/v1/admin/categories?search=electronics&sort=newest&page=2&limit=5")
    expect(res.status).toBe(200)
  })

  it("calls the bare endpoint when no query params are present", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: [] } })

    const { GET } = await import("./src/app/api/admin/categories/route")
    await GET(new Request("http://localhost:3000/api/admin/categories"))

    const [path] = mockBackendRequest.mock.calls[0] as unknown as [string]
    expect(path).toBe("/api/v1/admin/categories")
  })
})

describe("POST /api/admin/categories", () => {
  it("forwards only allowlisted create fields", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 201,
      body: {
        success: true,
        message: "Category created successfully",
        data: { id: CATEGORY_ID, name: "Electronics", slug: "electronics" },
      },
    })

    const { POST } = await import("./src/app/api/admin/categories/route")
    const request = new Request("http://localhost:3000/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Electronics",
        description: "Gadgets and devices",
        slug: "electronics",
        listingCount: 99,
        isActive: true,
      }),
    })

    const res = (await POST(request)) as ProxyResult

    const [, init] = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: Record<string, unknown> },
    ]
    expect(init?.method).toBe("POST")
    expect(init?.body).toEqual({
      name: "Electronics",
      description: "Gadgets and devices",
      slug: "electronics",
    })
    expect(init?.body?.listingCount).toBeUndefined()
    expect(init?.body?.isActive).toBeUndefined()
    expect(res.status).toBe(201)
  })

  it("rejects a missing name before calling the backend", async () => {
    const { POST } = await import("./src/app/api/admin/categories/route")
    const request = new Request("http://localhost:3000/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "no name" }),
    })

    const res = (await POST(request)) as ProxyResult

    expect(res.status).toBe(400)
    expect(res.body.error?.code).toBe("VALIDATION_ERROR")
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects malformed JSON", async () => {
    const { POST } = await import("./src/app/api/admin/categories/route")
    const request = new Request("http://localhost:3000/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    })

    const res = (await POST(request)) as ProxyResult

    expect(res.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})

describe("PATCH /api/admin/categories/[id]", () => {
  it("forwards only allowlisted update fields", async () => {
    mockBackendRequest.mockResolvedValue({ status: 200, body: { success: true, data: {} } })

    const { PATCH } = await import("./src/app/api/admin/categories/[id]/route")
    const request = new Request(`http://localhost:3000/api/admin/categories/${CATEGORY_ID}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Renamed", slug: "renamed", listingCount: 5 }),
    })
    const params = Promise.resolve({ id: CATEGORY_ID })

    const res = (await PATCH(request, { params })) as ProxyResult

    const [path, init] = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: Record<string, unknown> },
    ]
    expect(path).toBe(`/api/v1/admin/categories/${CATEGORY_ID}`)
    expect(init?.method).toBe("PATCH")
    expect(init?.body).toEqual({ name: "Renamed", slug: "renamed" })
    expect(init?.body?.listingCount).toBeUndefined()
    expect(res.status).toBe(200)
  })

  it("rejects an invalid id and an empty payload without calling the backend", async () => {
    const { PATCH } = await import("./src/app/api/admin/categories/[id]/route")

    const badId = await PATCH(
      new Request("http://localhost:3000/api/admin/categories/nope", { method: "PATCH" }),
      { params: Promise.resolve({ id: "nope" }) },
    )
    expect((badId as ProxyResult).status).toBe(400)

    const empty = await PATCH(
      new Request(`http://localhost:3000/api/admin/categories/${CATEGORY_ID}`, {
        method: "PATCH",
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ id: CATEGORY_ID }) },
    )
    expect((empty as ProxyResult).status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})

describe("DELETE /api/admin/categories/[id]", () => {
  it("forwards the deletion and preserves backend 409 for referenced categories", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 409,
      body: {
        success: false,
        message: "referenced by 1 listing",
        error: { code: "CONFLICT" },
      },
    })

    const { DELETE } = await import("./src/app/api/admin/categories/[id]/route")
    const res = (await DELETE(new Request("http://localhost:3000/api/admin/categories/x", {
      method: "DELETE",
    }), { params: Promise.resolve({ id: CATEGORY_ID }) })) as ProxyResult

    const [path, init] = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string },
    ]
    expect(path).toBe(`/api/v1/admin/categories/${CATEGORY_ID}`)
    expect(init?.method).toBe("DELETE")
    expect(res.status).toBe(409)
  })

  it("rejects an invalid id", async () => {
    const { DELETE } = await import("./src/app/api/admin/categories/[id]/route")
    const res = (await DELETE(new Request("http://localhost:3000/api/admin/categories/x", {
      method: "DELETE",
    }), { params: Promise.resolve({ id: "bad-id" }) })) as ProxyResult

    expect(res.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})
