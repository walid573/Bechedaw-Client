import { describe, it, expect, mock, beforeEach } from "bun:test"

let mockBackendRequest: ReturnType<typeof mock>
let mockNextResponse: {
  json: ReturnType<typeof mock>
}

beforeEach(() => {
  mockBackendRequest = mock()
  mockNextResponse = {
    json: mock((body: unknown, init?: { status?: number }) => ({
      body,
      status: init?.status,
    })),
  }

  mock.module("@/lib/api/server", () => ({
    backendRequest: mockBackendRequest,
  }))
  mock.module("next/server", () => ({
    NextResponse: mockNextResponse,
  }))
})

describe("POST /api/uploads/listings", () => {
  it("forwards exactly one image data URL to the backend", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 200,
      body: {
        success: true,
        message: "Listing image uploaded",
        data: {
          secure_url: "https://res.cloudinary.com/test/image/upload/folder/img.jpg",
          public_id: "folder/public_id",
        },
      },
    })

    const { POST } = await import("./src/app/api/uploads/listings/route")

    const dataUrl = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD"
    const req = new Request("http://localhost:3000/api/uploads/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl }),
    })

    const res = await POST(req)

    expect(mockBackendRequest.mock.calls.length).toBe(1)
    const call = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: unknown },
    ]
    const [path, init] = call
    expect(path).toBe("/api/v1/uploads/listings")
    expect(init?.method).toBe("POST")
    const payload = init?.body as unknown as Record<string, unknown>
    expect(payload.image).toBe(dataUrl)
    // Only one image per request
    expect(Object.keys(payload).length).toBe(1)
    expect(res.status).toBe(200)
    const body = res.body as { data?: { secure_url?: string; public_id?: string } }
    expect(body.data?.secure_url).toBe(
      "https://res.cloudinary.com/test/image/upload/folder/img.jpg",
    )
    expect(body.data?.public_id).toBe("folder/public_id")
  })

  it("preserves Cloudinary response and error status codes", async () => {
    mockBackendRequest.mockResolvedValue({
      status: 502,
      body: {
        success: false,
        message: "Cloudinary upload failed",
        error: { code: "PROVIDER_ERROR" },
      },
    })

    const { POST } = await import("./src/app/api/uploads/listings/route")

    const req = new Request("http://localhost:3000/api/uploads/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD" }),
    })

    const res = await POST(req)
    expect(res.status).toBe(502)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe("PROVIDER_ERROR")
  })

  it("rejects missing image field", async () => {
    const { POST } = await import("./src/app/api/uploads/listings/route")

    const req = new Request("http://localhost:3000/api/uploads/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe("VALIDATION_ERROR")
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("handles malformed JSON safely", async () => {
    const { POST } = await import("./src/app/api/uploads/listings/route")

    const req = new Request("http://localhost:3000/api/uploads/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    })

    const res = await POST(req)
    expect(res.status).toBe(400)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe("VALIDATION_ERROR")
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})
