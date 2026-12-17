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

/** Shape of a footer navigation column. */
export interface FooterColumn {
  title: string
  links: { label: string; href: string }[]
}

/** Shape of the footer social links. */
export interface FooterSocial {
  label: string
  href: string
  icon: "facebook" | "instagram" | "twitter" | "linkedin"
}

/** Shape of footer payment methods. */
export interface FooterPayment {
  label: string
  icon: "visa" | "mastercard" | "amex" | "paypal" | "googlePay" | "applePay"
}
