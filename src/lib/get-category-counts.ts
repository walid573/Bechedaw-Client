import { API_BASE } from "@/lib/data/public-listing"

interface ListingSummary {
  category: string // category slug
  status?: string
}

// Returns null if listings can't be loaded, so the UI never shows fake zeros
export async function getCategoryCounts(): Promise<Record<string, number> | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/listings`, {
      next: { revalidate: 60 },
    })
    if (!res.ok) return null

    const body = await res.json()
    const listings: ListingSummary[] = Array.isArray(body) ? body : body.data
    const counts: Record<string, number> = {}

    for (const item of listings) {
      if (item.status === "sold") continue
      counts[item.category] = (counts[item.category] ?? 0) + 1
    }
    return counts
  } catch {
    return null
  }
}