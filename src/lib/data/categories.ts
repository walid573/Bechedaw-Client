import type { Category } from "@/lib/types"

/**
 * Mock data standing in for the categories database table.
 * Used only as an intentional fallback when the live categories API is
 * unavailable — never displayed when the API successfully returns an empty
 * result.
 */
const mockCategories: Category[] = [
  {
    id: "cat-electronics",
    name: "Electronics",
    slug: "electronics",
    image: "/category-electronics.jpg",
    imageAlt: "Laptop, headphones and camera on a bright desk",
    listingCount: 1240,
  },
  {
    id: "cat-fashion",
    name: "Fashion & Clothing",
    slug: "fashion-clothing",
    image: "/category-fashion.jpg",
    imageAlt: "Neutral sneakers displayed on white plinths",
    listingCount: 3180,
  },
  {
    id: "cat-home",
    name: "Home & Living",
    slug: "home-living",
    image: "/category-home.jpg",
    imageAlt: "Sunlit living room with neutral furniture",
    listingCount: 2145,
  },
  {
    id: "cat-books",
    name: "Books & Education",
    slug: "books-education",
    image: "/category-books.jpg",
    imageAlt: "Book resting on a wooden table",
    listingCount: 892,
  },
  {
    id: "cat-vehicles",
    name: "Vehicles & Accessories",
    slug: "vehicles-accessories",
    image: "/category-vehicles.jpg",
    imageAlt: "White bicycle leaning against a wall in sunlight",
    listingCount: 476,
  },
  {
    id: "cat-sports",
    name: "Sports & Outdoors",
    slug: "sports-outdoors",
    image: "/category-sports.jpg",
    imageAlt: "Rolled yoga mats neatly arranged on shelves",
    listingCount: 1563,
  },
]

/**
 * Fetches live categories from the backend, falling back to bundled mock
 * categories only when the API is unreachable. When the API responds
 * successfully with an empty array, an empty array is returned (no mock data
 * is substituted).
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const apiBase = (
      process.env.NEXT_PUBLIC_API_URL ??
      process.env.NEXT_PUBLIC_AUTH_URL ??
      "http://localhost:5000"
    ).replace(/\/+$/, "")

    const res = await fetch(`${apiBase}/api/categories`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    })
    if (!res.ok) return mockCategories

    const json = (await res.json()) as {
      success?: boolean
      data?: Array<{
        _id?: string
        id?: string
        name: string
        slug?: string
        image?: string
      }>
    }
    if (!json.success || !Array.isArray(json.data)) return []

    const live = json.data
      .map((cat): Category | null => {
        const id = String(cat._id ?? cat.id ?? "")
        if (!id || !cat.name) return null
        return {
          id,
          name: cat.name,
          slug: cat.slug ?? id,
          image: (typeof cat.image === "string" && cat.image) || "/category-placeholder.svg",
          imageAlt: `${cat.name} category`,
          listingCount: 0,
        }
      })
      .filter((cat): cat is Category => cat !== null)

    // API responded successfully: an empty result stays empty — never substitute
    // mock data for a successful empty response. Mock data is only used when
    // the API itself is unreachable.
    return live
  } catch {
    return mockCategories
  }
}
