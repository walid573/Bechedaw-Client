import type { Category } from "@/lib/types"

/**
 * Mock data standing in for the categories database table.
 * Replace the body of `getCategories` with a real query (e.g. Prisma, Drizzle)
 * when the backend is connected — the rest of the UI needs no changes.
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

/** Simulated async data fetch — swap for a database call when available. */
export async function getCategories(): Promise<Category[]> {
  return mockCategories
}
