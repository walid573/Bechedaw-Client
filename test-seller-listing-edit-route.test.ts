import { describe, it, expect, mock, beforeEach } from "bun:test"

/**
 * PATCH /api/seller/listings/:id
 *
 * The seller edit form posts through this Next proxy. It must forward only
 * allowlisted listing fields, never moderation fields, and must pass backend
 * status codes through unchanged (403 for a non-owner, 400 for bad input).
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

const LISTING_ID = "64b7f0c2f1a2b3c4d5e6f701"

type ProxyResult = {
  body: { success?: boolean; message?: string; error?: { code?: string } }
  status?: number
}

function patchRequest(payload: unknown, id: string = LISTING_ID) {
  return {
    request: new Request(`http://localhost:3000/api/seller/listings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: typeof payload === "string" ? payload : JSON.stringify(payload),
    }),
    params: Promise.resolve({ id }),
  }
}

describe("PATCH /api/seller/listings/[id]", () => {
  it("forwards only allowlisted listing fields to the backend", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 200,
      body: {
        success: true,
        message: "Listing updated successfully",
        data: { _id: LISTING_ID, status: "pending" },
      },
    })

    const { PATCH } = await import("./src/app/api/seller/listings/[id]/route")
    const { request, params } = patchRequest({
      title: "  Updated title  ",
      description: "An updated description for the listing.",
      price: 6500,
      categoryId: "64b7f0c2f1a2b3c4d5e6f702",
      condition: "like_new",
      images: ["https://res.cloudinary.com/demo/image/upload/one.jpg"],
      location: "Dhaka, Dhanmondi",
      // These must never be forwarded:
      sellerId: "64b7f0c2f1a2b3c4d5e6f703",
      status: "active",
      rejectionReason: null,
      approvedBy: "64b7f0c2f1a2b3c4d5e6f704",
    })

    const res = (await PATCH(request, { params })) as ProxyResult

    expect(mockBackendRequest.mock.calls.length).toBe(1)
    const [path, init] = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: Record<string, unknown> },
    ]
    expect(path).toBe(`/api/v1/listings/${LISTING_ID}`)
    expect(init?.method).toBe("PATCH")
    const payload = init?.body ?? {}
    expect(payload.title).toBe("Updated title")
    expect(payload.description).toBe("An updated description for the listing.")
    expect(payload.price).toBe(6500)
    expect(payload.categoryId).toBe("64b7f0c2f1a2b3c4d5e6f702")
    expect(payload.condition).toBe("like_new")
    expect(payload.images).toEqual([
      "https://res.cloudinary.com/demo/image/upload/one.jpg",
    ])
    expect(payload.location).toBe("Dhaka, Dhanmondi")
    expect(payload.sellerId).toBeUndefined()
    expect(payload.status).toBeUndefined()
    expect(payload.rejectionReason).toBeUndefined()
    expect(payload.approvedBy).toBeUndefined()
    expect(res.status).toBe(200)
  })

  it("preserves the backend 403 when the caller is not the owner", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 403,
      body: {
        success: false,
        message: "You do not own this listing",
        error: { code: "FORBIDDEN" },
      },
    })

    const { PATCH } = await import("./src/app/api/seller/listings/[id]/route")
    const { request, params } = patchRequest({ title: "Hijacked title" })

    const res = (await PATCH(request, { params })) as ProxyResult

    expect(res.status).toBe(403)
    expect(res.body.error?.code).toBe("FORBIDDEN")
  })

  it("rejects an empty payload before calling the backend", async () => {
    const { PATCH } = await import("./src/app/api/seller/listings/[id]/route")
    const { request, params } = patchRequest({})

    const res = (await PATCH(request, { params })) as ProxyResult

    expect(res.status).toBe(400)
    expect(res.body.error?.code).toBe("VALIDATION_ERROR")
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects an invalid listing id without calling the backend", async () => {
    const { PATCH } = await import("./src/app/api/seller/listings/[id]/route")
    const { request, params } = patchRequest({ title: "Nope" }, "not-an-object-id")

    const res = (await PATCH(request, { params })) as ProxyResult

    expect(res.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects malformed JSON and non-numeric prices", async () => {
    const { PATCH } = await import("./src/app/api/seller/listings/[id]/route")

    const malformed = patchRequest("not-json")
    const res1 = (await PATCH(malformed.request, { params: malformed.params })) as ProxyResult
    expect(res1.status).toBe(400)

    const badPrice = patchRequest({ price: "6500" })
    const res2 = (await PATCH(badPrice.request, { params: badPrice.params })) as ProxyResult
    expect(res2.status).toBe(400)
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})
