import { describe, it, expect, mock, beforeEach } from "bun:test"
import { normalizeCategories, fetchCategories } from "./src/lib/api/seller"

let mockFetch: ReturnType<typeof mock>

beforeEach(() => {
  mockFetch = mock()
  ;(globalThis as unknown as { fetch?: unknown }).fetch = mockFetch as unknown
})

describe("normalizeCategories", () => {
  it("maps backend _id documents to { id, name } preserving the exact ObjectId", () => {
    const result = normalizeCategories([
      { _id: "507f1f77bcf86cd799439011", name: "Electronics", slug: "electronics" },
      { _id: "507f1f77bcf86cd799439012", name: "Fashion", slug: "fashion" },
    ])
    expect(result).toEqual([
      { id: "507f1f77bcf86cd799439011", name: "Electronics" },
      { id: "507f1f77bcf86cd799439012", name: "Fashion" },
    ])
  })

  it("drops malformed entries and never uses a slug as id", () => {
    const result = normalizeCategories([
      { _id: "507f1f77bcf86cd799439011", name: "Electronics" },
      { name: "Broken", slug: "broken" },
      null,
      "nope",
    ])
    expect(result).toEqual([{ id: "507f1f77bcf86cd799439011", name: "Electronics" }])
  })

  it("returns an empty array for non-array input", () => {
    expect(normalizeCategories(null)).toEqual([])
    expect(normalizeCategories({ data: [] })).toEqual([])
  })
})

describe("fetchCategories", () => {
  it("reads the backend { success, data } envelope and exposes real _id as id", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: mock(async () => ({
        success: true,
        data: [
          { _id: "507f1f77bcf86cd799439011", name: "Electronics", slug: "electronics" },
        ],
      })),
    })

    const { status, body } = await fetchCategories()
    expect(status).toBe(200)
    expect(body.success).toBe(true)
    if (body.success) {
      expect(body.data).toEqual([
        { id: "507f1f77bcf86cd799439011", name: "Electronics" },
      ])
    }
  })

  it("surfaces a useful error when the envelope reports failure", async () => {
    mockFetch.mockResolvedValue({
      status: 502,
      json: mock(async () => ({
        success: false,
        message: "We couldn't reach the Bechedaw server.",
        error: { code: "NETWORK_ERROR" },
      })),
    })

    const { body } = await fetchCategories()
    expect(body.success).toBe(false)
    if (!body.success) {
      expect(body.message).toContain("couldn't reach")
    }
  })

  it("treats an empty category list as an error", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: mock(async () => ({ success: true, data: [] })),
    })

    const { body } = await fetchCategories()
    expect(body.success).toBe(false)
  })
})
