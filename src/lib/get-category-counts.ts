import { API_BASE } from "@/lib/data/public-listing"

interface CategoryListingTotalsResponse {
  success?: unknown
  meta?: {
    total?: unknown
  }
}

/**
 * Fetches the authoritative total of active listings in one category using
 * the public listings endpoint's filtered pagination metadata. `meta.total`
 * is computed from the same `status: "active"` + category filter as the
 * `/browse?category=<slug>` view, so it is accurate regardless of page size
 * or the number of listings.
 */
async function fetchCategoryCount(slug: string): Promise<number | null> {
  const qs = new URLSearchParams({
    category: slug,
    limit: "1",
    page: "1",
  })
  const res = await fetch(`${API_BASE}/api/v1/listings?${qs.toString()}`, {
    headers: { accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) return null

  const body = (await res.json()) as CategoryListingTotalsResponse
  const total = body.meta?.total
  if (
    body.success !== true ||
    typeof total !== "number" ||
    !Number.isInteger(total) ||
    total < 0
  ) {
    return null
  }
  return total
}

/**
 * Returns an accurate active-listing count per category slug, or null when
 * any category count cannot be verified. Callers hide badges when this is
 * null rather than showing misleading zeros or partial/first-page totals.
 */
export async function getCategoryCounts(
  slugs: string[],
): Promise<Record<string, number> | null> {
  if (slugs.length === 0) return {}

  try {
    const entries = await Promise.all(
      slugs.map(async (slug) => {
        const count = await fetchCategoryCount(slug)
        return [slug, count] as const
      }),
    )

    const counts: Record<string, number> = {}
    for (const [slug, count] of entries) {
      if (count === null) return null
      counts[slug] = count
    }
    return counts
  } catch {
    return null
  }
}
