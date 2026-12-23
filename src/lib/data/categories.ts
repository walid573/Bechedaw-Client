import type { Category } from "@/lib/types"
import { API_BASE } from "@/lib/data/public-listing"
import { isSafeImageUrl } from "@/lib/utils"

export interface CategoriesResult {
  categories: Category[]
  /**
   * Non-null when the request actually failed (backend HTTP error, malformed
   * payload, or network failure). Lets the UI render a real error state
   * instead of pretending the backend returned zero categories. Null on
   * success — including a successful response with zero categories.
   */
  error: string | null
}

/**
 * Local artwork for the seeded category slugs, mirroring the assets used by
 * the public `/categories` page. The backend category schema has no image
 * field, so known slugs get curated artwork and any other category falls
 * back to the placeholder (or a backend-provided image when one appears).
 */
const CATEGORY_IMAGES: Record<string, string> = {
  electronics: "/category-electronics.jpg",
  "fashion-clothing": "/category-fashion.jpg",
  "home-living": "/category-home.jpg",
  "books-education": "/category-books.jpg",
  "vehicles-accessories": "/category-vehicles.jpg",
  "sports-outdoors": "/category-sports.jpg",
  "kids-baby": "/category-kids-baby.svg",
  "gaming-entertainment": "/category-gaming-entertainment.svg",
  "mobile-phones-tablets": "/category-mobile-phones-tablets.jpg",
  "computers-accessories": "/category-computers-accessories.jpg",
  "home-appliances": "/category-home-appliances.jpg",
  "furniture": "/category-furniture.jpg",
  "beauty-personal-care": "/category-beauty-personal-care.jpg",
  "toys-games": "/category-toys-games.jpg",
  "musical-instruments": "/category-musical-instruments.jpg",
  "pets-pet-supplies": "/category-pets-pet-supplies.jpg",
  "tools-hardware": "/category-tools-hardware.jpg",
}

const PLACEHOLDER_IMAGE = "/category-placeholder.svg"

interface BackendCategory {
  _id?: unknown
  id?: unknown
  name?: unknown
  slug?: unknown
  image?: unknown
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null
}

function normalizeCategory(record: BackendCategory): Category | null {
  const id = asNonEmptyString(record._id) ?? asNonEmptyString(record.id)
  const name = asNonEmptyString(record.name)
  // Browse links are keyed by slug (the backend rejects unknown category
  // slugs), so a category without a slug cannot be linked to safely.
  const slug = asNonEmptyString(record.slug)
  if (!id || !name || !slug) return null

  const image = isSafeImageUrl(record.image)
    ? record.image.trim()
    : (CATEGORY_IMAGES[slug] ?? PLACEHOLDER_IMAGE)

  return {
    id,
    name,
    slug,
    image,
    imageAlt: `${name} category`,
    listingCount: 0,
  }
}

/**
 * Fetches public categories from `GET /api/v1/categories` (the only mount
 * point the backend exposes). Distinguishes a genuine empty result from a
 * failed request so callers can render the correct state.
 */
export async function getCategories(): Promise<CategoriesResult> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/categories`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    })

    if (!res.ok) {
      let message: string | null = null
      try {
        const failureBody = (await res.json()) as { message?: unknown }
        message = typeof failureBody.message === "string" ? failureBody.message : null
      } catch {
        message = null
      }
      return {
        categories: [],
        error:
          message ??
          `The categories request failed (HTTP ${res.status}). Please try again.`,
      }
    }

    const payload = (await res.json()) as {
      success?: unknown
      message?: unknown
      data?: unknown
    }
    if (payload.success !== true || !Array.isArray(payload.data)) {
      return {
        categories: [],
        error:
          typeof payload.message === "string"
            ? payload.message
            : "The server returned an unexpected response. Please try again.",
      }
    }

    const categories = payload.data
      .map((item) => normalizeCategory(item as BackendCategory))
      .filter((item): item is Category => item !== null)

    return { categories, error: null }
  } catch {
    return {
      categories: [],
      error:
        "We couldn't reach the Bechedaw server. Check that the backend is running and try again.",
    }
  }
}
