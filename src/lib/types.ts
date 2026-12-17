/** Shape of a category record. Mirrors the future database table. */
export interface Category {
  id: string
  name: string
  slug: string
  image: string
  imageAlt: string
  listingCount: number
}
