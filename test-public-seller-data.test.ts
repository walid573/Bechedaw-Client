import { describe, it, expect, mock, beforeEach, afterEach } from "bun:test"
import { getPublicSellerProfileServer } from "./src/lib/data/public-seller"
import { getPublicListingById } from "./src/lib/data/public-listing"

const SELLER_ID = "6b25301069dfe59362a68e9c"
const LISTING_ID = "6b27f8c94f9554a9f1d570cc"
const realFetch = globalThis.fetch

let mockFetch: ReturnType<typeof mock>

beforeEach(() => {
  mockFetch = mock()
  ;(globalThis as unknown as { fetch?: unknown }).fetch = mockFetch as unknown
})

afterEach(() => {
  ;(globalThis as unknown as { fetch?: unknown }).fetch = realFetch as unknown
})

function upstreamResponse(status: number, body: unknown) {
  return {
    status,
    json: mock(async () => body),
  }
}

function profileEnvelope() {
  return {
    success: true,
    message: "Seller profile loaded",
    data: {
      seller: {
        id: SELLER_ID,
        name: "Rafi Ahmed",
        avatar: "http://localhost:5000/api/uploads/avatars/rafi.jpg",
        city: "Dhaka",
        location: "Dhaka, BD",
        bio: "Curating quality pre-loved goods.",
        sellerStatus: "approved",
        memberSince: "2026-12-01T10:00:00.000Z",
        activeListings: 2,
      },
      listings: [
        {
          id: LISTING_ID,
          title: "Sony WH-1000XM4",
          category: "Electronics",
          price: 21000,
          currency: "BDT",
          condition: "like_new",
          location: "Dhaka",
          image: "https://res.cloudinary.com/demo/image/upload/v1/sony.jpg",
          imageAlt: "Sony WH-1000XM4",
          images: ["https://res.cloudinary.com/demo/image/upload/v1/sony.jpg"],
          createdAt: "2026-12-10T08:30:00.000Z",
        },
      ],
    },
    meta: { page: 2, limit: 9, total: 10, totalPages: 2, hasNext: false },
  }
}

