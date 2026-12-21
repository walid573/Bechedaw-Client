import { describe, it, expect, mock, beforeEach, afterEach } from "bun:test"
import {
  PUBLIC_SELLER_PAGE_LIMIT,
  PUBLIC_SELLER_SORTS,
  fetchPublicSellerProfile,
  toListingCardModel,
  type PublicSellerListing,
} from "./src/lib/api/public-seller"

const SELLER_ID = "6b25301069dfe59362a68e9c"
const realFetch = globalThis.fetch

function baseListing(overrides: Partial<PublicSellerListing> = {}): PublicSellerListing {
  return {
    id: "6b27f8c94f9554a9f1d570cc",
    title: "Sony WH-1000XM4",
    category: "Electronics",
    price: 21000,
    currency: "BDT",
    condition: "like_new",
    location: "Dhaka",
    image: "https://res.cloudinary.com/demo/image/upload/v1/sony.jpg",
    imageAlt: "Sony WH-1000XM4",
    images: [
      "https://res.cloudinary.com/demo/image/upload/v1/sony.jpg",
      "/uploads/sony-side.jpg",
    ],
    createdAt: "2026-12-10T08:30:00.000Z",
    ...overrides,
  }
}

describe("public seller API constants", () => {
  it("uses 9 listings per page and supports the three sort options", () => {
    expect(PUBLIC_SELLER_PAGE_LIMIT).toBe(9)
    expect([...PUBLIC_SELLER_SORTS]).toEqual(["newest", "price_asc", "price_desc"])
  })
})

describe("toListingCardModel", () => {
  it("maps a public seller listing DTO to the ListingCard model", () => {
    const model = toListingCardModel(baseListing())

    expect(model).toEqual({
      id: "6b27f8c94f9554a9f1d570cc",
      title: "Sony WH-1000XM4",
      category: "Electronics",
      price: 21000,
      currency: "BDT",
      condition: "Like New",
      location: "Dhaka",
      image: "https://res.cloudinary.com/demo/image/upload/v1/sony.jpg",
      imageAlt: "Sony WH-1000XM4",
      images: [
        "https://res.cloudinary.com/demo/image/upload/v1/sony.jpg",
        "/uploads/sony-side.jpg",
      ],
    })
  })

  it("maps all condition values and falls back for unknown ones", () => {
    expect(toListingCardModel(baseListing({ condition: "new" })).condition).toBe("Like New")
    expect(toListingCardModel(baseListing({ condition: "like_new" })).condition).toBe("Like New")
    expect(toListingCardModel(baseListing({ condition: "good" })).condition).toBe("Good")
    expect(toListingCardModel(baseListing({ condition: "fair" })).condition).toBe("Used")
    expect(
      toListingCardModel(
        baseListing({ condition: "mystery" as unknown as PublicSellerListing["condition"] }),
      ).condition,
    ).toBe("Used")
  })

  it("filters unsafe image URLs and falls back to the placeholder", () => {
    const model = toListingCardModel(
      baseListing({
        image: "javascript:alert(1)",
        images: [
          "javascript:alert(1)",
          "data:image/png;base64,AAAA",
          "//evil.example.com/a.jpg",
          "",
        ],
      }),
    )
    expect(model.image).toBe("/listing-placeholder.svg")
    expect(model.images).toBeUndefined()
  })

  it("uses the first safe gallery image when the primary image is unsafe", () => {
    const model = toListingCardModel(
      baseListing({
        image: "http://insecure.example.com/a.jpg",
        images: ["http://insecure.example.com/a.jpg", "https://cdn.example.com/b.jpg"],
      }),
    )
    expect(model.image).toBe("https://cdn.example.com/b.jpg")
    expect(model.images).toEqual(["https://cdn.example.com/b.jpg"])
  })

  it("falls back for missing currency, location and image alt", () => {
    const model = toListingCardModel(
      baseListing({
        currency: "",
        location: "",
        imageAlt: "",
        image: "/uploads/item.jpg",
        images: [],
      }),
    )
    expect(model.currency).toBe("BDT")
    expect(model.location).toBe("Bangladesh")
    expect(model.imageAlt).toBe("Sony WH-1000XM4")
    expect(model.image).toBe("/uploads/item.jpg")
    expect(model.images).toBeUndefined()
  })
})

describe("fetchPublicSellerProfile", () => {
  let mockFetch: ReturnType<typeof mock>

  beforeEach(() => {
    mockFetch = mock()
    ;(globalThis as unknown as { fetch?: unknown }).fetch = mockFetch as unknown
  })

  afterEach(() => {
    ;(globalThis as unknown as { fetch?: unknown }).fetch = realFetch as unknown
  })

  it("calls the Next.js proxy with encoded seller id and default pagination/sort", async () => {
    const envelope = {
      success: true,
      message: "Seller profile loaded",
      data: { seller: { id: SELLER_ID, name: "Rafi Ahmed" }, listings: [] },
      meta: { page: 1, limit: 9, total: 0, totalPages: 1, hasNext: false },
    }
    mockFetch.mockResolvedValue({
      status: 200,
      json: mock(async () => envelope),
    })

    const result = await fetchPublicSellerProfile(SELLER_ID, { page: 1 })

    const [url, init] = mockFetch.mock.calls[0] as unknown as [
      string,
      RequestInit & { cache?: string },
    ]
    expect(url).toBe(`/api/sellers/${SELLER_ID}/profile?page=1&limit=9&sort=newest`)
    expect(init.cache).toBe("no-store")
    expect(result.status).toBe(200)
    expect(result.body).toEqual(envelope)
  })

  it("passes the requested page, limit and sort", async () => {
    mockFetch.mockResolvedValue({
      status: 200,
      json: mock(async () => ({
        success: true,
        message: "Seller profile loaded",
        data: { seller: { id: SELLER_ID, name: "Rafi Ahmed" }, listings: [] },
        meta: { page: 2, limit: 3, total: 6, totalPages: 2, hasNext: false },
      })),
    })

    await fetchPublicSellerProfile(SELLER_ID, { page: 2, limit: 3, sort: "price_desc" })

    const [url] = mockFetch.mock.calls[0] as unknown as [string]
    expect(url).toBe(`/api/sellers/${SELLER_ID}/profile?page=2&limit=3&sort=price_desc`)
  })

  it("returns a synthetic ApiError when the proxy returns non-JSON", async () => {
    mockFetch.mockResolvedValue({
      status: 502,
      json: mock(async () => {
        throw new Error("not json")
      }),
    })
    const badJson = await fetchPublicSellerProfile(SELLER_ID, { page: 1 })
    expect(badJson.status).toBe(502)
    expect(badJson.body).toEqual({
      success: false,
      message: "Request failed.",
      error: { code: "UNKNOWN_ERROR" },
    })
  })

  it("propagates network failures so the caller can show its retry state", async () => {
    mockFetch.mockRejectedValue(new Error("network down"))
    let caught: unknown = null
    try {
      await fetchPublicSellerProfile(SELLER_ID, { page: 1 })
    } catch (error) {
      caught = error
    }
    expect(caught instanceof Error).toBe(true)
    expect((caught as Error).message).toBe("network down")
  })
})
