/** Shape of a category record. Mirrors the future database table. */
export interface Category {
  id: string
  name: string
  slug: string
  image: string
  imageAlt: string
  listingCount: number
}

/** Shape of a listing record. Mirrors the future database table. */
export interface Listing {
  id: string
  title: string
  category: string
  price: number
  currency: string
  condition: "Like New" | "Good" | "Used"
  location: string
  image: string
  imageAlt: string
}

/** Shape of a "how it works" step. */
export interface HowItWorksStep {
  number: string
  label: string
  title: string
  description: string
  image: string
  imageAlt: string
}

/** Shape of a "Why Bechedaw" feature. */
export interface WhyFeature {
  number: string
  title: string
  description: string
  icon: "tag" | "compass" | "recycle" | "mapPin"
}
