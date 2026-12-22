/**
 * Builds the `/browse` destination for the homepage hero search.
 *
 * - Preserves unrelated existing query parameters from `currentSearch`
 *   (e.g. sort, filters, or a keyword the URL already carried).
 * - Sets `q` only when the keyword is non-empty.
 * - Sets `location` only when a specific city is selected; the All Locations
 *   option (empty value) removes any existing `location` parameter entirely.
 * - Always resets `page`, because a new search starts at the first page.
 */
export function buildHeroBrowseUrl(
  currentSearch: string,
  query: string,
  location: string,
): string {
  const params = new URLSearchParams(currentSearch)
  const trimmedQuery = query.trim()
  const trimmedLocation = location.trim()

  if (trimmedQuery) params.set("q", trimmedQuery)
  else params.delete("q")

  if (trimmedLocation) params.set("location", trimmedLocation)
  else params.delete("location")

  params.delete("page")

  const qs = params.toString()
  return qs ? `/browse?${qs}` : "/browse"
}
