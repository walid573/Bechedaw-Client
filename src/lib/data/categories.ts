import type { Category } from "@/lib/types"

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
    if (!res.ok) return []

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

    return live
  } catch {
    return []
  }
}
