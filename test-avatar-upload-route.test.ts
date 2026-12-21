import { describe, it, expect, mock, beforeEach } from "bun:test"

let mockBackendRequest: ReturnType<typeof mock>
let mockNextResponse: { json: ReturnType<typeof mock> }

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

const DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB"

describe("POST /api/uploads/avatar proxy", () => {
  it("forwards only the image data URL to the shared backend avatar endpoint", async () => {
    const envelope = {
      success: true,
      message: "Avatar uploaded",
      data: {
        secure_url:
          "https://res.cloudinary.com/test-cloud/image/upload/v1/bechedaw/avatars/avatar.png",
        public_id: "bechedaw/avatars/avatar",
      },
    }
    mockBackendRequest.mockResolvedValue({ status: 200, body: envelope })

    const { POST } = await import("./src/app/api/uploads/avatar/route")
    const req = new Request("http://localhost:3000/api/uploads/avatar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        image: DATA_URL,
        // These must never be forwarded to the backend:
        userId: "victim-user",
        authUserId: "victim-auth",
        id: "victim-id",
        folder: "hacked",
      }),
    })

    const res = ((await POST(req)) as unknown) as { body: unknown; status: number }

    expect(mockBackendRequest.mock.calls.length).toBe(1)
    const [path, init] = mockBackendRequest.mock.calls[0] as unknown as [
      string,
      { method?: string; body?: Record<string, unknown> },
    ]
    expect(path).toBe("/api/v1/uploads/avatar")
    expect(init.method).toBe("POST")
    expect(init.body).toEqual({ image: DATA_URL })
    expect(Object.keys(init.body ?? {})).toEqual(["image"])
    expect(init.body?.userId).toBeUndefined()
    expect(init.body?.authUserId).toBeUndefined()
    expect(init.body?.folder).toBeUndefined()
    expect(res.status).toBe(200)
    expect(res.body).toEqual(envelope)
  })

  it("preserves backend error status codes and envelopes", async () => {
    const cases = [
      {
        status: 401,
        body: {
          success: false,
          message: "Missing Authorization header",
          error: { code: "UNAUTHENTICATED" },
        },
      },
      {
        status: 400,
        body: {
          success: false,
          message: "Image data contains invalid base64 encoding",
          error: { code: "VALIDATION_ERROR" },
        },
      },
      {
        status: 502,
        body: {
          success: false,
          message: "Cloudinary upload failed",
          error: { code: "PROVIDER_ERROR" },
        },
      },
    ]
    const { POST } = await import("./src/app/api/uploads/avatar/route")

    for (const entry of cases) {
      mockBackendRequest.mockResolvedValue(entry)
      const req = new Request("http://localhost:3000/api/uploads/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: DATA_URL }),
      })
      const res = ((await POST(req)) as unknown) as { body: unknown; status: number }
      expect(res.status).toBe(entry.status)
      expect(res.body).toEqual(entry.body)
    }
  })

  it("rejects malformed JSON with a clear 400 response without calling backend", async () => {
    const { POST } = await import("./src/app/api/uploads/avatar/route")
    const req = new Request("http://localhost:3000/api/uploads/avatar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    })
    const res = ((await POST(req)) as unknown) as {
      body: { success?: boolean; error?: { code?: string } }
      status: number
    }
    expect(res.status).toBe(400)
    expect(res.body.success).toBe(false)
    expect(res.body.error?.code).toBe("VALIDATION_ERROR")
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })

  it("rejects missing, empty, non-string, or non-object bodies with 400", async () => {
    const { POST } = await import("./src/app/api/uploads/avatar/route")
    for (const body of [
      {},
      { image: "" },
      { image: 123 },
      { image: null },
      { image: ["data:image/png;base64,AAAA"] },
      [],
      null,
      "data:image/png;base64,AAAA",
    ]) {
      const req = new Request("http://localhost:3000/api/uploads/avatar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const res = ((await POST(req)) as unknown) as {
        body: { success?: boolean; error?: { code?: string } }
        status: number
      }
      expect(res.status).toBe(400)
      expect(res.body.success).toBe(false)
      expect(res.body.error?.code).toBe("VALIDATION_ERROR")
    }
    expect(mockBackendRequest.mock.calls.length).toBe(0)
  })
})
