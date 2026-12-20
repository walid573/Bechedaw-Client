import { describe, it, expect, mock, beforeEach } from "bun:test"
import { isSafeImageUrl } from "./src/lib/utils"
import { getPublicListingById } from "./src/lib/data/public-listing"

let mockFetch: ReturnType<typeof mock>

beforeEach(() => {
  mockFetch = mock()
  ;(globalThis as unknown as { fetch?: unknown }).fetch = mockFetch as unknown
})

function listingEnvelope(images: unknown) {
  return {
    ok: true,
    status: 200,
    json: mock(async () => ({
      success: true,
      data: {
        _id: "507f1f77bcf86cd799439011",
        title: "Anime figure",
        price: 1200,
        status: "active",
        images,
        categoryId: { name: "Collectibles" },
      },
    })),
  }
}

describe("isSafeImageUrl", () => {
  it("accepts HTTPS URLs and root-relative paths", () => {
    expect(isSafeImageUrl("https://res.cloudinary.com/demo/image/upload/v1/a.jpg")).toBe(true)
    expect(isSafeImageUrl("/listing-phone.jpg")).toBe(true)
  })

  it("rejects unsafe or malformed URLs", () => {
    expect(isSafeImageUrl("http://res.cloudinary.com/a.jpg")).toBe(false)
    expect(isSafeImageUrl("javascript:alert(1)")).toBe(false)
    expect(isSafeImageUrl("data:image/png;base64,AAAA")).toBe(false)
    expect(isSafeImageUrl("//evil.example.com/a.jpg")).toBe(false)
    expect(isSafeImageUrl("")).toBe(false)
    expect(isSafeImageUrl(null)).toBe(false)
  })
})

describe("getPublicListingById image normalization", () => {
  it("keeps only this listing's valid images in order", async () => {
    mockFetch.mockResolvedValue(
      listingEnvelope([
        "https://res.cloudinary.com/demo/image/upload/v1/first.jpg",
        "javascript:alert(1)",
        "https://res.cloudinary.com/demo/image/upload/v1/second.jpg",
      ]),
    )

    const listing = await getPublicListingById("507f1f77bcf86cd799439011")
    expect(listing !== null).toBe(true)
    expect(listing?.images).toEqual([
      "https://res.cloudinary.com/demo/image/upload/v1/first.jpg",
      "https://res.cloudinary.com/demo/image/upload/v1/second.jpg",
    ])
    expect(listing?.image).toBe(
      "https://res.cloudinary.com/demo/image/upload/v1/first.jpg",
    )
  })

  it("keeps a single image as-is", async () => {
    mockFetch.mockResolvedValue(
      listingEnvelope(["https://res.cloudinary.com/demo/image/upload/v1/only.jpg"]),
    )

    const listing = await getPublicListingById("507f1f77bcf86cd799439011")
    expect(listing?.images).toEqual([
      "https://res.cloudinary.com/demo/image/upload/v1/only.jpg",
    ])
  })

  it("returns placeholder with no images array when a listing has no valid images", async () => {
    mockFetch.mockResolvedValue(listingEnvelope([]))

    const listing = await getPublicListingById("507f1f77bcf86cd799439011")
    expect(listing?.images).toBeUndefined()
    expect(listing?.image).toBe("/listing-placeholder.svg")
  })
})