describe("getPublicSellerProfileServer", () => {
  it("returns 404 without calling the backend for a malformed seller id", async () => {
    const result = await getPublicSellerProfileServer("not-an-id", {
      page: 1,
      limit: 9,
      sort: "newest",
    })
    expect(result.status).toBe(404)
    expect(result.data).toBeNull()
    expect(mockFetch.mock.calls.length).toBe(0)
  })

  it("fetches the Express public endpoint with pagination and sort params", async () => {
    mockFetch.mockResolvedValue(upstreamResponse(200, profileEnvelope()))

    const result = await getPublicSellerProfileServer(SELLER_ID, {
      page: 2,
      limit: 9,
      sort: "price_asc",
    })

    const [url, init] = mockFetch.mock.calls[0] as unknown as [
      string,
      RequestInit & { cache?: string },
    ]
    expect(url).toBe(
      `http://localhost:5000/api/v1/sellers/${SELLER_ID}/profile?page=2&limit=9&sort=price_asc`,
    )
    expect(init.cache).toBe("no-store")

    expect(result.status).toBe(200)
    expect(result.message).toBe("OK")
    expect(result.data?.seller).toEqual({
      id: SELLER_ID,
      name: "Rafi Ahmed",
      avatar: "http://localhost:5000/api/uploads/avatars/rafi.jpg",
      city: "Dhaka",
      location: "Dhaka, BD",
      bio: "Curating quality pre-loved goods.",
      sellerStatus: "approved",
      memberSince: "2026-12-01T10:00:00.000Z",
      activeListings: 2,
    })
    expect(result.data?.listings.length).toBe(1)
    expect(result.data?.listings[0].id).toBe(LISTING_ID)
    expect(result.meta).toEqual({ page: 2, limit: 9, total: 10, totalPages: 2, hasNext: false })
  })

  it("passes through upstream 404s as a null profile", async () => {
    mockFetch.mockResolvedValue(
      upstreamResponse(404, {
        success: false,
        message: "Seller not found",
        error: { code: "NOT_FOUND" },
      }),
    )

    const result = await getPublicSellerProfileServer(SELLER_ID, {
      page: 1,
      limit: 9,
      sort: "newest",
    })
    expect(result.status).toBe(404)
    expect(result.data).toBeNull()
    expect(result.meta).toBeNull()
  })

  it("normalizes malformed optional fields and drops invalid listings", async () => {
    mockFetch.mockResolvedValue(
      upstreamResponse(200, {
        success: true,
        message: "Seller profile loaded",
        data: {
          seller: {
            id: SELLER_ID,
            name: "Wally",
            avatar: null,
            city: "",
            location: "Bangladesh",
            bio: "",
            sellerStatus: "approved",
            memberSince: null,
            activeListings: 4,
          },
          listings: [
            {
              id: LISTING_ID,
              title: "Camera",
              condition: "mystery",
              price: "not-a-number",
              images: "not-an-array",
            },
            { title: "Missing id" },
            null,
          ],
        },
      }),
    )

    const result = await getPublicSellerProfileServer(SELLER_ID, {
      page: 3,
      limit: 9,
      sort: "newest",
    })

    expect(result.data?.listings.length).toBe(1)
    expect(result.data?.listings[0]).toEqual({
      id: LISTING_ID,
      title: "Camera",
      category: "Uncategorised",
      price: 0,
      currency: "BDT",
      condition: "fair",
      location: "Bangladesh",
      image: "/listing-placeholder.svg",
      imageAlt: "Camera",
      images: [],
      createdAt: null,
    })
    // Falling back to requested page/limit when meta is absent.
    expect(result.meta).toEqual({ page: 3, limit: 9, total: 0, totalPages: 1, hasNext: false })
  })

  it("returns a null profile when the upstream payload is malformed", async () => {
    mockFetch.mockResolvedValue(upstreamResponse(200, { success: true, data: { listings: [] } }))
    const result = await getPublicSellerProfileServer(SELLER_ID, {
      page: 1,
      limit: 9,
      sort: "newest",
    })
    expect(result.data).toBeNull()
    expect(result.status).toBe(200)
  })

  it("returns 502 when the backend cannot be reached", async () => {
    mockFetch.mockRejectedValue(new Error("ECONNREFUSED"))
    const result = await getPublicSellerProfileServer(SELLER_ID, {
      page: 1,
      limit: 9,
      sort: "newest",
    })
    expect(result.status).toBe(502)
    expect(result.data).toBeNull()
    expect(result.meta).toBeNull()
  })
})

describe("getPublicListingById sellerId extraction", () => {
  function listingResponse(sellerId: unknown) {
    return {
      ok: true,
      ...upstreamResponse(200, {
      success: true,
      data: {
        _id: LISTING_ID,
        title: "Sony WH-1000XM4",
        price: 21000,
        status: "active",
        images: ["https://res.cloudinary.com/demo/image/upload/v1/sony.jpg"],
        categoryId: { name: "Electronics" },
        sellerId,
      },
      }),
    }
  }

  it("extracts the real seller id from a populated sellerId object", async () => {
    mockFetch.mockResolvedValue(
      listingResponse({ _id: SELLER_ID, name: "Rafi Ahmed", image: "http://localhost:5000/a.jpg" }),
    )
    const listing = await getPublicListingById(LISTING_ID)
    expect(listing?.sellerId).toBe(SELLER_ID)
    expect(listing?.sellerName).toBe("Rafi Ahmed")
  })

  it("supports a populated sellerId using an `id` field or a raw string", async () => {
    mockFetch.mockResolvedValue(listingResponse({ id: SELLER_ID, name: "Rafi Ahmed" }))
    const fromId = await getPublicListingById(LISTING_ID)
    expect(fromId?.sellerId).toBe(SELLER_ID)

    mockFetch.mockResolvedValue(listingResponse(SELLER_ID))
    const fromString = await getPublicListingById(LISTING_ID)
    expect(fromString?.sellerId).toBe(SELLER_ID)
  })

  it("omits sellerId when it is absent or empty", async () => {
    mockFetch.mockResolvedValue(listingResponse(null))
    const listing = await getPublicListingById(LISTING_ID)
    expect(listing?.sellerId).toBeUndefined()
  })
})
