export type UserRole = "user" | "seller" | "admin"

export interface AppUser {
  id: string
  name: string
  email: string
  image: string
  role: UserRole
}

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
  tags?: string[]
}

export interface Category {
  id: string
  name: string
  slug: string
  image: string
  imageAlt: string
  listingCount: number
}

export interface HowItWorksStep {
  number: string
  label: string
  title: string
  description: string
  image: string
  imageAlt: string
}

export interface WhyFeature {
  number: string
  title: string
  description: string
  icon: "tag" | "compass" | "recycle" | "mapPin"
}

export interface FooterColumn {
  title: string
  links: { label: string; href: string }[]
}

export interface FooterSocial {
  label: string
  href: string
  icon: "facebook" | "instagram" | "twitter" | "linkedin"
}

export interface FooterPayment {
  label: string
  icon: "visa" | "mastercard" | "amex" | "paypal" | "googlePay" | "applePay"
}