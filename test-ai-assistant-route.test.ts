import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test"

interface NextJsonInit {
  status?: number
  headers?: Record<string, string>
}

let nextJsonCalls: Array<{ body: unknown; init?: NextJsonInit }> = []

const mockJson = (body: unknown, init?: NextJsonInit) => {
  nextJsonCalls.push({ body, init })
  return {
    body,
    status: init?.status ?? 200,
    headers: init?.headers,
  }
}

mock.module("next/server", () => ({
  NextResponse: { json: mockJson },
}))

const { POST } = await import("./src/app/api/ai/assistant/route")

const originalFetch = globalThis.fetch
let fetchCalls: Array<{ url: string; init?: RequestInit }> = []
let fetchResponse: Response | Error = new Response("{}", { status: 200 })

function installFetchStub() {
  fetchCalls = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    fetchCalls.push({ url: String(input), init })
    if (fetchResponse instanceof Error) throw fetchResponse
    return fetchResponse
  }) as typeof fetch
}

async function postJson(body: unknown) {
  const request = new Request("http://localhost:3000/api/ai/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  })
  return (await POST(request)) as unknown as {
    body: unknown
    status: number
    headers?: Record<string, string>
  }
}

describe("POST /api/ai/assistant proxy", () => {
  beforeEach(() => {
    nextJsonCalls = []
    fetchResponse = new Response(
      JSON.stringify({
        success: true,
        message: "Assistant response generated",
        data: { answer: "Hello!", recommendedListings: [], disclaimer: "" },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    )
    installFetchStub()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it("forwards HTTP 429, Retry-After, and the retryAfterSeconds response body", async () => {
    const envelope = {
      success: false,
      message: "Too many assistant requests. Please try again later.",
      error: {
        code: "RATE_LIMITED",
        details: { retryAfterSeconds: 60 },
      },
    }
    fetchResponse = new Response(JSON.stringify(envelope), {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": "60",
      },
    })

    const res = await postJson({
      message: "  Find a phone under ৳30,000.  ",
      conversation: [{ role: "user", text: "Hi" }],
    })

    expect(res.status).toBe(429)
    expect(res.body).toEqual(envelope)
    expect(res.headers?.["Retry-After"]).toBe("60")
    expect(nextJsonCalls.length).toBe(1)
    expect(nextJsonCalls[0]?.init?.status).toBe(429)
    expect(nextJsonCalls[0]?.init?.headers).toEqual({ "Retry-After": "60" })
    expect(
      (res.body as { error?: { details?: { retryAfterSeconds?: number } } }).error
        ?.details?.retryAfterSeconds,
    ).toBe(60)

    expect(fetchCalls.length).toBe(1)
    expect(fetchCalls[0]?.url.endsWith("/api/v1/ai/assistant")).toBe(true)
    expect(fetchCalls[0]?.init?.method).toBe("POST")
    expect(fetchCalls[0]?.init?.cache).toBe("no-store")
    expect(JSON.parse(String(fetchCalls[0]?.init?.body))).toEqual({
      message: "Find a phone under ৳30,000.",
      conversation: [{ role: "user", text: "Hi" }],
    })
  })

  it("does not add a Retry-After header when upstream is successful", async () => {
    const res = await postJson({ message: "Hello!" })

    expect(res.status).toBe(200)
    expect(res.headers).toBeUndefined()
    expect(nextJsonCalls[0]?.init?.headers).toBeUndefined()
  })

  it("forwards 429 without inventing a Retry-After header when absent upstream", async () => {
    const envelope = {
      success: false,
      message: "Too many requests.",
      error: { code: "RATE_LIMITED" },
    }
    fetchResponse = new Response(JSON.stringify(envelope), { status: 429 })

    const res = await postJson({ message: "Hello!" })

    expect(res.status).toBe(429)
    expect(res.body).toEqual(envelope)
    expect(res.headers).toBeUndefined()
  })

  it("returns a friendly 502 when the backend cannot be reached", async () => {
    fetchResponse = new Error("connection refused")

    const res = await postJson({ message: "Hello!" })

    expect(res.status).toBe(502)
    expect((res.body as { error?: { code?: string } }).error?.code).toBe(
      "NETWORK_ERROR",
    )
  })

  it("rejects malformed JSON and missing messages without calling the backend", async () => {
    const malformed = await postJson("not-json")
    expect(malformed.status).toBe(400)
    expect((malformed.body as { error?: { code?: string } }).error?.code).toBe(
      "VALIDATION_ERROR",
    )

    const missing = await postJson({ message: "   " })
    expect(missing.status).toBe(400)
    expect((missing.body as { error?: { code?: string } }).error?.code).toBe(
      "VALIDATION_ERROR",
    )

    expect(fetchCalls.length).toBe(0)
  })
})
