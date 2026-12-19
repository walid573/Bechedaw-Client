import type { Listing } from "@/lib/types"
import { getPublicListings } from "@/lib/data/public-listing"

/**
 * Mock data standing in for the listings database table.
 * Replace the body of `getListings` with a real query (e.g. Prisma, Drizzle)
 * when the backend is connected — the UI components need no changes.
 */
const mockListings: Listing[] = [
  {
    id: "lst-iphone-13",
    title: "iPhone 13 (128GB, Midnight)",
    category: "Electronics",
    price: 54500,
    currency: "BDT",
    condition: "Like New",
    location: "Dhaka",
    image: "/listing-phone.jpg",
    imageAlt: "Midnight iPhone on a light surface",
  },
  {
    id: "lst-sony-xm4",
    title: "Sony WH-1000XM4 Wireless",
    category: "Electronics",
    price: 18900,
    currency: "BDT",
    condition: "Like New",
    location: "Dhaka",
    image: "/listing-headphones.jpg",
    imageAlt: "Wireless over-ear headphones on a warm surface",
  },
  {
    id: "lst-nb-550",
    title: "New Balance 550 Cream",
    category: "Fashion",
    price: 6800,
    currency: "BDT",
    condition: "Good",
    location: "Chattogram",
    image: "/listing-sneakers.jpg",
    imageAlt: "Cream and orange sneaker on a light background",
  },
  {
    id: "lst-oak-desk",
    title: "Minimalist Oak Study Desk",
    category: "Home & Living",
    price: 11500,
    currency: "BDT",
    condition: "Good",
    location: "Dhaka",
    image: "/listing-desk.jpg",
    imageAlt: "Minimalist desk with a laptop in a bright room",
  },
  {
    id: "lst-fujifilm-xt200",
    title: "Fujifilm X-T200 Mirrorless",
    category: "Electronics",
    price: 42000,
    currency: "BDT",
    condition: "Like New",
    location: "Sylhet",
    image: "/listing-camera.jpg",
    imageAlt: "Fujifilm mirrorless camera on a white background",
  },
  {
    id: "lst-seiko-5",
    title: "Seiko 5 Classic Automatic",
    category: "Fashion",
    price: 12400,
    currency: "BDT",
    condition: "Good",
    location: "Dhaka",
    image: "/listing-watch.jpg",
    imageAlt: "Classic automatic watch on a wooden surface",
  },
  {
    id: "lst-textbooks",
    title: "Design & Systems Textbooks",
    category: "Books",
    price: 1450,
    currency: "BDT",
    condition: "Used",
    location: "Dhaka",
    image: "/listing-books.jpg",
    imageAlt: "Book resting on a wooden table",
  },
  {
    id: "lst-ceramic-lamp",
    title: "Matte Ceramic Desk Lamp",
    category: "Home & Living",
    price: 2600,
    currency: "BDT",
    condition: "Like New",
    location: "Chattogram",
    image: "/listing-lamp.jpg",
    imageAlt: "Matte grey desk lamp against a light wall",
  },
]

/**
 * Fetches active marketplace listings from the backend API, falling back to
 * the bundled demo catalogue only if the backend is unavailable or empty.
 */
export async function getListings(): Promise<Listing[]> {
  const live = await getPublicListings(24)
  return live.length > 0 ? live : mockListings
}

export function getPresetListings(): Listing[] {
  return mockListings
}

/** Format a BDT price with the Bangladeshi taka symbol and locale separators. */
export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  })
    .format(price)
    .replace("BDT", "৳")
}