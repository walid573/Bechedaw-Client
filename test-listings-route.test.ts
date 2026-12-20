import { describe, it, expect, mock, beforeEach } from "bun:test"

let mockBackendRequest: ReturnType<typeof mock>
let mockNextResponse: {
  json: ReturnType<typeof mock>
}

beforeEach(() => {
  mockBackendRequest = mock()
  mockNextResponse = {
    json: mock(
      (((body: unknown, init?: { status?: number }) => ({
        body,
        status: init?.status,
      })) as unknown) as (...args: unknown[]) => unknown,
    ),
  }

  mock.module("@/lib/api/server", () => ({
    backendRequest: mockBackendRequest,
  }))
  mock.module("next/server", () => ({
    NextResponse: mockNextResponse,
  }))
})

describe("POST /api/listings", () => {
  it("forwards only expected listing fields to the backend", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 201,
      body: {
        success: true,
        message: "Listing created",
        data: { id: "lst-1", status: "pending" },
      },
    })
    mockNextResponse.json.mockImplementation(
      (((body: unknown, init?: { status?: number }) => ({
        body,
        status: init?.status,
      })) as unknown) as (...args: unknown[]) => unknown,
    )

    const { POST } = await import("./src/app/api/listings/route")

    const req = new Request("http://localhost:3000/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: "cat-1",
        title: "Test item",
        description: "A test description",
        price: 45000,
        condition: "like_new",
        images: ["https://example.com/img.jpg"],
        location: "Dhaka",
        // These must NOT be forwarded:
        sellerId: "seller-123",
        status: "active",
      }),
    })

    const res = await POST(req)

    expect(mockBackendRequest.mock.calls.length).toBe(1)
    const call = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: unknown },
    ]
    const [path, init] = call
    expect(path).toBe("/api/v1/listings")
    expect(init?.method).toBe("POST")
    const payload = init?.body as unknown as Record<string, unknown>
    expect(payload.categoryId).toBe("cat-1")
    expect(payload.title).toBe("Test item")
    expect(payload.description).toBe("A test description")
    expect(payload.price).toBe(45000)
    expect(payload.condition).toBe("like_new")
    expect(payload.images).toEqual(["https://example.com/img.jpg"])
    expect(payload.location).toBe("Dhaka")
    expect(payload.sellerId).toBeUndefined()
    expect(payload.status).toBeUndefined()
    expect(res.status).toBe(201)
  })

  it("preserves backend error status codes", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 403,
      body: { success: false, message: "Forbidden", error: { code: "FORBIDDEN" } },
    })

    const { POST } = await import("./src/app/api/listings/route")

    const req = new Request("http://localhost:3000/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: "cat-1",
        title: "Test item",
        description: "A test description",
        price: 45000,
        condition: "like_new",
      }),
    })

    const res = await POST(req)
    expect(res.status).toBe(403)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe(
      "FORBIDDEN",
    )
  })

  it("handles malformed JSON safely", async () => {
    const { POST } = await import("./src/app/api/listings/route")

    const req = new Request("http://localhost:3000/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe(
      "VALIDATION_ERROR",
    )
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})
